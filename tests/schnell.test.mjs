import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
process.env.POSTKONTOR_TEST_OHNE_TLS = '1';
const hoodiecrow = require('hoodiecrow-imap');
const { SMTPServer } = require('smtp-server');
const DB = require('../src/main/datenbank.js');
const POST = require('../src/main/abholen.js');
const SENDEN = require('../src/main/senden.js');
const KI = require('../src/main/ki.js');
const { waechter } = require('../src/main/waechter.js');
const roh = (id, betreff = 'M' + id, an = 'info@muster.example') => `From: a@hv.example\r\nTo: ${an}\r\nSubject: ${betreff}\r\nMessage-ID: <${id}@x>\r\nDate: Mon, 21 Dec 2026 10:00:00 +0100\r\n\r\nHallo ${betreff}`;
const warte = async (f, ms = 8000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f()) return true; await new Promise(r => setTimeout(r, 30)); } return false; };
async function aufbau(port, storage, plugins) {
  const server = hoodiecrow({ secureConnection: false, storage, plugins }); await new Promise(r => server.listen(port, r));
  const db = await DB.oeffnen();
  const k = await db.kontoMitPasswort(await db.kontoSpeichern({ name: 'Info', adresse: 'info@muster.example', bereich: 'geschaeftlich', farbe: '#8b5cf6', imap_host: 'localhost', imap_port: port, benutzer: 'testuser', passwort: 'x' }));
  return { server, db, k, zu: async () => { await db.schliessen(); await new Promise(r => server.close(r)); } };
}

test('Unveränderte Ordner werden übersprungen, neue Mails darin trotzdem gefunden; das Neueste kommt zuerst', async () => {
  const { server, db, k, zu } = await aufbau(11441, { INBOX: { messages: [{ raw: roh(1) }] }, '': { separator: '/', folders: { A: { messages: [{ raw: roh(2) }] }, B: { messages: [{ raw: roh(3) }] } } } });
  try {
    assert.equal((await POST.abholen(db, k, 'testpass')).neu, 3);
    assert.deepEqual((await POST.abholen(db, k, 'testpass')).ordner.map(o => o.ordner), ['INBOX']);
    server.appendMessage('A', [], false, Buffer.from(roh(4)));
    for (const i of [5, 6]) server.appendMessage('INBOX', [], false, Buffer.from(roh(i)));
    const holte = []; const r = await POST.abholen(db, k, 'testpass', (f) => { if (f.neu) holte.push(f.ordner); });
    assert.equal(r.neu, 3); assert.deepEqual(r.ordner.map(o => o.ordner), ['INBOX', 'A']); assert.deepEqual(holte, ['INBOX', 'INBOX', 'A']);
    /* Lücke unterhalb der höchsten Nummer wird erkannt und nachgeholt */
    await db.q("delete from fundorte where ordner = 'INBOX' and uid = (select max(uid) - 1 from fundorte where ordner = 'INBOX')");
    assert.equal((await POST.abholen(db, k, 'testpass')).doppelt, 1);
    assert.equal((await db.liste()).length, 3);
  } finally { await zu(); }
});

test('Pakete und UID-Bereiche', () => {
  assert.equal(POST.uidBereich([7, 1, 2, 3, 9, 10]), '1:3,7,9:10');
  assert.deepEqual(POST.pakete([{ size: 9e6 }, { size: 1 }, { size: 9e6 }]).map(p => p.length), [1, 1, 1]);
  assert.deepEqual(POST.pakete(Array.from({ length: 60 }, () => ({ size: 10 }))).map(p => p.length), [25, 25, 10]);
});

test('Wächter: meldet neue Post sofort und verbindet sich nach einem Abbruch neu', async () => {
  const { server, k, zu } = await aufbau(11442, { INBOX: { messages: [{ raw: roh(1) }] } }, ['IDLE']);
  const verb = []; let gemeldet = 0;
  const w = waechter({ verbindung: (...a) => { const c = POST.verbindung(...a); verb.push(c); return c; }, neuePost: () => gemeldet++, ruhe: 50, pausen: [100] });
  try {
    w.starten([{ konto: k, passwort: 'testpass' }]);
    assert.ok(await warte(() => verb[0] && verb[0].idling)); await new Promise(r => setTimeout(r, 200));
    server.appendMessage('INBOX', [], false, Buffer.from(roh(2)));
    assert.ok(await warte(() => gemeldet === 1), 'neue Mail gemeldet');
    verb[0].close();
    assert.ok(await warte(() => verb.length === 2 && gemeldet === 2), 'neu verbunden und nachgesehen');
  } finally { w.anhalten(); await new Promise(r => setTimeout(r, 200)); assert.equal(verb.length, 2); await zu(); }
});

