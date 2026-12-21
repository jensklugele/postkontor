import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
process.env.POSTKONTOR_TEST_OHNE_TLS = '1';
const hoodiecrow = require('hoodiecrow-imap');
const DB = require('../src/main/datenbank.js');
const POST = require('../src/main/abholen.js');
const A = require('../src/main/aktionen.js');
const roh = (id, betreff) => `From: a@hv.example\r\nTo: info@muster.example\r\nSubject: ${betreff}\r\nMessage-ID: <${id}@x>\r\nDate: Mon, 21 Dec 2026 10:00:00 +0100\r\n\r\nHallo`;

test('Ordner für Papierkorb, Archiv und Spam werden gefunden (Sonderkennung vor Namen)', () => {
  const l = [{ path: 'INBOX' }, { path: 'Papierkorb', name: 'Papierkorb' }, { path: 'Gel', specialUse: '\\Trash' }, { path: 'Spam', name: 'Spam' }, { path: '[Gmail]/Alle', specialUse: '\\All' }];
  assert.equal(A.zielOrdner(l, 'papierkorb'), 'Gel');
  assert.equal(A.zielOrdner(l, 'spam'), 'Spam');
  assert.equal(A.zielOrdner(l, 'archiv'), null);
  assert.equal(A.zielOrdner(l, 'archiv', true), '[Gmail]/Alle');
});

test('Löschen, Archivieren, Markieren gelten auf dem Server und in Postkontor', async () => {
  const server = hoodiecrow({ secureConnection: false, storage: {
    INBOX: { messages: [{ raw: roh(1, 'Werbung') }, { raw: roh(2, 'Rechnung') }, { raw: roh(3, 'Termin') }] },
    '': { separator: '/', folders: { Papierkorb: { 'special-use': '\\Trash', messages: [] }, Spam: { 'special-use': '\\Junk', messages: [] } } } } });
  await new Promise(r => server.listen(11433, r));
  try {
    const db = await DB.oeffnen();
    const k = await db.kontoMitPasswort(await db.kontoSpeichern({ name: 'Info', adresse: 'info@muster.example', bereich: 'geschaeftlich', farbe: '#8b5cf6', imap_host: 'localhost', imap_port: 11433, benutzer: 'testuser', passwort: 'x' }));
    await POST.abholen(db, k, 'testpass');
    const id = async (b) => (await db.liste()).find(m => m.betreff === b).id;
    const tun = async (b, art, wert) => {
      const nid = await id(b);
      const fo = (await db.fundorte(nid)).map(f => ({ ...f, konto: k, passwort: 'testpass' }));
      const r = await A.ausfuehren(POST.verbindung, fo, art, wert);
      assert.deepEqual(r.fehler, []);
      if (art === 'markieren') await db.markieren(nid, wert); else await db.ablegen(nid, art, r.ok);
      return r;
    };
    await tun('Werbung', 'papierkorb');
    const r = await tun('Rechnung', 'archiv');
    assert.equal(r.ok[0].ziel, 'Archiv', 'Archiv wird angelegt, wenn es fehlt');
    await tun('Termin', 'markieren', true);
    const liste = await db.liste();
    assert.deepEqual(liste.map(m => [m.betreff, m.markiert]), [['Termin', true]]);
    assert.equal((await db.zahlen()).ungelesen, 1);
    /* Gegenprobe direkt auf dem Server */
    const c = POST.verbindung(k, 'testpass'); await c.connect();
    const zahl = async (o) => (await c.status(o, { messages: true })).messages;
    assert.equal(await zahl('INBOX'), 1); assert.equal(await zahl('Papierkorb'), 1); assert.equal(await zahl('Archiv'), 1);
    const lock = await c.getMailboxLock('INBOX'); const m = await c.fetchOne('*', { flags: true }); lock.release();
    assert.ok(m.flags.has('\\Flagged'));
    await c.logout(); await db.schliessen();
  } finally { await new Promise(r => server.close(r)); }
});
