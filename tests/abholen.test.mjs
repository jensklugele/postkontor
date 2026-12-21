import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
process.env.POSTKONTOR_TEST_OHNE_TLS = '1';
const hoodiecrow = require('hoodiecrow-imap');
const DB = require('../src/main/datenbank.js');
const POST = require('../src/main/abholen.js');

const roh = (id, betreff, von) => `From: ${von}\r\nTo: info@muster.example\r\nSubject: ${betreff}\r\nMessage-ID: <${id}@muster.example>\r\nDate: Mon, 21 Dec 2026 10:00:00 +0100\r\n\r\nHallo, ${betreff}`;

test('Abholen per IMAP: Test, erstes Abholen, nur Neues, keine Doppelten über zwei Konten', async () => {
  const server = hoodiecrow({ secureConnection: false, storage: { INBOX: { messages: [
    { raw: roh(1, 'Licht im Treppenhaus', '"Frau Berger" <berger@hv.example>'), flags: ['\\Seen'] },
    { raw: roh(2, 'Winterdienst', 'lindner@weg.example') }] } } });
  await new Promise(r => server.listen(11431, r));
  try {
    const db = await DB.oeffnen();
    const basis = { farbe: '#8b5cf6', imap_host: 'localhost', imap_port: 11431, benutzer: 'testuser', passwort: 'x' };
    const a = await db.kontoMitPasswort(await db.kontoSpeichern({ ...basis, name: 'Info', adresse: 'info@muster.example', bereich: 'geschaeftlich' }));
    const b = await db.kontoMitPasswort(await db.kontoSpeichern({ ...basis, name: 'Privat', adresse: 'p@muster.example', bereich: 'privat' }));

    assert.deepEqual(await POST.testen(a, 'testpass'), { ok: true, mails: 2, ungelesen: 1 });
    const falsch = await POST.testen(a, 'falsch');
    assert.equal(falsch.ok, false); assert.match(falsch.fehler, /Anmeldung abgelehnt/);

    const ohne = ({ ordner, ...r }) => r;
    const erst = await POST.abholen(db, a, 'testpass');
    assert.deepEqual(ohne(erst), { konto: 'Info', neu: 2, doppelt: 0, fehler: null });
    const zweit = await POST.abholen(db, a, 'testpass');
    assert.deepEqual(ohne(zweit), { konto: 'Info', neu: 0, doppelt: 0, fehler: null });
    assert.deepEqual(zweit.ordner.map(o => [o.ordner, o.ab, o.geladen]), [['INBOX', 2, 0]], 'beim zweiten Mal wird nur ab der höchsten UID gefragt und nichts neu geladen');
    /* Zweites Konto sieht dieselben Mails (wie bei Weiterleitung): werden nicht doppelt gespeichert */
    { const { ordner, ...r } = await POST.abholen(db, b, 'testpass'); assert.deepEqual(r, { konto: 'Privat', neu: 0, doppelt: 2, fehler: null }); }

    const liste = await db.liste({});
    assert.equal(liste.length, 2);
    assert.deepEqual(liste.map(m => [m.betreff, m.gelesen]).sort(), [['Licht im Treppenhaus', true], ['Winterdienst', false]]);
    assert.equal((await db.zahlen()).doppelt, 2);
    await db.schliessen();
  } finally { await new Promise(r => server.close(r)); }
});