test('Gesendet: sofort sichtbar, danach mit der Kopie vom Server verschmolzen, an sich selbst bleibt sie neu', async () => {
  const smtp = new SMTPServer({ secure: false, disabledCommands: ['STARTTLS'], onAuth(a, _s, cb) { cb(null, { user: 1 }); }, onData(s, _x, cb) { s.resume(); s.on('end', cb); } });
  await new Promise(r => smtp.listen(11588, '127.0.0.1', r));
  const { server, db, k, zu } = await aufbau(11443, { INBOX: { messages: [] }, '': { separator: '/', folders: { Gesendet: { 'special-use': '\\Sent', messages: [] } } } });
  const konto = { ...k, smtp_host: 'localhost', smtp_port: 11588 };
  try {
    await POST.abholen(db, k, 'testpass');
    const pfad = await db.gesendetOrdner(k.id); assert.equal(pfad, 'Gesendet');
    const gesendet = () => db.liste({ ordner: { kontoId: k.id, pfad } });
    const e = await SENDEN.verschicken(konto, 'testpass', { an: 'info@muster.example', betreff: 'Test an mich', text: 'Hallo' });
    await db.gesendetVormerken(k.id, pfad, await POST.zerlegen(e.roh, { flags: new Set(['\\Seen']) }));
    assert.deepEqual((await gesendet()).map(m => [m.betreff, m.gelesen]), [['Test an mich', true]], 'da, bevor der Server die Kopie hat');
    assert.equal((await db.liste()).length, 0);
    assert.equal(await SENDEN.gesendetAblegen(konto, 'testpass', e.roh, pfad), pfad);
    await POST.abholen(db, k, 'testpass', undefined, { nur: [pfad] });
    assert.equal((await gesendet()).length, 1, 'nicht doppelt');
    assert.equal((await db.q('select count(*)::int as n from fundorte where uidvalidity = 0'))[0].n, 0);
    server.appendMessage('INBOX', [], false, e.roh);
    await POST.abholen(db, k, 'testpass');
    assert.deepEqual((await db.liste()).map(m => [m.betreff, m.gelesen]), [['Test an mich', false]]);
  } finally { await new Promise(r => smtp.close(r)); await zu(); }
});

test('Einordnung wird gemerkt und nach jeder Änderung richtig neu gerechnet', async () => {
  const db = await DB.oeffnen();
  const g = await db.kontoSpeichern({ name: 'Info', adresse: 'info@hms.example', bereich: 'geschaeftlich', farbe: '#8b5cf6', imap_host: 'x', imap_port: 1, benutzer: 'x' });
  const p = await db.kontoSpeichern({ name: 'Privat', adresse: 'j@gmail.com', bereich: 'privat', farbe: '#34d399', imap_host: 'x', imap_port: 1, benutzer: 'x' });
  const neu = (konto, uid, von) => db.nachrichtSpeichern(konto, 'INBOX', 1, uid, { messageId: 'm' + konto + uid, vonAdresse: von, betreff: 'B' + uid, datum: new Date(2026, 1, uid) });
  const z = async () => [(await db.liste({ bereich: 'geschaeftlich' })).length, (await db.liste({ bereich: 'privat' })).length];
  await neu(p, 1, 'x@firma.example'); await neu(p, 2, 'freund@gmail.com'); assert.deepEqual(await z(), [0, 2]);
  await neu(g, 1, 'y@firma.example'); assert.deepEqual(await z(), [2, 1], 'Firma ist jetzt Geschäftskontakt');
  await db.geschaeftlichSetzen('freund@gmail.com'); assert.deepEqual(await z(), [3, 0]);
  const id = (await db.liste())[0].id; await db.bereichHand(id, 'privat'); assert.deepEqual(await z(), [2, 1]);
  await db.kontoLoeschen(g); assert.equal((await db.liste()).length, 2);
  await Promise.all([neu(p, 5, 'a@b.example'), db.liste(), db.konten(), neu(p, 6, 'c@d.example'), db.liste()]); assert.equal((await db.liste()).length, 4);
  await db.schliessen();
});

