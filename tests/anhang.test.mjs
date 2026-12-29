import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
process.env.POSTKONTOR_TEST_OHNE_TLS = '1';
const hoodiecrow = require('hoodiecrow-imap');
const DB = require('../src/main/datenbank.js'), POST = require('../src/main/abholen.js'), A = require('../src/main/anhang.js');
const pdf = Buffer.from('%PDF-1.4 Prüfinhalt äöü\n'.repeat(50));
const roh = ['From: a@hv.example', 'To: info@muster.example', 'Subject: Mit Anhang', 'Message-ID: <1@x>', 'Date: Mon, 21 Dec 2026 10:00:00 +0100', 'MIME-Version: 1.0', 'Content-Type: multipart/mixed; boundary=G', '', '--G', 'Content-Type: text/plain', '', 'Hallo', '--G',
  'Content-Type: image/png; name=logo.png', 'Content-ID: <logo>', 'Content-Disposition: inline; filename=logo.png', 'Content-Transfer-Encoding: base64', '', 'iVBORw0KGgo=', '--G',
  'Content-Type: application/pdf', "Content-Disposition: attachment; filename*=utf-8''Rechnung%20Stra%C3%9Fe.pdf", 'Content-Transfer-Encoding: base64', '', pdf.toString('base64').replace(/.{76}/g, '$&\r\n'), '--G--', ''].join('\r\n');

test('Anhang kommt Byte für Byte aus dem Postfach, eingebettete Logos zählen nicht mit', async () => {
  const server = hoodiecrow({ secureConnection: false, storage: { INBOX: { messages: [{ raw: roh }] } } });
  await new Promise(r => server.listen(11447, r));
  try {
    const db = await DB.oeffnen();
    const k = await db.kontoMitPasswort(await db.kontoSpeichern({ name: 'Info', adresse: 'info@muster.example', bereich: 'geschaeftlich', farbe: '#8b5cf6', imap_host: 'localhost', imap_port: 11447, benutzer: 'testuser', passwort: 'x' }));
    await POST.abholen(db, k, 'testpass');
    const m = (await db.liste())[0], n = await db.nachricht(m.id);
    assert.equal(m.hat_anhang, true); assert.deepEqual(n.anhaenge.map(a => a.name), ['Rechnung Straße.pdf']);
    const orte = (await db.fundorte(m.id)).map(f => ({ ...f, konto: k, passwort: 'testpass' }));
    const d = await A.holen(POST.verbindung, orte, 0, n.anhaenge[0]);
    assert.equal(d.name, 'Rechnung Straße.pdf'); assert.ok(d.inhalt.equals(pdf));
    await assert.rejects(() => A.holen(POST.verbindung, orte, 1, {}), /nicht gefunden/);
    await db.schliessen();
  } finally { await new Promise(r => server.close(r)); }
});
test('Gefährliche Namen und Arten', () => {
  assert.equal(A.sichererName('..\\..\\Windows\\x.pdf'), '_.._Windows_x.pdf');
  assert.equal(A.sichererName('a/b.pdf'), 'a_b.pdf'); assert.equal(A.sichererName('Rechnung\u202efdp.exe'), 'Rechnungfdp.exe'); assert.equal(A.sichererName('nul.txt'), '_nul.txt'); assert.equal(A.sichererName(''), 'Anhang');
  for (const n of ['a.exe', 'a.pdf.js', 'a.lnk', 'a.docm', 'a.html', 'a.zip', 'a', 'a.pdf.scr']) assert.equal(A.darfOeffnen(n), false, n);
  for (const n of ['a.pdf', 'A.PDF', 'b.jpg', 'c.docx']) assert.equal(A.darfOeffnen(n), true, n);
});
