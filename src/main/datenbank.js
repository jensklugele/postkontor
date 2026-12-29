'use strict';
/* Postkontor – lokale Datenbank (PostgreSQL im Programm über PGlite, wie in Kontor).
   Grundregel: Eine Mail ist EINE Mail. Kommt dieselbe Message-ID über zwei Postfächer an
   (typisch: Weiterleitung IONOS → Gmail), wird sie nur einmal gespeichert und als Fundort vermerkt. */
const crypto = require('node:crypto');
const UNZ = require('./unzustellbar');
const KW = require('./kontowaechter');
const VERSCHLUSS = require('./verschluss');

const SCHEMA = `
create table if not exists konten (
  id serial primary key,
  name text not null,
  adresse text not null,
  farbe text not null default '#8b5cf6',
  bereich text not null default 'geschaeftlich' check (bereich in ('geschaeftlich','privat')),
  imap_host text not null, imap_port int not null default 993,
  smtp_host text, smtp_port int default 465,
  benutzer text not null,
  passwort text,                     -- verschlüsselt (Schlüsselbund des Betriebssystems), nie im Klartext
  reihenfolge int not null default 0,
  angelegt timestamptz not null default now()
);
create table if not exists nachrichten (
  id serial primary key,
  message_id text not null unique,
  von_name text, von_adresse text,
  an text, cc text,
  betreff text,
  datum timestamptz,
  text text, html text,
  anhaenge jsonb not null default '[]',
  groesse int,
  gelesen boolean not null default false,
  markiert boolean not null default false,
  werbung boolean not null default false,
  eingang timestamptz not null default now()
);
create index if not exists nachrichten_datum on nachrichten (datum desc);
create table if not exists fundorte (
  nachricht_id int not null references nachrichten(id) on delete cascade,
  konto_id int not null references konten(id) on delete cascade,
  ordner text not null,
  uidvalidity bigint not null,
  uid bigint not null,
  primary key (konto_id, ordner, uidvalidity, uid)
);
create index if not exists fundorte_nachricht on fundorte (nachricht_id);
create index if not exists fundorte_mail_konto on fundorte (nachricht_id, konto_id);
alter table konten add column if not exists signatur text;
alter table konten add column if not exists absendername text;
alter table nachrichten add column if not exists dringend boolean not null default false;
alter table nachrichten add column if not exists ki_stand int not null default 0;
update nachrichten set dringend = true where not dringend and gelesen = false and datum > now() - interval '30 days'
  and betreff ~* '(wasserschaden|rohrbruch|notfall|notdienst|havarie|dringend|eilt|sofort|wichtig|gasgeruch|stromausfall|heizungsausfall)';
alter table nachrichten add column if not exists bcc text;
alter table nachrichten add column if not exists antwort_auf text;
alter table nachrichten add column if not exists lesebestaetigung_an text;
alter table nachrichten add column if not exists lesebestaetigung text;
alter table nachrichten add column if not exists ablage text;
create table if not exists ordner (
  konto_id int not null references konten(id) on delete cascade,
  pfad text not null, name text not null, art text not null, eltern text not null default '', ebene int not null default 0, reihenfolge int not null default 0,
  primary key (konto_id, pfad)
);
create index if not exists fundorte_ordner on fundorte (ordner);
alter table ordner add column if not exists stand text;
create table if not exists absender (
  adresse text primary key,
  regel text not null,
  seit timestamptz not null default now()
);
alter table nachrichten add column if not exists ki_bereich text;
alter table nachrichten add column if not exists bereich_hand text;
alter table nachrichten add column if not exists offen boolean not null default false;
alter table nachrichten add column if not exists bearbeitet timestamptz;
alter table nachrichten add column if not exists zurueck_bis timestamptz;
alter table nachrichten add column if not exists kennung_echt text;
alter table nachrichten add column if not exists aus_spam boolean not null default false;
alter table nachrichten add column if not exists ki_satz text;            -- Mistrals Durchsicht: ein Satz, Art, Wichtigkeit, wann gelesen
alter table nachrichten add column if not exists ki_art text;
alter table nachrichten add column if not exists ki_wichtig text;
alter table nachrichten add column if not exists ki_grund text;
alter table nachrichten add column if not exists ki_am timestamptz;
create index if not exists nachrichten_ungesehen on nachrichten (datum) where ki_am is null;
create index if not exists nachrichten_neu on nachrichten (id) where not gelesen;
create index if not exists nachrichten_markiert on nachrichten (id) where markiert;
create index if not exists nachrichten_offen on nachrichten (id) where offen;
create index if not exists nachrichten_zurueck on nachrichten (zurueck_bis) where zurueck_bis is not null;
alter table absender drop constraint if exists absender_regel_check;
alter table absender add constraint absender_regel_check check (regel in ('spam', 'geschaeftlich', 'privat', 'rechnung'));
create table if not exists merker (schluessel text primary key, wert text not null);
create table if not exists unzustellbar (
  meldung_id text not null,          -- Message-ID der Meldung (oder der eigenen Mail, wenn der Server sofort abgelehnt hat)
  empfaenger text not null,
  grund text not null,
  original_id text,
  zeit timestamptz not null default now(),
  erledigt boolean not null default false,
  primary key (meldung_id, empfaenger)
);
create table if not exists bankverbindungen (   -- von Hand bestätigte Kontonummern je Absender (Kontowächter)
  kreis text not null, iban text not null, seit timestamptz not null default now(),
  primary key (kreis, iban)
);
create table if not exists kontakte (
  adresse text primary key,
  name text not null default '',
  firma text not null default '',
  telefon text not null default '',
  notiz text not null default '',
  quelle text not null default 'hand',
  geaendert timestamptz not null default now()
);
`;

/* Einordnung jeder Mail: geschäftlich oder privat, und in welchem Konto sie angezeigt wird. Jede Mail steht genau in einem Konto.
   Geschäftlich ist sie, wenn sie in einem Geschäftskonto liegt, an eine Geschäftsadresse ging (Weiterleitung ins private Gmail),
   der Absender als geschäftlich gemerkt ist oder Mistral sie so erkannt hat. Von Hand eingeordnet gilt immer zuerst. */
const EINORDNUNG = `
  eigene as (select lower(adresse) as a, split_part(lower(adresse), '@', 2) as d from konten),
  /* Wer schon einmal an ein Geschäftspostfach geschrieben hat (nicht Spam, nicht Papierkorb), ist ein Geschäftskontakt:
     bei Firmen gilt die ganze Domain, bei Freemail-Adressen nur die eine Adresse */
  gkontakt as (select distinct lower(n.von_adresse) as a, split_part(lower(n.von_adresse), '@', 2) as d
         from nachrichten n join fundorte f on f.nachricht_id = n.id join konten k on k.id = f.konto_id
         left join ordner o on o.konto_id = f.konto_id and o.pfad = f.ordner
         where k.bereich = 'geschaeftlich' and coalesce(o.art, 'eingang') not in ('spam', 'papierkorb', 'gesendet', 'entwuerfe')
           and n.von_adresse is not null and lower(n.von_adresse) not in (select a from eigene)
           and split_part(lower(n.von_adresse), '@', 2) not in (select d from eigene)),
  /* materialized: jede Mail wird genau einmal durchgerechnet, nicht für jede Verwendung neu */
  g0 as materialized (select n.id, n.ki_bereich, n.bereich_hand,
           (select min(f.konto_id) from fundorte f join konten kb on kb.id = f.konto_id where f.nachricht_id = n.id and kb.bereich = 'geschaeftlich') as gesch_fund,
           (select min(f.konto_id) from fundorte f join konten kb on kb.id = f.konto_id where f.nachricht_id = n.id and kb.bereich = 'privat') as priv_fund,
           (select kb.id from konten kb where kb.bereich = 'geschaeftlich'
              and position(lower(kb.adresse) in lower(coalesce(n.an, '') || ' ' || coalesce(n.cc, ''))) > 0 order by kb.reihenfolge, kb.id limit 1) as an_konto,
           (exists (select 1 from absender a where a.regel = 'rechnung'
              and (a.adresse = lower(n.von_adresse) or a.adresse = '@' || split_part(lower(n.von_adresse), '@', 2)))) as rechnung_gemerkt,
           (exists (select 1 from absender a where a.regel in ('geschaeftlich', 'rechnung')
              and (a.adresse = lower(n.von_adresse) or a.adresse = '@' || split_part(lower(n.von_adresse), '@', 2)
                   or (a.adresse like 'name:%' and lower(coalesce(n.von_name, '')) ~ ('\\m' || substr(a.adresse, 6) || '\\M'))))) as gemerkt,
           (exists (select 1 from absender a where a.regel = 'privat'
              and (a.adresse = lower(n.von_adresse) or a.adresse = '@' || split_part(lower(n.von_adresse), '@', 2)
                   or (a.adresse like 'name:%' and lower(coalesce(n.von_name, '')) ~ ('\\m' || substr(a.adresse, 6) || '\\M'))))) as privat_gemerkt,
           (lower(n.von_adresse) in (select c.a from gkontakt c)
              or split_part(lower(n.von_adresse), '@', 2) in (select c.d from gkontakt c where c.d !~ '^(gmail\\.com|googlemail\\.com|web\\.de|gmx\\.(de|net|at|ch)|t-online\\.de|outlook\\.(com|de)|hotmail\\.(com|de)|live\\.(com|de)|yahoo\\.(com|de)|icloud\\.com|me\\.com|mail\\.de|freenet\\.de|aol\\.(com|de)|posteo\\.de|online\\.de|arcor\\.de|1und1\\.de|gmx\\.com)$')) as bekannt
         from nachrichten n where exists (select 1 from fundorte f where f.nachricht_id = n.id)),
  einordnung as (select g0.id, g0.gemerkt, g0.ki_bereich, g0.bereich_hand, (g0.gesch_fund is not null) as im_konto,
           x.gesch,
           case when g0.bereich_hand is not null then 'hand' when g0.privat_gemerkt then 'privat' when g0.gesch_fund is not null then 'konto' when g0.an_konto is not null then 'adresse'
                when g0.gemerkt then 'absender' when g0.bekannt then 'bekannt' when g0.ki_bereich in ('geschaeftlich', 'rechnung') then 'mistral' else null end as grund,
           case when x.gesch then coalesce(
                  case when g0.bereich_hand = 'rechnung' or (g0.bereich_hand is null and g0.rechnung_gemerkt) then (select kb.id from konten kb where kb.bereich = 'geschaeftlich' and (kb.name ilike '%rechnung%' or kb.adresse ilike 'rechnung%') order by kb.id limit 1) end,
                  g0.gesch_fund, g0.an_konto,
                  case when g0.ki_bereich = 'rechnung' then (select kb.id from konten kb where kb.bereich = 'geschaeftlich' and (kb.name ilike '%rechnung%' or kb.adresse ilike 'rechnung%') order by kb.id limit 1) end,
                  (select kb.id from konten kb where kb.bereich = 'geschaeftlich' order by kb.reihenfolge, kb.id limit 1), g0.priv_fund)
                else coalesce(g0.priv_fund, (select kb.id from konten kb where kb.bereich = 'privat' order by kb.reihenfolge, kb.id limit 1), g0.gesch_fund) end as anzeige_id
         from g0 cross join lateral (select case when g0.bereich_hand is not null then g0.bereich_hand in ('geschaeftlich', 'rechnung') when g0.privat_gemerkt then false
                      else (g0.gesch_fund is not null or g0.an_konto is not null or g0.gemerkt or g0.bekannt or coalesce(g0.ki_bereich, '') in ('geschaeftlich', 'rechnung')) end as gesch) x)`;

