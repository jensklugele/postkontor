'use strict';
/* Postkontor – Sicherung außer Haus. Einmal am Tag geht eine Kopie der ganzen Mail-Datenbank auf den eigenen Server.
   Verschlüsselt wird hier auf dem Rechner (AES-256-GCM). Der Server sieht nur Zahlensalat, den Schlüssel bekommt er nie.
   Aus dem Notfallcode entstehen zwei getrennte Werte: der Schlüssel und der „Ort“, unter dem die Sicherungen liegen.
   Mit Serveradresse und Notfallcode lässt sich auf einem neuen Rechner alles zurückholen. */
const crypto = require('node:crypto');
const ZEICHEN = 'ABCDEFGHJKMNPQRSTVWXYZ23456789';           // ohne I, L, O, U, 0, 1: beim Abschreiben nichts zu verwechseln
const KOPF = Buffer.from('POSTKONTOR-SICHERUNG-1\n');

/* 30 Zeichen in Sechsergruppen, rund 147 Bit Zufall */
function neuerCode() { let s = ''; while (s.length < 30) s += ZEICHEN[crypto.randomInt(ZEICHEN.length)]; return s.match(/.{6}/g).join('-'); }
function rein(code) {
  const s = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (s.length !== 30 || [...s].some(c => !ZEICHEN.includes(c))) throw new Error('Der Notfallcode stimmt so nicht. Er hat fünf Gruppen mit je sechs Zeichen.');
  return s;
}
const ableiten = (code, wozu) => Buffer.from(crypto.hkdfSync('sha256', Buffer.from(rein(code)), Buffer.from('postkontor-sicherung'), Buffer.from(wozu), 32));
const ortAus = (code) => ableiten(code, 'ort').toString('hex');

function verschluesseln(daten, code) {
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', ableiten(code, 'schluessel'), iv); c.setAAD(KOPF);
  const mitte = Buffer.concat([c.update(daten), c.final()]);
  return Buffer.concat([KOPF, iv, mitte, c.getAuthTag()]);
}
function entschluesseln(paket, code) {
  if (paket.length < KOPF.length + 28 || !paket.subarray(0, KOPF.length).equals(KOPF)) throw new Error('Das ist keine Postkontor-Sicherung.');
  const p = paket.subarray(KOPF.length), d = crypto.createDecipheriv('aes-256-gcm', ableiten(code, 'schluessel'), p.subarray(0, 12));
  d.setAAD(KOPF); d.setAuthTag(p.subarray(p.length - 16));
  try { return Buffer.concat([d.update(p.subarray(12, p.length - 16)), d.final()]); }
  catch { throw new Error('Der Notfallcode passt nicht zu dieser Sicherung, oder sie ist beschädigt.'); }
}

function basis(adresse) {
  const a = String(adresse || '').trim().replace(/\/+$/, '');
  const test = process.env.POSTKONTOR_TEST_OHNE_TLS === '1' && /^http:\/\/127\.0\.0\.1[:/]/.test(a);
  if (!/^https:\/\/[^\s/]+/i.test(a) && !test) throw new Error('Der Server muss mit https:// beginnen.');
  return a;
}
async function antwort(r) { let d = null; try { d = await r.json(); } catch {} if (!r.ok || !d || d.ok === false) throw new Error((d && d.fehler) || `Der Server antwortet nicht richtig (${r.status}).`); return d; }

/* Sichern: packen, verschlüsseln, zur Probe wieder entschlüsseln, dann erst hochladen */
async function sichern(daten, { adresse, schluessel, code }) {
  const paket = verschluesseln(daten, code);
  const probe = crypto.createHash('sha256').update(entschluesseln(paket, code)).digest('hex');
  if (probe !== crypto.createHash('sha256').update(daten).digest('hex')) throw new Error('Die Probe der Sicherung ist fehlgeschlagen.');
  const r = await fetch(basis(adresse) + '/sicherung/post/hoch', { method: 'POST', body: paket, signal: AbortSignal.timeout(60 * 60000),
    headers: { 'content-type': 'application/octet-stream', 'x-kontor-token': schluessel, 'x-sicherung-ort': ortAus(code), 'x-sicherung-sha256': crypto.createHash('sha256').update(paket).digest('hex') } });
  return antwort(r);
}
async function liste({ adresse, code }) {
  return (await antwort(await fetch(basis(adresse) + '/sicherung/post/liste', { signal: AbortSignal.timeout(20000), headers: { 'x-sicherung-ort': ortAus(code) } }))).sicherungen;
}
async function holen({ adresse, code, name }) {
  if (!/^[0-9_-]+\.pks$/.test(String(name))) throw new Error('Diese Sicherung gibt es nicht.');
  const r = await fetch(basis(adresse) + '/sicherung/post/holen/' + name, { signal: AbortSignal.timeout(60 * 60000), headers: { 'x-sicherung-ort': ortAus(code) } });
  if (!r.ok) throw new Error('Die Sicherung lässt sich nicht holen.');
  return entschluesseln(Buffer.from(await r.arrayBuffer()), code);
}

/* Das Blatt zum Ausdrucken. Ohne diesen Code kommt niemand an die Sicherung, auch Jens nicht und auch wir nicht. */
function notfallblatt({ adresse, code }) {
  return ['POSTKONTOR · NOTFALLBLATT', '='.repeat(40), '', 'Mit diesem Blatt holst du alle Mails auf einen neuen Rechner.',
    'Bitte ausdrucken und an einem sicheren Ort aufheben, nicht neben dem Rechner.', '',
    'Server:       ' + basis(adresse), 'Notfallcode:  ' + rein(code).match(/.{6}/g).join('-'), '',
    'So geht es:', '1. Postkontor auf dem neuen Rechner installieren und starten.', '2. Links unten auf „Lokal gespeichert“ und dann „Sicherung außer Haus“ klicken.',
    '3. „Zurückholen“ wählen, Server und Notfallcode eintippen.', '4. Die Passwörter der Postfächer einmal neu eingeben. Die liegen aus Sicherheitsgründen nicht lesbar in der Sicherung.', '',
    'Wer dieses Blatt hat, kann die Mails lesen. Geht der Code verloren, ist die Sicherung wertlos.', '', 'Erstellt am ' + new Date().toLocaleDateString('de-DE')].join('\r\n');
}
module.exports = { neuerCode, rein, ortAus, verschluesseln, entschluesseln, sichern, liste, holen, notfallblatt };
