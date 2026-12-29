'use strict';
/* Postkontor – Mails per IMAP abholen. Liest nur, ändert nichts im Postfach.
   Beim ersten Abholen die letzten MAX_ERST Mails, danach nur, was fehlt. */
const { ImapFlow } = require('imapflow');
const { simpleParser } = require('mailparser');
const UNZ = require('./unzustellbar');

const MAX_ERST = 300;

const VORLAGEN = {
  ionos: { name: 'IONOS', imap_host: 'imap.ionos.de', imap_port: 993, smtp_host: 'smtp.ionos.de', smtp_port: 465 },
  gmail: { name: 'Gmail', imap_host: 'imap.gmail.com', imap_port: 993, smtp_host: 'smtp.gmail.com', smtp_port: 465,
           hinweis: 'Bei Gmail ein App-Passwort verwenden (Google-Konto → Sicherheit → App-Passwörter), nicht das normale Passwort.' }
};

function verbindung(konto, passwort, mehr = {}) {
  /* Ausnahme nur für die automatische Prüfung mit einem Test-Server auf diesem Rechner */
  const nurTest = process.env.POSTKONTOR_TEST_OHNE_TLS === '1' && konto.imap_host === 'localhost';
  const c = new ImapFlow({
    host: konto.imap_host, port: Number(konto.imap_port) || 993, secure: !nurTest, doSTARTTLS: nurTest ? false : undefined,
    auth: { user: konto.benutzer, pass: passwort },
    logger: false, emitLogs: false,
    tls: { rejectUnauthorized: true, minVersion: 'TLSv1.2' }, ...mehr
  });
  c.on('error', () => {});   // Abbrüche melden die laufenden Befehle selbst; ohne Empfänger würde das Programm abstürzen
  return c;
}

/* Verständliche Fehlermeldung statt Technik */
function meldung(e) {
  const t = String((e && (e.responseText || e.message)) || e);
  if (/auth|login|credentials|password|invalid/i.test(t)) return 'Anmeldung abgelehnt. Benutzername oder Passwort stimmt nicht (bei Gmail: App-Passwort nötig).';
  if (/ENOTFOUND|EAI_AGAIN/i.test(t)) return 'Server nicht gefunden. Adresse prüfen oder Internet prüfen.';
  if (/ETIMEDOUT|timeout/i.test(t)) return 'Server antwortet nicht. Internet prüfen und später noch einmal versuchen.';
  if (/ECONNREFUSED/i.test(t)) return 'Server lehnt die Verbindung ab. Port prüfen (IMAP meist 993).';
  if (/certificate|self signed/i.test(t)) return 'Das Sicherheitszertifikat des Servers ist nicht vertrauenswürdig. Abgebrochen.';
  return 'Verbindung fehlgeschlagen: ' + t.slice(0, 160);
}

async function testen(konto, passwort) {
  const c = verbindung(konto, passwort);
  try { await c.connect(); const s = await c.status('INBOX', { messages: true, unseen: true }); await c.logout(); return { ok: true, mails: s.messages, ungelesen: s.unseen }; }
  catch (e) { try { c.close(); } catch {} return { ok: false, fehler: meldung(e) }; }
}

function adressen(feld) {
  if (!feld) return null;
  const liste = Array.isArray(feld) ? feld : [feld];
  return liste.flatMap(a => a.value || []).map(v => v.name ? `${v.name} <${v.address}>` : v.address).join(', ') || null;
}

/* Dringend: Priority/Importance/X-Priority 1–2 */
function dringlichkeit(p) {
  const h = p.headers;
  // mailparser fasst X-Priority, Importance und Priority zu „priority“ = high/normal/low zusammen
  if (p.priority === 'high' || h.get('priority') === 'high') return true;
  const xp = String(h.get('x-priority') || ''); const imp = String(h.get('importance') || ''); const pr = String(h.get('priority') || '');
  return /^\s*[12]\b/.test(xp) || /high/i.test(imp) || /urgent/i.test(pr);
}
/* Bittet der Absender um eine Lesebestätigung? Dann die Adresse, sonst null */
function leseAnfrage(p) {
  const v = p.headers.get('disposition-notification-to');
  if (!v) return null;
  const a = (v.value && v.value[0] && v.value[0].address) || (typeof v === 'string' ? (v.match(/<([^>]+)>/) || [null, v])[1] : v.text);
  return a ? String(a).trim().slice(0, 254) : null;
}