/* Doppelte verbergen: Kommt dieselbe Mail mit anderer Kennung noch einmal an (z. B. über eine Weiterleitung, die eine neue
   Message-ID vergibt), gilt sie als doppelt, wenn Absender und Betreff gleich sind und sie höchstens zwei Minuten auseinander liegen. */
/* Wichtig erkennen: was im Betreff nach Notfall klingt, glüht in der Liste rot */
const ORDNER_SICHT = new Set(['gesendet', 'entwuerfe', 'archiv', 'spam', 'papierkorb']);
const NICHT_WEG = `exists (select 1 from fundorte f3 left join ordner o3 on o3.konto_id = f3.konto_id and o3.pfad = f3.ordner where f3.nachricht_id = n.id and coalesce(o3.art, 'eingang') not in ('spam', 'papierkorb'))`;
const WICHTIG = /(wasserschaden|wasserrohrbruch|rohrbruch|überschwemm|notfall|notdienst|havarie|dringend|eilt|eilig|sofort|wichtig|gasgeruch|brand|einbruch|stromausfall|heizungsausfall|kein warmwasser|aufzug steckt|urgent)/i;
function ohneDoppelte(rows) {
  const gesehen = new Map(), aus = [];
  for (const r of rows) {
    const t = r.datum ? new Date(r.datum).getTime() : 0;
    const k = String(r.von_adresse || '').toLowerCase() + '|' + String(r.betreff || '').trim().toLowerCase();
    const frueher = gesehen.get(k) || [];
    if (t && frueher.some(x => Math.abs(x - t) <= 120000)) { const behalten = aus.find(y => y._k === k && Math.abs((y.datum ? new Date(y.datum).getTime() : 0) - t) <= 120000); if (behalten) behalten.doppelt = (behalten.doppelt || 0) + 1; continue; }
    frueher.push(t); gesehen.set(k, frueher); Object.defineProperty(r, '_k', { value: k, enumerable: false }); aus.push(r);
  }
  return aus;
}

/* Ersatz-Kennung, falls eine Mail keine Message-ID hat: aus Absender, Datum, Betreff und Größe. */
function kennung(m) {
  const mid = (m.messageId || '').trim();
  if (mid) return mid.toLowerCase();
  const roh = [m.vonAdresse || '', m.datum ? new Date(m.datum).toISOString() : '', m.betreff || '', m.groesse || 0].join('|');
  return 'ohne-id:' + crypto.createHash('sha256').update(roh).digest('hex').slice(0, 32);
}

/* Dieselbe Kennung heißt nicht immer dieselbe Mail: Schlampige Programme benutzen sie mehrfach, und ein Betrüger kann sie abschreiben.
   Weichen Absender, Betreff oder Inhalt ab, ist es eine andere Mail und wird eigens gezeigt. Lieber einmal zu viel als eine verschluckt. */
const glatt = (s) => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();
const inhalt = (m) => glatt(m.text || String(m.html || '').replace(/<[^>]+>/g, ' ')).replace(/ /g, '').slice(0, 20000);
const gleicheMail = (da, m) => glatt(da.von_adresse) === glatt(m.vonAdresse) && glatt(da.betreff) === glatt(m.betreff) && inhalt(da) === inhalt(m);
const zweitkennung = (mid, m) => mid + '#pk-' + crypto.createHash('sha256').update([glatt(m.vonAdresse), glatt(m.betreff), inhalt(m)].join('|')).digest('hex').slice(0, 24);