test('Kontakt aus der Signatur: nur was wirklich in der Mail steht; Vorhandenes bleibt', async () => {
  const mail = { von_name: 'Hähn, Christiane', von_adresse: 'C.Haehn@hv-muster.example', betreff: 'Neue Ansprechpartnerin', text: 'Hallo,\nich bin Ihr neuer Kontakt.\n\nViele Grüße\nChristiane Hähn\nObjektbetreuung\nHV Muster GmbH\nTel. +49 (0)341 / 123 45-67\nMusterweg 5, 04318 Leipzig\n\nAm 20.12.2026 um 10:00 schrieb Hausmeister:\n> Tel. 0179 9999999' };
  assert.doesNotMatch(KI.ohneVerlauf(mail.text), /0179/);
  const k = KI.kontaktLesen(JSON.stringify({ name: 'Christiane Hähn', firma: 'HV Muster GmbH', funktion: 'Objektbetreuung', telefon: '0341 1234567', mobil: '0179 9999999', anschrift: 'Musterweg 5, 04318 Leipzig', webseite: 'www.erfunden.example' }), mail);
  assert.deepEqual(k, { adresse: 'c.haehn@hv-muster.example', name: 'Christiane Hähn', firma: 'HV Muster GmbH', telefon: '0341 1234567', notiz: 'Objektbetreuung · Musterweg 5, 04318 Leipzig' });
  assert.equal(KI.kontaktLesen('Quatsch', mail).name, 'Hähn, Christiane');
  const db = await DB.oeffnen();
  await db.kontaktSpeichern({ adresse: k.adresse, name: 'Frau Hähn' });
  const r = await db.kontaktErgaenzen(k); assert.equal(r.neu, false); assert.deepEqual([r.kontakt.name, r.kontakt.firma], ['Frau Hähn', 'HV Muster GmbH']);
  await db.schliessen();
});

test('Mistral wecken: Modell wird geladen, Zustand erkannt, Aussetzer verziehen, Fehler im Klartext', async () => {
  let da = false, tags = 0, kaputt = false; const rufe = [];
  const s = http.createServer((q, a) => { let d = ''; q.on('data', c => d += c); q.on('end', () => {
    if (q.url === '/api/tags') { if (++tags === 1) return q.socket.destroy(); return a.end(JSON.stringify({ models: [{ name: 'mistral-nemo:latest' }] })); }
    if (q.url === '/api/ps') return a.end(JSON.stringify({ models: da ? [{ name: 'mistral-nemo:latest' }] : [] }));
    const j = JSON.parse(d); rufe.push(j.keep_alive); if (kaputt) { a.statusCode = 500; return a.end(JSON.stringify({ error: 'out of memory' })); } da = j.keep_alive !== 0; a.end('{"done":true}'); }); });
  await new Promise(r => s.listen(0, '127.0.0.1', r)); process.env.POSTKONTOR_KI_URL = `http://127.0.0.1:${s.address().port}`;
  try {
    assert.equal((await KI.status()).laeuft, true); assert.equal(await KI.wach(), false);
    await KI.wecken(); assert.equal(await KI.wach(), true); await KI.schlafen(); assert.equal(await KI.wach(), false); assert.deepEqual(rufe, ['5m', 0]);
    kaputt = true; await assert.rejects(KI.wecken(), /out of memory/);
  } finally { s.close(); delete process.env.POSTKONTOR_KI_URL; }
});

test('Beschädigte Datenbank: Eine Mail in zwei Fassungen leert nicht die Ansicht', async () => {
  const db = await DB.oeffnen();
  const k = await db.kontoSpeichern({ name: 'Info', adresse: 'info@hms.example', bereich: 'geschaeftlich', farbe: '#8b5cf6', imap_host: 'x', imap_port: 1, benutzer: 'x' });
  for (const i of [1, 2]) await db.nachrichtSpeichern(k, 'INBOX', 1, i, { messageId: 'm' + i, vonAdresse: 'a@b.example', betreff: 'B' + i, datum: new Date(2026, 1, i) });
  await db.q('alter table fundorte drop constraint fundorte_nachricht_id_fkey'); await db.q('alter table nachrichten drop constraint nachrichten_pkey'); await db.q('alter table nachrichten drop constraint nachrichten_message_id_key');
  await db.q('insert into nachrichten select * from nachrichten where id = 1');
  assert.equal((await db.konten()).length, 1); assert.equal((await db.liste()).length, 2);
  await db.schliessen();
});
