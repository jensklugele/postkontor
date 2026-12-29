'use strict';
/* Postkontor – Anhänge ansehen und speichern. In der Datenbank steht nur, wie ein Anhang heißt und wie groß er ist.
   Die Datei selbst wird erst beim Klick frisch aus dem Postfach geholt. Gelesen wird nur, im Postfach ändert sich nichts. */
const path = require('node:path');
const { simpleParser } = require('mailparser');

/* Nur diese Arten werden direkt geöffnet. Alles andere, vor allem Programme und Dateien mit Makros, darf man nur speichern. */
const OFFEN = new Set(['pdf', 'jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'tif', 'tiff', 'heic', 'txt', 'csv', 'docx', 'xlsx', 'pptx', 'odt', 'ods', 'odp', 'ics', 'vcf', 'mp3', 'wav', 'm4a', 'mp4', 'mov']);
const endung = (name) => path.extname(String(name || '')).slice(1).toLowerCase();
const darfOeffnen = (name) => OFFEN.has(endung(name));

/* Dateiname aus einer fremden Mail: keine Ordner, keine Steuerzeichen, keine unter Windows reservierten Namen */
function sichererName(name) {
  let n = String(name || '').normalize('NFC').replace(/[\u0000-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/[<>:"/\\|?*]/g, '_').replace(/^\.+/, '').replace(/[. ]+$/, '').trim();
  if (n.length > 120) { const e = path.extname(n).slice(0, 12); n = n.slice(0, 120 - e.length) + e; }
  if (/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(n)) n = '_' + n;
  return n || 'Anhang';
}

/* Dieselbe Auswahl und Reihenfolge wie beim Abholen, damit die Nummer passt */
const auswahl = (p) => (p.attachments || []).filter(a => a.contentDisposition !== 'inline' || !a.cid);

/* nummer = null: alle Anhänge auf einmal, zum Weiterleiten */
async function holen(verbindung, fundorte, nummer, erwartet = {}) {
  const fehler = [];
  for (const f of fundorte) {
    const c = verbindung(f.konto, f.passwort);
    try {
      await c.connect();
      const lock = await c.getMailboxLock(f.ordner);
      try {
        if (Number(c.mailbox.uidValidity) !== Number(f.uidvalidity)) throw new Error('Das Postfach hat sich verändert. Bitte einmal abholen.');
        const m = await c.fetchOne(String(f.uid), { source: true }, { uid: true });
        if (!m || !m.source) throw new Error('Die Mail liegt nicht mehr an dieser Stelle. Bitte einmal abholen.');
        const liste = auswahl(await simpleParser(m.source, { skipImageLinks: true }));
        if (nummer == null) return liste.map(a => ({ name: sichererName(a.filename || 'Anhang'), inhalt: a.content }));
        const a = liste[nummer];
        if (!a || (erwartet.name && (a.filename || 'Anhang') !== erwartet.name)) throw new Error('Der Anhang wurde in der Mail nicht gefunden.');
        return { name: sichererName(a.filename || 'Anhang'), inhalt: a.content };
      } finally { lock.release(); }
    } catch (e) { fehler.push(`${f.konto.name}: ${String(e.responseText || e.message || e).slice(0, 160)}`); }
    finally { await c.logout().catch(() => c.close()); }
  }
  throw new Error(fehler.join(' · ') || 'Für dieses Konto ist kein Passwort hinterlegt.');
}
/* Wie ein Browser vermerken, dass die Datei aus dem Internet kommt: Word und Excel öffnen sie dann in der geschützten Ansicht, und Windows prüft Programme vor dem Start */
function herkunftMerken(datei) {
  try {
    if (process.platform === 'win32') require('node:fs').writeFileSync(datei + ':Zone.Identifier', '[ZoneTransfer]\r\nZoneId=3\r\n');
    else if (process.platform === 'darwin') require('node:child_process').execFileSync('/usr/bin/xattr', ['-w', 'com.apple.quarantine', `0081;${Math.floor(Date.now() / 1000).toString(16)};Postkontor;`, datei]);
  } catch { /* Datenträger ohne diesen Vermerk, etwa ein USB-Stick */ }
}
module.exports = { herkunftMerken, holen, sichererName, darfOeffnen, endung };