async function zerlegen(quelle, eintrag, eigene = []) {
  const p = await simpleParser(quelle, { skipImageLinks: true });
  const von = p.from && p.from.value && p.from.value[0] || {};
  let unzustellbar = null; try { unzustellbar = UNZ.erkennen({ vonAdresse: von.address, betreff: p.subject, text: p.text }, { roh: quelle, eigene }); } catch {}
  return {
    unzustellbar,
    messageId: p.messageId || (eintrag.envelope && eintrag.envelope.messageId) || '',
    vonName: von.name || null, vonAdresse: von.address || null,
    an: adressen(p.to), cc: adressen(p.cc), bcc: adressen(p.bcc), antwortAuf: typeof p.inReplyTo === 'string' ? p.inReplyTo.slice(0, 400) : null,
    betreff: p.subject || '',
    datum: p.date || eintrag.internalDate || null,
    text: p.text || null, html: typeof p.html === 'string' ? p.html : null,
    anhaenge: (p.attachments || []).filter(a => a.contentDisposition !== 'inline' || !a.cid)
      .map(a => ({ name: a.filename || 'Anhang', typ: a.contentType, groesse: a.size })),
    groesse: eintrag.size || null,
    dringend: dringlichkeit(p),
    lesebestaetigungAn: leseAnfrage(p),
    gelesen: eintrag.flags ? eintrag.flags.has('\\Seen') : false
  };
}

/* Ordner eines Postfachs: Art bestimmen (Sonderkennung, sonst übliche Namen), unnötige Gmail-Sammelordner auslassen */
const ART_USE = { '\\Inbox': 'eingang', '\\Sent': 'gesendet', '\\Drafts': 'entwuerfe', '\\Archive': 'archiv', '\\Junk': 'spam', '\\Trash': 'papierkorb',
  '\\All': 'alle', '\\Flagged': 'markiert', '\\Important': 'wichtig' };
const ART_NAME = [[/^inbox$/i, 'eingang'], [/^(gesendet|gesendete objekte|gesendete elemente|sent|sent items|sent messages)$/i, 'gesendet'],
  [/^(entw(ü|ue)rfe|drafts)$/i, 'entwuerfe'], [/^(archiv|archive)$/i, 'archiv'], [/^(spam|junk|junk-e-mail)$/i, 'spam'],
  [/^(papierkorb|trash|gelöschte objekte|deleted items|deleted messages)$/i, 'papierkorb']];
const REIHE = ['eingang', 'entwuerfe', 'gesendet', 'archiv', 'spam', 'papierkorb'];
const AUSLASSEN = new Set(['alle', 'markiert', 'wichtig']);

function ordnerArt(o) {
  if (String(o.path).toUpperCase() === 'INBOX') return 'eingang';
  if (o.specialUse && ART_USE[o.specialUse]) return ART_USE[o.specialUse];
  /* Gmail-Sammelordner ohne eigene Mails (doppeln nur, was schon woanders liegt) */
  const g = /^\[(?:Gmail|Google Mail)\][/.](.+)$/i.exec(String(o.path));
  if (g && /^(wichtig|important)$/i.test(g[1])) return 'wichtig';
  if (g && /^(markiert|starred|mit stern)$/i.test(g[1])) return 'markiert';
  if (g && /^(alle nachrichten|all mail)$/i.test(g[1])) return 'alle';
  for (const [re, art] of ART_NAME) if (re.test(o.name || '') && !(o.parentPath || '').length) return art;
  return 'eigen';
}

function ordnerAufbereiten(liste) {
  const raus = [];
  for (const o of liste) {
    if (o.flags && (o.flags.has('\\Noselect') || o.flags.has('\\NonExistent'))) continue;
    const art = ordnerArt(o);
    if (AUSLASSEN.has(art)) continue;
    const name = String(o.path).toUpperCase() === 'INBOX' ? 'Posteingang' : (o.name || o.path);
    raus.push({ pfad: o.path, name, art, eltern: o.parentPath || '', ebene: String(o.path).split(o.delimiter || '/').length - 1 });
  }
  const rang = (o) => (REIHE.indexOf(o.art) >= 0 && !o.eltern ? REIHE.indexOf(o.art) : 50);
  raus.sort((x, y) => rang(x) - rang(y) || String(x.pfad).localeCompare(String(y.pfad), 'de'));
  return raus.map((o, i) => ({ ...o, reihenfolge: i }));
}

