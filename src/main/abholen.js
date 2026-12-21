'use strict';
/* Postkontor – Mails per IMAP abholen. Liest nur, ändert nichts im Postfach.
   Beim ersten Abholen die letzten MAX_ERST Mails, danach nur Neues (ab der höchsten bekannten UID). */
const { ImapFlow } = require('imapflow');
const { simpleParser } = require('mailparser');

const MAX_ERST = 300;

const VORLAGEN = {
  ionos: { name: 'IONOS', imap_host: 'imap.ionos.de', imap_port: 993, smtp_host: 'smtp.ionos.de', smtp_port: 465 },
  gmail: { name: 'Gmail', imap_host: 'imap.gmail.com', imap_port: 993, smtp_host: 'smtp.gmail.com', smtp_port: 465,
           hinweis: 'Bei Gmail ein App-Passwort verwenden (Google-Konto → Sicherheit → App-Passwörter), nicht das normale Passwort.' }
};

function verbindung(konto, passwort) {
  /* Ausnahme nur für die automatische Prüfung mit einem Test-Server auf diesem Rechner */
  const nurTest = process.env.POSTKONTOR_TEST_OHNE_TLS === '1' && konto.imap_host === 'localhost';
  return new ImapFlow({
    host: konto.imap_host, port: Number(konto.imap_port) || 993, secure: !nurTest, doSTARTTLS: nurTest ? false : undefined,
    auth: { user: konto.benutzer, pass: passwort },
    logger: false, emitLogs: false,
    tls: { rejectUnauthorized: true, minVersion: 'TLSv1.2' }
  });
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

async function zerlegen(quelle, eintrag) {
  const p = await simpleParser(quelle, { skipImageLinks: true });
  const von = p.from && p.from.value && p.from.value[0] || {};
  return {
    messageId: p.messageId || (eintrag.envelope && eintrag.envelope.messageId) || '',
    vonName: von.name || null, vonAdresse: von.address || null,
    an: adressen(p.to), cc: adressen(p.cc),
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

/* Einen Ordner abholen: Neues holen und abgleichen, was auf dem Server inzwischen fehlt (verschoben oder gelöscht) */
async function ordnerAbholen(c, db, konto, ordner, fortschritt, ergebnis) {
  const lock = await c.getMailboxLock(ordner);
  try {
    const mb = c.mailbox; const uidv = Number(mb.uidValidity);
    const t0 = Date.now(); let geladen = 0, verknuepft = 0;
    const vorhanden = mb.exists ? await c.search({ all: true }, { uid: true }) : [];
    /* Liefert der Server keine Liste (Fehler, Zeitüberschreitung), wird nichts gelöscht – sonst würde alles neu geladen */
    if (Array.isArray(vorhanden)) await db.fundorteAbgleichen(konto.id, ordner, uidv, vorhanden);
    const hoechste = await db.hoechsteUid(konto.id, ordner, uidv);
    let bereich, nachUid;
    if (hoechste > 0) { bereich = `${hoechste + 1}:*`; nachUid = true; }
    else { const max = /spam|papierkorb|trash|junk/i.test(ordner) ? 100 : MAX_ERST; if (!mb.exists) bereich = null; else bereich = `${Math.max(1, mb.exists - max + 1)}:*`; nachUid = false; }
    const liste = [];
    if (bereich) for await (const e of c.fetch(bereich, { uid: true, envelope: true, flags: true, size: true, internalDate: true }, { uid: nachUid })) {
      if (e.uid > hoechste) liste.push(e);
    }
    let n = 0;
    for (const e of liste) {
      /* Schon bekannt (z. B. dieselbe Mail im Posteingang und unter einem Gmail-Label)? Dann nur den Fundort merken, nichts neu laden. */
      const mid = e.envelope && e.envelope.messageId;
      if (mid && db.fundortWennBekannt && await db.fundortWennBekannt(konto.id, ordner, uidv, e.uid, mid)) { ergebnis.doppelt++; verknuepft++; fortschritt({ konto: konto.name, ordner, geholt: ++n, gesamt: liste.length }); continue; }
      const voll = await c.fetchOne(String(e.uid), { source: true }, { uid: true });
      const m = await zerlegen(voll.source, e);
      const r = await db.nachrichtSpeichern(konto.id, ordner, uidv, e.uid, m); geladen++;
      if (r === 'neu') ergebnis.neu++; else if (r === 'doppelt') ergebnis.doppelt++;
      fortschritt({ konto: konto.name, ordner, geholt: ++n, gesamt: liste.length });
    }
    (ergebnis.ordner = ergebnis.ordner || []).push({ ordner, ab: hoechste, geladen, verknuepft, ms: Date.now() - t0 });
  } finally { lock.release(); }
}

/* Holt Neues aus allen Ordnern eines Kontos (Posteingang zuerst). fortschritt({konto, ordner, geholt, gesamt}) wird laufend gemeldet. */
async function abholen(db, konto, passwort, fortschritt = () => {}) {
  const ergebnis = { konto: konto.name, neu: 0, doppelt: 0, fehler: null };
  const c = verbindung(konto, passwort);
  try {
    await c.connect();
    const ordner = ordnerAufbereiten(await c.list());
    if (db.ordnerSpeichern) await db.ordnerSpeichern(konto.id, ordner);
    const fehler = [];
    /* Reihenfolge beim Holen: Posteingang, dann eigene Ordner und Labels, dann Gesendet und Co., Spam und Papierkorb zuletzt */
    const vorrang = { eingang: 0, eigen: 1, entwuerfe: 2, gesendet: 3, archiv: 4, spam: 5, papierkorb: 6 };
    for (const o of [...ordner].sort((a, b) => (vorrang[a.art] ?? 1) - (vorrang[b.art] ?? 1))) {
      try { await ordnerAbholen(c, db, konto, o.pfad, fortschritt, ergebnis); }
      catch (e) { if (o.art === 'eingang') throw e; fehler.push(o.name); }
    }
    if (fehler.length) ergebnis.hinweis = 'Nicht lesbar: ' + fehler.join(', ');
    await c.logout();
  } catch (e) { try { c.close(); } catch {} ergebnis.fehler = meldung(e); }
  return ergebnis;
}

module.exports = { abholen, testen, VORLAGEN, meldung, zerlegen, verbindung, ordnerAufbereiten };