/* Eine Meldung „nicht angekommen“ merken; schon erledigte bleiben erledigt */
async function unzEintragen(t, mid, u, zeit, erledigt = false) {
  for (const e of (u.empfaenger.length ? u.empfaenger : ['']).slice(0, 50)) await t(`insert into unzustellbar (meldung_id, empfaenger, grund, original_id, zeit, erledigt) values ($1,$2,$3,$4,coalesce($5, now()),$6) on conflict do nothing`, [mid, e, u.grund, u.originalId || null, zeit || null, erledigt]);
}
async function oeffnen({ ordner, paket, schluessel } = {}) {
  const { PGlite } = await import('@electric-sql/pglite');
  if (ordner) require('node:fs').mkdirSync(ordner, { recursive: true });
  if (ordner && !schluessel && VERSCHLUSS.zustand(ordner) === 'zu') throw Object.assign(new Error('Diese Datenbank ist verschlüsselt, der Schlüssel fehlt.'), { code: 'SCHLUESSEL' });
  if (ordner && schluessel && VERSCHLUSS.zustand(ordner) === 'offen') throw new Error('Diese Datenbank ist noch nicht verschlüsselt.');
  const db = await PGlite.create({ ...(ordner && schluessel ? { fs: await VERSCHLUSS.dateisystem(ordner, schluessel) } : { dataDir: ordner || undefined }), ...(paket ? { loadDataDir: new Blob([paket], { type: 'application/x-gzip' }) } : {}) });
  await db.exec(SCHEMA);
  /* Nach einem Absturz kann eine Mail in zwei Fassungen in der Datei stehen (im Dez. 2026 vorgekommen). Darum hier bewusst
     kein eindeutiger Index und „distinct on“: Eine beschädigte Zeile darf nie die ganze Ansicht leeren.
     Die Einordnung (geschäftlich/privat, Konto) ist aufwendig. Sie wird einmal ausgerechnet und gemerkt; neu gerechnet wird nur,
     wenn sich etwas ändert, wovon sie abhängt. Gelesen, markiert oder dringend gehören nicht dazu. */
  await db.exec(`create temp table pk_einordnung as with ${EINORDNUNG} select * from einordnung with no data; create index on pk_einordnung (id); create index on pk_einordnung (anzeige_id)`);
  let veraltet = true, rechnet = null;
  const BERUEHRT = /^\s*(insert\s+into|update|delete\s+from)\s+(nachrichten|fundorte|absender|konten|ordner)\b/i;
  const EGAL = /^\s*(update\s+nachrichten\s+set\s+(gelesen|markiert|offen|bearbeitet|ki_satz|ki_wichtig|lesebestaetigung|ablage|dringend|zurueck_bis)\b|update\s+ordner\s+set\s+stand\b)/i;
  const q = async (sql, werte = []) => { const r = (await db.query(sql, werte)).rows; if (BERUEHRT.test(sql) && !EGAL.test(sql)) veraltet = true; return r; };
  const einordnen = async () => {
    while (rechnet) await rechnet;
    if (!veraltet) return;
    veraltet = false;
    rechnet = db.transaction(async (tx) => {
      await tx.exec(`truncate pk_einordnung; insert into pk_einordnung with ${EINORDNUNG} select distinct on (id) * from einordnung order by id; analyze pk_einordnung`);
    }).catch((e) => { veraltet = true; throw e; }).finally(() => { rechnet = null; });
    await rechnet;
  };

  return {
    q,
    schliessen: () => db.close(),

    /* ---------- Konten ---------- */
    async konten() {
      await einordnen();
      return q(`select k.id, k.name, k.adresse, k.farbe, k.bereich, k.imap_host, k.imap_port, k.smtp_host, k.smtp_port, k.benutzer, k.signatur, k.absendername,
                  (k.passwort is not null) as hat_passwort,
                  coalesce(u.n, 0)::int as ungelesen
                from konten k
                left join (select g.anzeige_id, count(*) as n from pk_einordnung g join nachrichten n on n.id = g.id
                           where not n.gelesen and (n.zurueck_bis is null or n.zurueck_bis <= now()) and exists (select 1 from fundorte f where f.nachricht_id = n.id and f.ordner = 'INBOX')
                           group by g.anzeige_id) u on u.anzeige_id = k.id
                order by k.reihenfolge, k.id`);
    },
    async kontoMitPasswort(id) { return (await q('select * from konten where id = $1', [id]))[0] || null; },
    async kontoSpeichern(k) {
      if (k.id) {
        await q(`update konten set name=$2, adresse=$3, farbe=$4, bereich=$5, imap_host=$6, imap_port=$7, smtp_host=$8, smtp_port=$9, benutzer=$10,
                   passwort = coalesce($11, passwort), signatur=$12, absendername=$13 where id=$1`,
          [k.id, k.name, k.adresse, k.farbe, k.bereich, k.imap_host, k.imap_port, k.smtp_host, k.smtp_port, k.benutzer, k.passwort || null, k.signatur || null, k.absendername || null]);
        return k.id;
      }
      const r = await q(`insert into konten (name, adresse, farbe, bereich, imap_host, imap_port, smtp_host, smtp_port, benutzer, passwort, signatur, absendername, reihenfolge)
                         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,(select coalesce(max(reihenfolge),0)+1 from konten)) returning id`,
        [k.name, k.adresse, k.farbe, k.bereich, k.imap_host, k.imap_port, k.smtp_host, k.smtp_port, k.benutzer, k.passwort || null, k.signatur || null, k.absendername || null]);
      return r[0].id;
    },
    async kontoLoeschen(id) {
      await q('delete from konten where id = $1', [id]);
      await q('delete from nachrichten n where not exists (select 1 from fundorte f where f.nachricht_id = n.id)');
    },

    /* ---------- Abholen ---------- */
    async bekannteUids(kontoId, ordner, uidvalidity) {
      return (await q('select uid from fundorte where konto_id=$1 and ordner=$2 and uidvalidity=$3', [kontoId, ordner, uidvalidity])).map(r => Number(r.uid));
    },
    /* Letzter vollständig abgeholter Stand je Ordner (UIDVALIDITY/UIDNEXT/Anzahl), damit Unverändertes übersprungen wird */
    async ordnerStaende(kontoId) { return new Map((await q('select pfad, stand from ordner where konto_id = $1 and stand is not null', [kontoId])).map(r => [r.pfad, r.stand])); },
    async ordnerStandMerken(kontoId, pfad, stand) { await q('update ordner set stand = $3 where konto_id = $1 and pfad = $2', [kontoId, pfad, stand || null]); },
    async ordnerMitArt(kontoId, art) { const r = await q(`select pfad from ordner where konto_id = $1 and art = $2 order by reihenfolge limit 1`, [kontoId, art]); return r[0] ? r[0].pfad : null; },
    /* Was ist seit diesem Zeitpunkt neu im Posteingang? Für den Hinweis bei neuer Post */
    async neuImEingang(seit) { return q(`select n.id, coalesce(nullif(n.von_name, ''), n.von_adresse) as von, n.betreff from nachrichten n where n.eingang > $1 and not n.gelesen and n.datum > now() - interval '2 days' and exists (select 1 from fundorte f where f.nachricht_id = n.id and f.ordner = 'INBOX') order by n.datum desc limit 20`, [seit]); },
    async merkerLesen(k) { const r = await q('select wert from merker where schluessel = $1', [k]); return r[0] ? r[0].wert : null; },
    async merkerSetzen(k, wert) { if (wert == null) await q('delete from merker where schluessel = $1', [k]); else await q('insert into merker (schluessel, wert) values ($1, $2) on conflict (schluessel) do update set wert = excluded.wert', [k, String(wert)]); },
    async gesendetOrdner(kontoId) { const r = await q(`select pfad from ordner where konto_id = $1 and art = 'gesendet' order by reihenfolge limit 1`, [kontoId]); return r[0] ? r[0].pfad : null; },
    /* Gerade gesendet: sofort in „Gesendet“ zeigen, noch bevor der Server die Kopie hat. Der Fundort ist vorläufig
       (UIDVALIDITY 0, die es auf keinem Server gibt) und wird beim nächsten Abgleich durch den echten ersetzt. */
    async gesendetVormerken(kontoId, ordner, m) {
      const r = await q(`select least(min(uid), 0) - 1 as u from fundorte where konto_id = $1 and ordner = $2 and uidvalidity = 0`, [kontoId, ordner]);
      return this.nachrichtSpeichern(kontoId, ordner, 0, Number(r[0].u ?? -1), m);
    },
    /* Speichert eine Mail. Ergebnis: 'neu' | 'doppelt' (gleiche Mail schon aus anderem Weg da) | 'bekannt' (genau dieser Fundort schon da) */
    /* Kennt Postkontor die Mail schon (gleiche Message-ID)? Dann nur den neuen Fundort eintragen und true melden. */
    async fundortWennBekannt(kontoId, ordner, uidvalidity, uid, messageId, ungelesen = false, kopf = null) {
      const mid = String(messageId || '').trim().toLowerCase(); if (!mid) return false;
      const n = await q('select id, von_adresse, betreff from nachrichten where message_id = $1', [mid]); if (!n.length) return false;
      /* Gleiche Kennung, aber anderer Absender oder Betreff: nicht verknüpfen, sondern ganz holen und genau vergleichen */
      if (kopf && (glatt(kopf.von) !== glatt(n[0].von_adresse) || glatt(kopf.betreff) !== glatt(n[0].betreff))) return false;
      /* An sich selbst geschickt: In „Gesendet“ gilt sie als gelesen, im Posteingang ist sie trotzdem neu */
      if (ungelesen && ordner === 'INBOX') await q(`update nachrichten set gelesen = false where id = $1 and gelesen
          and exists (select 1 from fundorte f join ordner o on o.konto_id = f.konto_id and o.pfad = f.ordner where f.nachricht_id = $1 and o.art = 'gesendet')
          and not exists (select 1 from fundorte f where f.nachricht_id = $1 and f.ordner = 'INBOX')`, [n[0].id]);
      await q('insert into fundorte (nachricht_id, konto_id, ordner, uidvalidity, uid) values ($1,$2,$3,$4,$5) on conflict do nothing', [n[0].id, kontoId, ordner, uidvalidity, uid]);
      return true;
    },
    async nachrichtSpeichern(kontoId, ordner, uidvalidity, uid, m) {
      let mid = kennung(m);
      const r = await db.transaction(async (tx) => {
        const t = async (sql, w) => (await tx.query(sql, w)).rows;
        const da = await t('select 1 from fundorte where konto_id=$1 and ordner=$2 and uidvalidity=$3 and uid=$4', [kontoId, ordner, uidvalidity, uid]);
        if (da.length) return 'bekannt';
        let ergebnis = 'neu';
        let n = await t('select id, von_adresse, betreff, text, html from nachrichten where message_id = $1', [mid]);
        if (n.length && !gleicheMail(n[0], m)) { mid = zweitkennung(mid, m); n = await t('select id from nachrichten where message_id = $1', [mid]); }
        if (m.unzustellbar) await unzEintragen(t, mid, m.unzustellbar, m.datum);
        if (n.length) ergebnis = 'doppelt';
        else n = await t(`insert into nachrichten (message_id, von_name, von_adresse, an, cc, betreff, datum, text, html, anhaenge, groesse, gelesen, dringend, lesebestaetigung_an, bcc, antwort_auf, kennung_echt)
                          values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17) returning id`,
          [mid, m.vonName || null, m.vonAdresse || null, m.an || null, m.cc || null, m.betreff || '', m.datum || null,
           m.text || null, m.html || null, JSON.stringify(m.anhaenge || []), m.groesse || null, !!m.gelesen, !!m.dringend || WICHTIG.test(m.betreff || ''),
           // war die Mail beim Abholen schon gelesen (z. B. am Handy), wird nicht mehr nachgefragt
           m.lesebestaetigungAn && !m.gelesen ? m.lesebestaetigungAn : null, m.bcc || null, m.antwortAuf || null, String(m.messageId || '').trim() || null]);
        await t('insert into fundorte (nachricht_id, konto_id, ordner, uidvalidity, uid) values ($1,$2,$3,$4,$5)', [n[0].id, kontoId, ordner, uidvalidity, uid]);
        return ergebnis;
      });
      if (r !== 'bekannt') veraltet = true;
      return r;
    },

    /* ---------- Nicht angekommen ---------- */
    /* Einmalig: schon vorhandene Meldungen im Bestand finden. Was älter als 30 Tage ist, gilt als erledigt. */
    async unzustellbarNachtragen() {
      if ((await q(`select 1 from merker where schluessel = 'unzustellbar-1'`)).length) return 0;
      const eigene = (await q('select adresse from konten')).map(k => k.adresse); if (!eigene.length) return 0;
      const rows = await q(`select distinct on (id) id, message_id, von_adresse, betreff, text, datum from nachrichten
        where von_adresse ~* '^(mailer-?daemon|mail-?daemon|postmaster|microsoftexchange|mail\\.delivery)' or betreff ~* '(automatische (antwort|e-?mail)|auto(matic|mated)?[- ]?(reply|antwort|response)|^ *(re|aw|antwort|abwesen))' order by id`);
      let n = 0;
      for (const r of rows) { const u = UNZ.erkennen({ vonAdresse: r.von_adresse, betreff: r.betreff, text: r.text }, { eigene }); if (!u) continue; n++; await unzEintragen(q, r.message_id, u, r.datum, !r.datum || Date.now() - new Date(r.datum) > 30 * 864e5); }
      await q(`insert into merker (schluessel, wert) values ('unzustellbar-1', $1) on conflict do nothing`, [String(n)]);
      return n;
    },
    async unzustellbarMerken(messageId, empfaenger, grund) { await unzEintragen(q, String(messageId).trim().toLowerCase(), { empfaenger: empfaenger.map(e => e.toLowerCase()), grund, originalId: String(messageId).trim().toLowerCase() }, null); },
    /* Alle Konten, je Empfänger ein Eintrag (mit Anzahl), das Neueste oben. Meldungen im Spam zählen nur, wenn es die
       eigene Mail dazu wirklich gibt; sonst sind es gefälschte. */
    async unzustellbarListe(erledigt = false) {
      const rows = await q(`select u.*, m.id as meldung, m.betreff as meldung_betreff,
          exists (select 1 from fundorte f left join ordner o on o.konto_id = f.konto_id and o.pfad = f.ordner where f.nachricht_id = m.id and coalesce(o.art, 'eigen') not in ('spam', 'papierkorb')) as offen_da,
          exists (select 1 from fundorte f left join ordner o on o.konto_id = f.konto_id and o.pfad = f.ordner where f.nachricht_id = m.id and o.art = 'spam') as im_spam
        from unzustellbar u left join lateral (select id, betreff from nachrichten where message_id = u.meldung_id limit 1) m on true
        where u.erledigt = $1 order by u.zeit desc limit 400`, [!!erledigt]);
      const nach = new Map();
      for (const r of rows) {
        const o = (await q(`select s.id, s.betreff, s.datum, f.konto_id, k.name as konto, k.farbe from nachrichten s join fundorte f on f.nachricht_id = s.id
            join ordner o on o.konto_id = f.konto_id and o.pfad = f.ordner and o.art = 'gesendet' join konten k on k.id = f.konto_id
          where s.message_id = $1 or ($2 <> '' and position($2 in lower(coalesce(s.an, '') || ' ' || coalesce(s.cc, ''))) > 0 and s.datum between $3::timestamptz - interval '6 days' and $3::timestamptz + interval '10 minutes')
          order by (s.message_id = $1) desc, s.datum desc limit 1`, [r.original_id || '', r.empfaenger, r.zeit]))[0] || null;
        if (!o && !r.offen_da) continue;
        const k = r.empfaenger || 'm:' + r.meldung_id;
        const g = nach.get(k); if (g) { g.anzahl++; g.schluessel.push(r.meldung_id); continue; }
        nach.set(k, { empfaenger: r.empfaenger, grund: r.grund, zeit: r.zeit, meldung: r.meldung, original: o && o.id, betreff: o ? o.betreff : null, konto_id: o && o.konto_id, konto: o && o.konto, farbe: o && o.farbe, anzahl: 1, schluessel: [r.meldung_id] });
      }
      return [...nach.values()];
    },
    async unzustellbarErledigt(empfaenger, schluessel, wert = true) { await q('update unzustellbar set erledigt = $3 where empfaenger = $1 and meldung_id = any($2::text[])', [String(empfaenger || ''), schluessel || [], !!wert]); },

    /* ---------- Anzeigen ---------- */
    async liste({ bereich = 'alle', kontoId = null, suche = '', ordner = null, sicht = 'eingang', filter = '' } = {}) {
      const w = [], p = [];
      const allesDurchsuchen = !ordner && suche && suche.trim();
      if (ordner && ordner.kontoId && ordner.pfad) {
        p.push(Number(ordner.kontoId)); p.push(String(ordner.pfad));
        w.push(`exists (select 1 from fundorte f2 where f2.nachricht_id = n.id and f2.konto_id = $${p.length - 1} and f2.ordner = $${p.length})`);
      } else if (!allesDurchsuchen && ORDNER_SICHT.has(sicht)) {
        /* Sammelansicht über alle Postfächer: Gesendet, Entwürfe, Archiv, Spam, Papierkorb */
        p.push(sicht); let wo = `o2.art = $${p.length}`;
        if (kontoId) { p.push(Number(kontoId)); wo += ` and f2.konto_id = $${p.length}`; }
        else if (bereich === 'geschaeftlich' || bereich === 'privat') { p.push(bereich); wo += ` and k2.bereich = $${p.length}`; }
        w.push(`exists (select 1 from fundorte f2 join ordner o2 on o2.konto_id = f2.konto_id and o2.pfad = f2.ordner join konten k2 on k2.id = f2.konto_id where f2.nachricht_id = n.id and ${wo})`);
      } else {
        if (!allesDurchsuchen) w.push({ markiert: 'n.markiert', offen: `n.offen and ${NICHT_WEG}`, zurueck: `n.zurueck_bis > now() and ${NICHT_WEG}` }[sicht]
          || `(n.zurueck_bis is null or n.zurueck_bis <= now()) and exists (select 1 from fundorte f2 where f2.nachricht_id = n.id and f2.ordner = 'INBOX')`);
        if (kontoId) { p.push(Number(kontoId)); w.push(`g.anzeige_id = $${p.length}`); }
        if (!kontoId && bereich === 'geschaeftlich') w.push(`g.gesch`);
        if (!kontoId && bereich === 'privat') w.push(`not g.gesch`);
      }
      /* Jedes Wort muss vorkommen, egal wo: Betreff, Absender, Empfänger, Text oder Name eines Anhangs */
      if (suche && suche.trim()) for (const wort of suche.trim().split(/\s+/).slice(0, 8)) {
        p.push('%' + wort.replace(/[\\%_]/g, '\\$&') + '%'); const x = '$' + p.length;
        w.push(`(n.betreff ilike ${x} or n.von_name ilike ${x} or n.von_adresse ilike ${x} or n.an ilike ${x} or n.cc ilike ${x} or n.text ilike ${x} or n.anhaenge::text ilike ${x})`);
      }
      if (filter === 'ungelesen') w.push('not n.gelesen'); else if (filter === 'anhang') w.push('jsonb_array_length(n.anhaenge) > 0'); else if (filter === 'wichtig') w.push('(n.ki_wichtig is not null or n.dringend) and n.bearbeitet is null');
      await einordnen();
      const rows = await q(`
        select n.id, n.von_name, n.von_adresse, n.an, n.betreff, n.datum, n.gelesen, n.markiert, n.offen, n.bearbeitet, n.dringend, n.zurueck_bis, n.ki_satz, n.ki_art, n.ki_wichtig, n.ki_grund, n.ki_am is not null as ki_gesehen,
               jsonb_array_length(n.anhaenge) > 0 as hat_anhang,
               k.id as konto_id, k.name as konto, k.farbe, k.bereich,
               g.gesch, (g.gesch and not g.im_konto) as umgeleitet, g.gemerkt as gesch_gemerkt, g.grund,
               (select count(*)::int from fundorte f3 where f3.nachricht_id = n.id) as wege
        from nachrichten n join pk_einordnung g on g.id = n.id join konten k on k.id = g.anzeige_id
        ${w.length ? 'where ' + w.join(' and ') : ''}
        order by ${sicht === 'zurueck' && !ordner ? 'n.zurueck_bis asc' : 'case when n.zurueck_bis <= now() then greatest(n.zurueck_bis, n.datum) else n.datum end desc nulls last'}, n.id desc limit 2000`, p);
      return ohneDoppelte(rows);
    },
    /* ---------- Kontowächter: Passt die Kontonummer in dieser Mail zum Absender? ---------- */
    async kontowaechter(id) {
      const n = (await q('select id, von_name, von_adresse, betreff, text, html, datum, eingang from nachrichten where id = $1', [id]))[0];
      if (!n || !n.von_adresse) return null;
      const text = (n.betreff || '') + '\n\n' + (n.text || String(n.html || '').replace(/<(style|script)[\s\S]*?<\/\1>/gi, ' ').replace(/<br\s*\/?>|<\/(p|div|tr|li)>/gi, '\n').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' '));
      const konten = await q('select lower(adresse) as a, signatur from konten');
      if (konten.some(k => k.a === n.von_adresse.toLowerCase())) return null;          // selbst geschrieben
      if (!KW.ibans(text).length && !KW.meldetWechsel(text)) return null;               // der Normalfall: nichts zu tun
      const eigene = KW.ibans(konten.map(k => k.signatur || '').join('\n\n'));
      const kreis = KW.kreis(n.von_adresse);
      /* Das Datum in einer Mail kann der Absender fälschen. Kam sie im laufenden Betrieb an, gilt deshalb frühestens „drei Tage vor dem Eintreffen“,
         sonst könnte sich eine rückdatierte Fälschung als die älteste und damit echte ausgeben. Beim allerersten Abholen zählt das Datum der Mail. */
      const start = (await q('select min(eingang) as s from nachrichten'))[0].s;
      const zeit = (a) => `(case when ${a}.eingang > $2::timestamptz + interval '1 day' then greatest(coalesce(${a}.datum, ${a}.eingang), ${a}.eingang - interval '3 days') else coalesce(${a}.datum, ${a}.eingang) end)`;
      /* Spam zählt nie als Vorgeschichte, sonst könnte sich ein Betrüger dort eine vertraute Nummer anlegen */
      const echt = `not exists (select 1 from fundorte f join ordner o on o.konto_id = f.konto_id and o.pfad = f.ordner where f.nachricht_id = v.id and o.art = 'spam')`;
      const vorher = `v.id <> $1 and ${zeit('v')} <= (select ${zeit('x')} from nachrichten x where x.id = $1) and v.text ~* '${KW.GROB}' and ${echt}`;
      const imKreis = kreis.startsWith('@') ? `split_part(lower(v.von_adresse), '@', 2) = $3` : 'lower(v.von_adresse) = $3';
      const wert = kreis.replace(/^@/, '');
      const frueher = await q(`select v.text, v.datum from nachrichten v where ${vorher} and ${imKreis} order by ${zeit('v')}, v.datum limit 40`, [n.id, start, wert]);
      const name = String(n.von_name || '').trim().toLowerCase();
      const gleicherName = name.length > 4 && name.includes(' ') ? await q(`select v.text, v.datum from nachrichten v where ${vorher} and not (${imKreis}) and lower(trim(v.von_name)) = $4 order by ${zeit('v')}, v.datum limit 20`, [n.id, start, wert, name]) : [];
      const bestaetigt = (await q('select iban from bankverbindungen where kreis = $1', [kreis])).map(x => x.iban);
      /* Zum Verwechseln ähnliche Domain: nur gegen Absender, mit denen schon länger geschrieben wird */
      const bekannte = kreis.startsWith('@') ? (await q(`select split_part(lower(von_adresse), '@', 2) as d, count(*)::int as n from nachrichten where von_adresse is not null group by 1`)) : [];
      const hier = (bekannte.find(x => x.d === wert) || { n: 0 }).n;
      const aehnlich = hier <= 3 ? KW.taeuschendAehnlich(wert, bekannte.filter(x => x.n >= 3 && x.n > hier && x.d !== wert).map(x => x.d)) : null;
      return KW.befund({ text, frueher, bestaetigt, gleicherName, eigene, aehnlich });
    },
    async bankverbindungBestaetigen(id) {
      const b = await this.kontowaechter(id); if (!b || !b.neu.length) return false;
      const n = (await q('select von_adresse from nachrichten where id = $1', [id]))[0];
      for (const i of b.neu) await q('insert into bankverbindungen (kreis, iban) values ($1, $2) on conflict do nothing', [KW.kreis(n.von_adresse), i]);
      return true;
    },
    async nachricht(id) {
      const r = await q(`select n.*, (select json_agg(json_build_object('konto', k.name, 'konto_id', k.id, 'farbe', k.farbe, 'ordner', f.ordner) order by k.id)
                           from fundorte f join konten k on k.id = f.konto_id where f.nachricht_id = n.id) as wege
                         from nachrichten n where n.id = $1`, [id]);
      return r[0] || null;
    },
    /* Unterhaltung: alles, was zusammengehört, älteste zuerst. Sicher ist der Verweis in der Mail selbst („Antwort auf …“).
       Ältere Mails haben den Verweis hier nicht gespeichert, dann zählen gleicher Betreff ohne AW/Re/WG und derselbe Gesprächspartner.
       Geschäftliches und Privates werden nie vermischt. */
    async unterhaltung(id) {
      const n = (await q(`select id, message_id, antwort_auf, betreff, von_adresse, an, cc, datum from nachrichten where id = $1`, [id]))[0]; if (!n) return [];
      const eigene = new Set((await q(`select lower(adresse) as a from konten`)).map(x => x.a));
      const gefunden = new Map([[n.id, n]]); let kennungen = [n.message_id, n.antwort_auf].filter(Boolean);
      for (let runde = 0; runde < 30 && kennungen.length && gefunden.size < 200; runde++) {
        const neu = (await q(`select id, message_id, antwort_auf, betreff, von_adresse, an, cc, datum from nachrichten where message_id = any($1) or antwort_auf = any($1) limit 200`, [kennungen])).filter(x => !gefunden.has(x.id));
        neu.forEach(x => gefunden.set(x.id, x)); kennungen = [...new Set(neu.flatMap(x => [x.message_id, x.antwort_auf]).filter(Boolean))];
      }
      const VOR = /^\s*((re|aw|wg|fwd?|antwort)(\[\d+\])?\s*:\s*)+/i, kern = (s) => String(s || '').replace(VOR, '').replace(/\s+/g, ' ').trim().toLowerCase();
      const leute = (x) => (`${x.von_adresse || ''} ${x.an || ''} ${x.cc || ''}`.toLowerCase().match(/[^\s<>,;"']+@[^\s<>,;"']+/g) || []).filter(a => !eigene.has(a));
      const k = kern(n.betreff), partner = new Set(leute(n));
      if (k.length >= 8 && partner.size && n.datum) {
        const nah = await q(`select id, betreff, von_adresse, an, cc, datum from nachrichten where datum between $1::timestamptz - interval '90 days' and $1::timestamptz + interval '90 days' and lower(betreff) like '%' || $2 limit 400`, [n.datum, k.replace(/[\\%_]/g, '\\$&')]);
        const passt = nah.filter(x => kern(x.betreff) === k && leute(x).some(a => partner.has(a)));
        /* Monatlich gleiche Betreffs („Ihre Rechnung“) sind kein Gespräch: Mindestens eine Mail muss sichtbar eine Antwort sein */
        if ([n, ...passt].some(x => VOR.test(x.betreff || ''))) passt.forEach(x => gefunden.set(x.id, x));
      }
      if (gefunden.size < 2) return [];
      return q(`select n.id, n.von_name, n.von_adresse, n.an, n.betreff, n.datum, n.gelesen, left(regexp_replace(coalesce(n.text, ''), '\s+', ' ', 'g'), 140) as anfang, lower(n.von_adresse) = any($3) as eigene
                from nachrichten n where n.id = any($1) and exists (select 1 from fundorte f join konten k on k.id = f.konto_id where f.nachricht_id = n.id
                  and k.bereich in (select k2.bereich from fundorte f2 join konten k2 on k2.id = f2.konto_id where f2.nachricht_id = $2))
                  and not exists (select 1 from fundorte f join ordner o on o.konto_id = f.konto_id and o.pfad = f.ordner where f.nachricht_id = n.id and o.art in ('spam', 'papierkorb', 'entwuerfe'))
                order by n.datum nulls first limit 60`, [[...gefunden.keys()], id, [...eigene]]);
    },
    /* Fundorte einer Mail mit Konto (für Aktionen auf dem Server) */
    async fundorte(id) {
      return q(`select f.ordner, f.uidvalidity, f.uid, k.id as konto_id from fundorte f join konten k on k.id = f.konto_id where f.nachricht_id = $1`, [id]);
    },
    /* Nach Papierkorb/Archiv/Spam: die Mail verschwindet aus dem Posteingang. Ist sie noch woanders im Posteingang, bleibt sie sichtbar. */
    /* Wirklich doppelte Mails: gleicher Absender, gleicher Betreff, höchstens 2 Minuten auseinander
       und Wort für Wort derselbe Inhalt. Eine bleibt immer stehen (bevorzugt die im Geschäftspostfach),
       zurück kommen nur die überflüssigen Kopien. */
    async doppelte() {
      const rows = await q(`select n.id, lower(n.von_adresse) as von, lower(trim(coalesce(n.betreff, ''))) as betreff, n.datum,
          left(coalesce(nullif(n.text, ''), regexp_replace(coalesce(n.html, ''), '<[^>]*>', ' ', 'g')), 20000) as inhalt,
          exists (select 1 from fundorte f join konten k on k.id = f.konto_id where f.nachricht_id = n.id and k.bereich = 'geschaeftlich') as gesch
        from nachrichten n
        where exists (select 1 from fundorte f left join ordner o on o.konto_id = f.konto_id and o.pfad = f.ordner
                      where f.nachricht_id = n.id and coalesce(o.art, 'eingang') not in ('papierkorb', 'spam', 'gesendet', 'entwuerfe'))
        order by n.id`);
      /* Inhalt vergleichbar machen: ohne Leerraum, Zitatzeichen und Weiterleitungs-Kopfzeilen. Eine weitergeleitete Kopie
         enthält das Original vollständig; zwei verschiedene Bestellungen mit anderen Nummern enthalten sich nicht. */
      const glatt = (s) => String(s || '').toLowerCase().replace(/&nbsp;|&amp;|&lt;|&gt;|&quot;/g, ' ').replace(/^\s*>+/gm, '').replace(/[\s\u00a0>*_|-]+/g, '');
      const gleich = (a, b) => { if (!a || !b) return false; if (a === b) return true; const [k, l] = a.length < b.length ? [a, b] : [b, a]; return k.length >= 40 && k.length >= l.length * 0.6 && l.includes(k); };
      const gruppen = new Map(), weg = [];
      for (const r of rows) {
        r.g = glatt(r.inhalt);
        if (!r.datum || !r.g) continue;
        const k = r.von + '|' + r.betreff;
        const t = new Date(r.datum).getTime();
        const g = (gruppen.get(k) || []).find(x => Math.abs(x.t - t) <= 120000 && gleich(x.liste[0].g, r.g));
        if (g) g.liste.push(r); else gruppen.set(k, [...(gruppen.get(k) || []), { t, liste: [r] }]);
      }
      for (const gs of gruppen.values()) for (const g of gs) {
        if (g.liste.length < 2) continue;
        const bleibt = g.liste.find(r => r.gesch) || g.liste[0];
        for (const r of g.liste) if (r !== bleibt) weg.push(r.id);
      }
      return weg;
    },
    async ablegen(id, wohin, erledigt) {
      for (const f of erledigt) {
        await q('delete from fundorte where nachricht_id=$1 and konto_id=$2 and ordner=$3 and uidvalidity=$4 and uid=$5', [id, f.konto_id, f.ordner, f.uidvalidity, f.uid]);
        /* Zielordner bekannt (wird abgeholt) und neue UID vom Server: dort gleich eintragen */
        if (f.neu && (await q('select 1 from ordner where konto_id=$1 and pfad=$2', [f.konto_id, f.neu.ordner])).length)
          await q('insert into fundorte (nachricht_id, konto_id, ordner, uidvalidity, uid) values ($1,$2,$3,$4,$5) on conflict do nothing', [id, f.konto_id, f.neu.ordner, f.neu.uidvalidity, f.neu.uid]);
      }
      const rest = await q('select count(*)::int as n from fundorte where nachricht_id = $1', [id]);
      if (!rest[0].n) await q('update nachrichten set ablage = $2 where id = $1', [id, wohin]);
      return rest[0].n;
    },
    /* Gemerkte Absender: wer einmal als Spam markiert wurde, landet künftig von selbst im Spam-Ordner */
    /* Ordnerliste eines Kontos merken; verschwundene Ordner samt ihren Fundorten entfernen */
    async ordnerSpeichern(kontoId, liste) {
      await db.transaction(async (tx) => {
        const pfade = liste.map(o => o.pfad);
        await tx.query('delete from fundorte where konto_id = $1 and not (ordner = any($2::text[]))', [kontoId, pfade]);
        await tx.query('delete from ordner where konto_id = $1 and not (pfad = any($2::text[]))', [kontoId, pfade]);
        for (const o of liste) await tx.query(`insert into ordner (konto_id, pfad, name, art, eltern, ebene, reihenfolge) values ($1,$2,$3,$4,$5,$6,$7)
          on conflict (konto_id, pfad) do update set name = excluded.name, art = excluded.art, eltern = excluded.eltern, ebene = excluded.ebene, reihenfolge = excluded.reihenfolge`,
          [kontoId, o.pfad, o.name, o.art, o.eltern || '', o.ebene || 0, o.reihenfolge || 0]);
      });
      veraltet = true;
    },
    async ordnerListe() {
      return q(`select o.konto_id, o.pfad, o.name, o.art, o.eltern, o.ebene,
                  (select count(*)::int from fundorte f join nachrichten n on n.id = f.nachricht_id where f.konto_id = o.konto_id and f.ordner = o.pfad and not n.gelesen) as ungelesen,
                  (select count(*)::int from fundorte f where f.konto_id = o.konto_id and f.ordner = o.pfad) as anzahl
                from ordner o order by o.konto_id, o.reihenfolge`);
    },
    /* Was auf dem Server nicht mehr im Ordner liegt (verschoben, gelöscht, neue UIDVALIDITY), verschwindet auch hier */
    async fundorteAbgleichen(kontoId, ordner, uidvalidity, uids) {
      await q('delete from fundorte where konto_id = $1 and ordner = $2 and (uidvalidity <> $3 or not (uid = any($4::bigint[])))', [kontoId, ordner, uidvalidity, uids.map(Number)]);
    },
    async absenderMerken(adresse, regel) {
      const a = String(adresse || '').trim().toLowerCase(); if (!a.includes('@')) return false;
      await q('insert into absender (adresse, regel) values ($1, $2) on conflict (adresse) do update set regel = excluded.regel, seit = now()', [a, regel]);
      return true;
    },
    /* Absender als geschäftlich merken (an) oder vergessen (aus): bei Firmen-Domains gleich die ganze Domain, bei Freemail nur die Adresse */
    async geschaeftlichSetzen(adresse, an = true) {
      const a = String(adresse || '').trim().toLowerCase(); if (!a.includes('@')) return null;
      const domain = '@' + a.split('@')[1];
      const FREI = /^@(gmail\.com|googlemail\.com|web\.de|gmx\.(de|net|at|ch)|t-online\.de|outlook\.(com|de)|hotmail\.(com|de)|live\.(com|de)|yahoo\.(com|de)|icloud\.com|me\.com|mail\.de|freenet\.de|aol\.(com|de)|posteo\.de|online\.de|arcor\.de|1und1\.de)$/;
      /* Privat merken: gilt künftig vor allen Regeln und vor Mistral (z. B. GitHub, Steuerberater in Spanien) */
      const ziel = FREI.test(domain) ? a : domain;
      if (!an) {
        await q(`delete from absender where regel = 'geschaeftlich' and adresse = any($1::text[])`, [[a, domain]]);
        await q(`insert into absender (adresse, regel) values ($1, 'privat') on conflict (adresse) do update set regel = 'privat', seit = now()`, [ziel]);
        return { an: false, regel: [ziel] };
      }
      await q(`delete from absender where regel = 'privat' and adresse = any($1::text[])`, [[a, domain]]);
      const regel = an === 'rechnung' ? 'rechnung' : 'geschaeftlich';
      await q(`insert into absender (adresse, regel) values ($1, $2) on conflict (adresse) do update set regel = excluded.regel, seit = now()`, [ziel, regel]);
      return { an: true, regel: [ziel] };
    },
    async geschaeftlichUmschalten(adresse) {
      const a = String(adresse || '').trim().toLowerCase(); if (!a.includes('@')) return null;
      const da = await q(`select 1 from absender where regel = 'geschaeftlich' and adresse = any($1::text[])`, [[a, '@' + a.split('@')[1]]]);
      return this.geschaeftlichSetzen(a, !da.length);
    },
    /* Regeln aus der Datei einordnung.txt: „privat: github.com“, „geschäftlich: hv-nord.de“, „privat: Tom Kutzscher“ */
    async regelnUebernehmen(text) {
      let n = 0;
      for (const zeile of String(text || '').split(/\r?\n/)) {
        const m = /^\s*(privat|gesch(?:ä|ae)ftlich)\s*:\s*(.+?)\s*$/i.exec(zeile); if (!m) continue;
        const regel = /^privat$/i.test(m[1]) ? 'privat' : 'geschaeftlich';
        let w = m[2].toLowerCase();
        if (w.includes('@')) w = w.startsWith('@') ? w : w;          // Adresse oder @domain
        else if (/^[a-z0-9.-]+\.[a-z]{2,}$/.test(w)) w = '@' + w;     // Domain
        else w = 'name:' + w.replace(/[^\p{L}\p{N} .'-]/gu, '').trim(); // Name
        if (w === 'name:') continue;
        await q(`insert into absender (adresse, regel) values ($1, $2) on conflict (adresse) do update set regel = excluded.regel`, [w, regel]); n++;
      }
      return n;
    },
    /* Von Hand eingeordnet: gilt vor allen Regeln und vor Mistral */
    async bereichHand(id, wert) { await q('update nachrichten set bereich_hand = $2 where id = $1', [id, ['geschaeftlich', 'privat', 'rechnung'].includes(wert) ? wert : null]); },
    /* Für Mistral: Mails im Posteingang privater Konten, die noch keiner eingeordnet hat (neueste zuerst) */
    async unsortiert(max = 40) {
      return q(`select n.id, n.von_name, n.von_adresse, n.an, n.betreff, left(coalesce(n.text, ''), 1800) as text, n.html is not null as hat_html
                from nachrichten n
                where (n.ki_bereich is null or (n.ki_bereich = 'privat' and n.ki_stand < 2)) and n.bereich_hand is null
                  and exists (select 1 from fundorte f join konten k on k.id = f.konto_id where f.nachricht_id = n.id and k.bereich = 'privat' and f.ordner = 'INBOX')
                  and not exists (select 1 from fundorte f join konten k on k.id = f.konto_id where f.nachricht_id = n.id and k.bereich = 'geschaeftlich')
                  and not exists (select 1 from konten kb where kb.bereich = 'geschaeftlich' and position(lower(kb.adresse) in lower(coalesce(n.an, '') || ' ' || coalesce(n.cc, ''))) > 0)
                  and not exists (select 1 from absender a where a.adresse = lower(n.von_adresse) or a.adresse = '@' || split_part(lower(n.von_adresse), '@', 2))
                order by (n.ki_bereich is null) desc, n.datum desc nulls last limit $1`, [max]);
    },
    /* Durchsicht: Post aus den Posteingängen aller Konten, die Mistral noch nicht gelesen hat. Neueste zuerst, höchstens drei Wochen zurück. */
    async ungesehen(max = 40) {
      return q(`select n.id, n.von_name, n.von_adresse, n.an, n.betreff, n.datum, left(coalesce(nullif(n.text, ''), regexp_replace(regexp_replace(coalesce(n.html, ''), '<(style|script)[^>]*>.*?</\\1>', ' ', 'gis'), '<[^>]+>', ' ', 'g')), 9000) as text
                from nachrichten n
                where n.ki_am is null and n.datum > now() - interval '21 days' and n.bearbeitet is null
                  and exists (select 1 from fundorte f where f.nachricht_id = n.id and f.ordner = 'INBOX')
                  and lower(coalesce(n.von_adresse, '')) not in (select lower(adresse) from konten)
                order by n.datum desc limit $1`, [max]);
    },
    async durchsichtSetzen(id, d) { await q('update nachrichten set ki_satz = $2, ki_art = $3, ki_wichtig = $4, ki_grund = $5, ki_am = now() where id = $1', [id, d.satz || null, d.art || null, d.wichtig || null, d.grund || null]); },
    /* Jens sieht es anders: Markierung weg, der Satz bleibt */
    async nichtWichtig(id) { await q('update nachrichten set ki_wichtig = null, ki_grund = null where id = $1', [id]); },
    /* Wie viele Mails warten auf Mistral (Einordnen und Durchsicht zusammen, jede nur einmal) */
    async wartetAufMistral() { const a = await this.unsortiert(500), b = await this.ungesehen(500); return new Set([...a, ...b].map(x => x.id)).size; },
    /* ki_stand 2: mit den neuen Regeln (Dez. 2026) gelesen; ältere „privat“-Urteile schaut Mistral beim Kehraus noch einmal an */
    async kiBereichSetzen(id, bereich) { await q('update nachrichten set ki_bereich = $2, ki_stand = 2 where id = $1', [id, ['geschaeftlich', 'rechnung'].includes(bereich) ? bereich : 'privat']); },
    async absenderVergessen(adresse) { await q('delete from absender where adresse = $1', [String(adresse || '').trim().toLowerCase()]); },
    async absenderListe(regel = 'spam') { return q('select adresse, regel, seit from absender where regel = $1 order by seit desc', [regel]); },
    /* Mails im Posteingang, deren Absender als Spam gemerkt ist */
    async spamImPosteingang() {
      return (await q(`select n.id from nachrichten n join absender a on a.adresse = lower(n.von_adresse) and a.regel = 'spam'
                       where exists (select 1 from fundorte f where f.nachricht_id = n.id and f.ordner = 'INBOX')`)).map(r => r.id);
    },
    /* Wichtiges darf nie im Spam liegen: Mails im Spam-Ordner, die nach Hausmeister-Arbeit aussehen (Zähler, Ablesung,
       Verwaltung, Schlüssel, Wasser, Heizung ...) oder von bekannten Geschäftskontakten kommen.
       „fremd“ heißt: Mit diesem Absender gab es noch nie Post. Lockwörter wie Rechnung, dringend oder Auftrag reichen dann nicht, die schreibt jeder Betrüger. */
    async spamRetten() {
      const bekannt = `(exists (select 1 from absender a where a.regel in ('geschaeftlich', 'rechnung', 'privat')
                          and (a.adresse = lower(n.von_adresse) or a.adresse = '@' || split_part(lower(n.von_adresse), '@', 2)))
               or exists (select 1 from kontakte c where c.adresse = lower(n.von_adresse))
               or exists (select 1 from fundorte h join konten k on k.id = h.konto_id join nachrichten m on m.id = h.nachricht_id
                          left join ordner q on q.konto_id = h.konto_id and q.pfad = h.ordner
                          where k.bereich = 'geschaeftlich' and lower(m.von_adresse) = lower(n.von_adresse) and coalesce(q.art, 'eingang') not in ('spam', 'papierkorb')))`;
      return q(`select distinct on (n.id) n.id, f.konto_id, lower(n.von_adresse) as von, not ${bekannt} as fremd,
          exists (select 1 from absender a where a.regel = 'privat' and a.adresse = lower(n.von_adresse)) as privat from nachrichten n
          join fundorte f on f.nachricht_id = n.id
          join ordner o on o.konto_id = f.konto_id and o.pfad = f.ordner and o.art = 'spam'
        where not exists (select 1 from fundorte g left join ordner p on p.konto_id = g.konto_id and p.pfad = g.ordner
                          where g.nachricht_id = n.id and coalesce(p.art, 'eingang') <> 'spam')
          and not exists (select 1 from absender a where a.regel = 'spam' and a.adresse = lower(n.von_adresse) and a.seit > now() - interval '1 minute')
          and (${bekannt}
               or n.betreff ~* '(m(ü|ue)lltonne|wasserschaden|rohrbruch|z(ä|ae)hlerst(a|ä|ae)nd|z(ä|ae)hlerwechsel|ablesung|hausverwaltung|heizungsausfall|treppenhaus|hausmeister|winterdienst|wohnungs(ü|ue)bergabe|schl(ü|ue)ssel(ü|ue)bergabe|[a-zäöüß]{3,}(stra(ß|ss)e|str\\.) ?[0-9])')
        order by n.id`);
    },
    async ausSpamMerken(id) { await q('update nachrichten set aus_spam = true, gelesen = false where id = $1', [id]); },
    async dringendSetzen(id) { await q('update nachrichten set dringend = true, gelesen = false where id = $1', [id]); },
    async spamRegelWeg(adresse) { await q(`delete from absender where regel = 'spam' and adresse = $1`, [String(adresse || '').toLowerCase()]); },
    /* Gelesen, aber noch zu erledigen: eigene Merkhilfe, bleibt nur in Postkontor */
    /* Zurückstellen: Die Mail verschwindet aus dem Posteingang und kommt zur gewählten Zeit oben wieder herein. Nur hier, das Postfach bleibt, wie es ist. */
    async zurueckstellen(id, bis) {
      const t = bis ? new Date(bis) : null;
      if (t && (isNaN(t) || t.getTime() < Date.now() - 60000)) throw new Error('Dieser Zeitpunkt ist schon vorbei.');
      await q('update nachrichten set zurueck_bis = $2 where id = $1', [id, t && t.toISOString()]); return t && t.toISOString();
    },
    async wiederDa(seit) { return (await q('select count(*)::int as n from nachrichten where zurueck_bis > $1 and zurueck_bis <= now()', [new Date(seit).toISOString()]))[0].n; },
    /* Zahlen für die Ordner links */
    async sichten({ bereich = 'alle', kontoId = null } = {}) {
      await einordnen();
      const b = Number(kontoId) ? `and g.anzeige_id = ${Math.trunc(Number(kontoId))}` : bereich === 'geschaeftlich' ? 'and g.gesch' : bereich === 'privat' ? 'and not g.gesch' : '';
      /* Jede Zahl für sich über ihren kleinen Index: Diese Abfrage läuft bei jedem Klick mit */
      const z = (wo, von = 'nachrichten n') => `(select count(distinct n.id)::int from ${von} join pk_einordnung g on g.id = n.id where ${wo} ${b})`;
      return (await q(`select
          ${z(`not n.gelesen and (n.zurueck_bis is null or n.zurueck_bis <= now())`, `nachrichten n join fundorte f on f.nachricht_id = n.id and f.ordner = 'INBOX'`)} as eingang,
          ${z('n.markiert')} as markiert, ${z(`n.offen and ${NICHT_WEG}`)} as offen, ${z(`n.zurueck_bis > now() and ${NICHT_WEG}`)} as zurueck`))[0];
    },
    /* Die ganze Datenbank als ein Paket, für die Sicherung außer Haus */
    async paket() { const b = await db.dumpDataDir('gzip'); return Buffer.from(await b.arrayBuffer()); },
    /* Bearbeitet: wirklich abgehakt. Damit ist sie auch gelesen und nicht mehr „noch zu erledigen“. Bleibt nur in Postkontor. */
    async bearbeitetSetzen(id, wert) {
      if (wert) await q('update nachrichten set bearbeitet = now(), offen = false where id = $1', [id]);
      else await q('update nachrichten set bearbeitet = null where id = $1', [id]);
    },
    async offenSetzen(id, wert) { await q('update nachrichten set offen = $2, bearbeitet = case when $2 then null else bearbeitet end where id = $1', [id, !!wert]); },
    async markieren(id, wert) { await q('update nachrichten set markiert = $2 where id = $1', [id, !!wert]); },
    async lesebestaetigungErledigt(id, wie) { await q('update nachrichten set lesebestaetigung = $2 where id = $1', [id, wie === 'gesendet' ? 'gesendet' : 'abgelehnt']); },
    async gelesen(id, wert = true) { await q('update nachrichten set gelesen = $2 where id = $1', [id, !!wert]); },
    /* ---------- Adressbuch ---------- */
    async kontakte(suche = '') {
      const s = '%' + String(suche || '').trim() + '%';
      return q(`select adresse, name, firma, telefon, notiz, quelle from kontakte
                where $1 = '%%' or adresse ilike $1 or name ilike $1 or firma ilike $1
                order by lower(coalesce(nullif(name, ''), adresse))`, [s]);
    },
    async kontaktSpeichern(k) {
      const a = String((k && k.adresse) || '').trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(a)) throw new Error('Die E-Mail-Adresse sieht nicht gültig aus.');
      const t = (x) => String(x || '').trim().slice(0, 300);
      await q(`insert into kontakte (adresse, name, firma, telefon, notiz, quelle) values ($1,$2,$3,$4,$5,$6)
               on conflict (adresse) do update set name = excluded.name, firma = excluded.firma, telefon = excluded.telefon, notiz = excluded.notiz, geaendert = now()`,
        [a, t(k.name), t(k.firma), t(k.telefon), t(k.notiz), k.quelle === 'thunderbird' ? 'thunderbird' : 'hand']);
      return a;
    },
    async kontakt(adresse) { return (await q('select adresse, name, firma, telefon, notiz, quelle from kontakte where adresse = $1', [String(adresse || '').trim().toLowerCase()]))[0] || null; },
    /* Aus einer Mail übernehmen: Was schon im Adressbuch steht, bleibt; nur leere Felder werden ergänzt */
    async kontaktErgaenzen(k) {
      const alt = await this.kontakt(k.adresse);
      const a = await this.kontaktSpeichern(alt ? { ...Object.fromEntries(['name', 'firma', 'telefon', 'notiz'].map(f => [f, alt[f] || k[f]])), adresse: k.adresse, quelle: alt.quelle } : k);
      return { neu: !alt, kontakt: await this.kontakt(a) };
    },
    async kontaktLoeschen(adresse) { await q('delete from kontakte where adresse = $1', [String(adresse || '').trim().toLowerCase()]); },
    /* Übernahme (z. B. aus Thunderbird): Vorhandene bleiben, wie sie sind; fehlende Namen werden ergänzt */
    async kontakteUebernehmen(liste) {
      let neu = 0;
      for (const k of liste || []) {
        const a = String(k.adresse || '').trim().toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(a)) continue;
        const r = await q(`insert into kontakte (adresse, name, firma, telefon, quelle) values ($1,$2,$3,$4,'thunderbird')
                           on conflict (adresse) do update set name = case when kontakte.name = '' then excluded.name else kontakte.name end
                           returning (xmax = 0) as neu`, [a, String(k.name || '').trim(), String(k.firma || '').trim(), String(k.telefon || '').trim()]);
        if (r[0] && r[0].neu) neu++;
      }
      return neu;
    },
    /* Abgleich mit Kontor. Was aus Kontor stammt, richtet sich ganz nach Kontor (auch beim Löschen).
       Selbst angelegte Kontakte bleiben; Firma und Telefon kommen aber aus Kontor, wenn dort etwas steht. */
    async kontakteAusKontor(liste) {
      const L = (liste || []).filter(k => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(k.adresse || '')));
      if (!L.length) return { neu: 0, geaendert: 0, weg: 0, gesamt: 0 };
      return db.transaction(async (t) => {
        let neu = 0, geaendert = 0;
        for (const k of L) {
          const w = [k.adresse.trim().toLowerCase(), k.name || '', k.firma || '', k.telefon || '', k.notiz || ''];
          const r = (await t.query(`insert into kontakte (adresse, name, firma, telefon, notiz, quelle) values ($1,$2,$3,$4,$5,'kontor')
            on conflict (adresse) do update set
              name = case when kontakte.quelle = 'kontor' or kontakte.name = '' then excluded.name else kontakte.name end,
              firma = coalesce(nullif(excluded.firma, ''), kontakte.firma),
              telefon = case when kontakte.quelle = 'kontor' then excluded.telefon else coalesce(nullif(excluded.telefon, ''), kontakte.telefon) end,
              notiz = case when kontakte.quelle = 'kontor' or kontakte.notiz = '' then excluded.notiz else kontakte.notiz end, geaendert = now()
            where (case when kontakte.quelle = 'kontor' or kontakte.name = '' then excluded.name else kontakte.name end,
                   coalesce(nullif(excluded.firma, ''), kontakte.firma),
                   case when kontakte.quelle = 'kontor' then excluded.telefon else coalesce(nullif(excluded.telefon, ''), kontakte.telefon) end,
                   case when kontakte.quelle = 'kontor' or kontakte.notiz = '' then excluded.notiz else kontakte.notiz end)
                  is distinct from (kontakte.name, kontakte.firma, kontakte.telefon, kontakte.notiz)
            returning (xmax = 0) as neu`, w)).rows[0];
          if (r) { if (r.neu) neu++; else geaendert++; }
        }
        const weg = (await t.query(`delete from kontakte where quelle = 'kontor' and not (adresse = any($1::text[])) returning adresse`, [L.map(k => k.adresse.trim().toLowerCase())])).rows.length;
        return { neu, geaendert, weg, gesamt: L.length };
      });
    },
    /* Vorschläge beim Tippen: Adressbuch zuerst, dann Leute, die einem geschrieben haben */
    async vorschlaege(text, max = 8) {
      const s = String(text || '').trim(); if (s.length < 1) return [];
      const p = '%' + s + '%';
      return q(`select adresse, name, 'adressbuch' as art from kontakte where adresse ilike $1 or name ilike $1
                union all
                select distinct on (lower(von_adresse)) lower(von_adresse) as adresse, coalesce(von_name, '') as name, 'post' as art
                  from nachrichten where von_adresse is not null and (von_adresse ilike $1 or von_name ilike $1)
                    and lower(von_adresse) not in (select adresse from kontakte)
                    and lower(von_adresse) not in (select adresse from absender where regel = 'spam')
                    and von_adresse !~* '(no-?reply|noreply|donotreply|mailer-daemon)'
                order by 1 limit 60`, [p]).then(r => {
        const k = s.toLowerCase();
        const vorne = (x) => (x.name.toLowerCase().startsWith(k) || x.adresse.startsWith(k)) ? 0 : 1;
        return r.sort((x, y) => (x.art === y.art ? 0 : x.art === 'adressbuch' ? -1 : 1) || vorne(x) - vorne(y)
          || (x.name || x.adresse).localeCompare(y.name || y.adresse, 'de')).slice(0, max);
      });
    },
    async zahlen() {
      const r = await q(`select (select count(*)::int from nachrichten) as mails,
                                (select count(distinct f.nachricht_id)::int from fundorte f join nachrichten n on n.id = f.nachricht_id where f.ordner = 'INBOX' and not n.gelesen) as ungelesen,
                                (select count(*)::int from fundorte where ordner = 'INBOX') - (select count(distinct nachricht_id)::int from fundorte where ordner = 'INBOX') as doppelt`);
      return r[0];
    }
  };
}

module.exports = { oeffnen, kennung, SCHEMA };