/* Zahlenliste kurz schreiben: [1,2,3,7] → „1:3,7“ */
function uidBereich(uids) {
  const u = [...uids].sort((a, b) => a - b), raus = [];
  for (let i = 0; i < u.length; i++) { let j = i; while (u[j + 1] === u[j] + 1) j++; raus.push(i === j ? `${u[i]}` : `${u[i]}:${u[j]}`); i = j; }
  return raus.join(',');
}
/* Mails zu Paketen schnüren: höchstens 25 Stück oder rund 8 MB am Stück, damit große Anhänge den Speicher nicht füllen */
function pakete(liste, stueck = 25, bytes = 8 * 1024 * 1024) {
  const raus = []; let p = [], b = 0;
  for (const e of liste) {
    const g = Number(e.size) || 0;
    if (p.length && (p.length >= stueck || b + g > bytes)) { raus.push(p); p = []; b = 0; }
    p.push(e); b += g;
  }
  if (p.length) raus.push(p);
  return raus;
}

/* Einen Ordner abholen: Neues holen und abgleichen, was auf dem Server inzwischen fehlt (verschoben oder gelöscht).
   Ergebnis true = der Ordner ist vollständig auf dem Stand des Servers. */
async function ordnerAbholen(c, db, konto, ordner, fortschritt, ergebnis) {
  const lock = await c.getMailboxLock(ordner);
  try {
    const mb = c.mailbox; const uidv = Number(mb.uidValidity);
    const t0 = Date.now(); let geladen = 0, verknuepft = 0, ganz = true;
    const vorhanden = mb.exists ? await c.search({ all: true }, { uid: true }) : [];
    /* Liefert der Server keine Liste (Fehler, Zeitüberschreitung), wird nichts gelöscht – sonst würde alles neu geladen */
    const listeDa = Array.isArray(vorhanden);
    if (listeDa) await db.fundorteAbgleichen(konto.id, ordner, uidv, vorhanden); else ganz = false;
    const bekannt = new Set(await db.bekannteUids(konto.id, ordner, uidv));
    let hoechste = 0, kleinste = Infinity;
    for (const u of bekannt) { if (u > hoechste) hoechste = u; if (u < kleinste) kleinste = u; }
    const max = /spam|papierkorb|trash|junk/i.test(ordner) ? 100 : MAX_ERST;
    let bereich = null, nachUid = true;
    if (listeDa) {
      /* Es fehlt, was der Server ab unserer ältesten Mail hat und wir nicht. Beim ersten Mal: die letzten „max“ Mails. */
      const fehlt = bekannt.size ? vorhanden.filter(u => u > kleinste && !bekannt.has(u)) : [...vorhanden].sort((a, b) => a - b).slice(-max);
      if (fehlt.length) bereich = uidBereich(fehlt);
    } else if (hoechste > 0) bereich = `${hoechste + 1}:*`;
    else if (mb.exists) { bereich = `${Math.max(1, mb.exists - max + 1)}:*`; nachUid = false; }
    const liste = [];
    if (bereich) for await (const e of c.fetch(bereich, { uid: true, envelope: true, flags: true, size: true, internalDate: true }, { uid: nachUid })) {
      if (!bekannt.has(e.uid)) liste.push(e);
    }
    /* Das Neueste zuerst. Nur beim allerersten Abholen von alt nach neu, damit nach einem Abbruch keine Lücke bleibt. */
    liste.sort((a, b) => bekannt.size ? b.uid - a.uid : a.uid - b.uid);
    let n = 0; const offen = [];
    const stand = (neu) => fortschritt({ konto: konto.name, kontoId: konto.id, ordner, geholt: ++n, gesamt: liste.length, neu });
    for (const e of liste) {
      /* Schon bekannt (z. B. dieselbe Mail im Posteingang und unter einem Gmail-Label)? Dann nur den Fundort merken, nichts neu laden. */
      const mid = e.envelope && e.envelope.messageId;
      if (mid && await db.fundortWennBekannt(konto.id, ordner, uidv, e.uid, mid, !(e.flags && e.flags.has('\\Seen')), { von: e.envelope.from && e.envelope.from[0] && e.envelope.from[0].address, betreff: e.envelope.subject })) { ergebnis.doppelt++; verknuepft++; stand(false); }
      else offen.push(e);
    }
    /* Neue Mails im Paket holen statt jede einzeln zu bestellen */
    for (const paket of pakete(offen)) {
      const wartet = new Map(paket.map(e => [e.uid, e]));
      for await (const voll of c.fetch(uidBereich(wartet.keys()), { uid: true, source: true }, { uid: true })) {
        const e = wartet.get(voll.uid); if (!e || !voll.source) continue;
        wartet.delete(voll.uid);
        const m = await zerlegen(voll.source, e, ergebnis.eigene || [konto.adresse]);
        const r = await db.nachrichtSpeichern(konto.id, ordner, uidv, e.uid, m); geladen++;
        if (r === 'neu') ergebnis.neu++; else if (r === 'doppelt') ergebnis.doppelt++;
        stand(r === 'neu');
      }
      if (wartet.size) ganz = false;   // etwas kam nicht an: beim nächsten Mal noch einmal nachsehen
    }
    (ergebnis.ordner = ergebnis.ordner || []).push({ ordner, ab: hoechste, geladen, verknuepft, ms: Date.now() - t0 });
    return ganz;
  } finally { lock.release(); }
}

/* Holt Neues aus einem Konto. Der Posteingang kommt immer zuerst; andere Ordner nur, wenn sich auf dem Server etwas geändert hat.
   nur: Liste von Ordnern, die allein geprüft werden (z. B. nach dem Senden). fortschritt({konto, ordner, geholt, gesamt, neu}) wird laufend gemeldet. */
async function abholen(db, konto, passwort, fortschritt = () => {}, { nur = null } = {}) {
  const ergebnis = { konto: konto.name, neu: 0, doppelt: 0, fehler: null };
  Object.defineProperty(ergebnis, 'eigene', { value: (await db.q('select adresse from konten')).map(k => k.adresse), enumerable: false });
  const c = verbindung(konto, passwort);
  try {
    await c.connect();
    if (nur) { for (const pfad of nur) await ordnerAbholen(c, db, konto, pfad, fortschritt, ergebnis); await c.logout(); return ergebnis; }
    await ordnerAbholen(c, db, konto, 'INBOX', fortschritt, ergebnis);
    const roh = await c.list({ statusQuery: { messages: true, uidNext: true, uidValidity: true } });
    const ordner = ordnerAufbereiten(roh);
    await db.ordnerSpeichern(konto.id, ordner);
    /* Stand eines Ordners auf dem Server: Kommt oder geht dort eine Mail, ändert sich mindestens eine der drei Zahlen */
    const jetzt = new Map(roh.map(o => { const s = o.status; return [o.path, s && !s.error && s.uidNext != null && s.uidValidity != null && s.messages != null ? `${s.uidValidity}/${s.uidNext}/${s.messages}` : null]; }));
    const zuletzt = await db.ordnerStaende(konto.id);
    const fehler = [];
    /* Reihenfolge beim Holen: eigene Ordner und Labels, dann Gesendet und Co., Spam und Papierkorb zuletzt */
    const vorrang = { eigen: 1, entwuerfe: 2, gesendet: 3, archiv: 4, spam: 5, papierkorb: 6 };
    for (const o of ordner.filter(x => x.art !== 'eingang').sort((a, b) => (vorrang[a.art] ?? 1) - (vorrang[b.art] ?? 1))) {
      const s = jetzt.get(o.pfad);
      if (s && zuletzt.get(o.pfad) === s) continue;   // unverändert
      try { const ganz = await ordnerAbholen(c, db, konto, o.pfad, fortschritt, ergebnis); await db.ordnerStandMerken(konto.id, o.pfad, ganz ? s : null); }
      catch (e) { if (!c.usable) throw e; fehler.push(o.name); }
    }
    if (fehler.length) ergebnis.hinweis = 'Nicht lesbar: ' + fehler.join(', ');
    await c.logout();
  } catch (e) { try { c.close(); } catch {} ergebnis.fehler = meldung(e); }
  return ergebnis;
}

module.exports = { abholen, testen, VORLAGEN, meldung, zerlegen, verbindung, ordnerAufbereiten, uidBereich, pakete };
