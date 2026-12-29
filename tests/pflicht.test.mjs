/* Was ein Mailprogramm können muss: Blindkopie, Entwürfe, Volltextsuche, Anhänge mitnehmen */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
process.env.POSTKONTOR_TEST_OHNE_TLS = '1';
const hoodiecrow = require('hoodiecrow-imap'), { SMTPServer } = require('smtp-server'), { simpleParser } = require('mailparser');
const DB = require('../src/main/datenbank.js'), POST = require('../src/main/abholen.js'), S = require('../src/main/senden.js'), A = require('../src/main/anhang.js');
const konto = { name: 'Info', adresse: 'info@muster.example', benutzer: 'testuser', bereich: 'geschaeftlich', farbe: '#8b5cf6', imap_host: 'localhost', imap_port: 11451, smtp_host: 'localhost', smtp_port: 11588, signatur: 'Viele Grüße' };

test('Blindkopie: kommt an, steht aber nie in der verschickten Mail, nur in der eigenen Kopie', async () => {
  const da = []; const smtp = new SMTPServer({ secure: false, disabledCommands: ['STARTTLS'], onAuth: (a, s, cb) => cb(null, { user: 1 }), onData(st, s, cb) { let d = ''; st.on('data', c => d += c); st.on('end', () => { da.push({ an: s.envelope.rcptTo.map(r => r.address), d }); cb(); }); } });
  await new Promise(r => smtp.listen(11588, '127.0.0.1', r));
  try {
    const r = await S.verschicken(konto, 'x', { an: 'a@x.example', bcc: 'Geheim <g@x.example>', betreff: 'Test', text: 'Hallo' });
    assert.deepEqual(da[0].an.sort(), ['a@x.example', 'g@x.example']); assert.doesNotMatch(da[0].d, /g@x\.example|geheim|^bcc/im);
    const k = await simpleParser(r.roh); assert.match(k.bcc.text, /g@x\.example/); assert.equal(k.messageId, r.messageId); assert.ok(da[0].d.includes(r.messageId), 'gleiche Kennung');
    const n = await S.verschicken(konto, 'x', { an: '', bcc: 'g@x.example', betreff: 'Nur blind', text: 'Hallo' }); assert.deepEqual(da[1].an, ['g@x.example']); assert.doesNotMatch(da[1].d, /g@x\.example/); assert.equal(n.an, 'g@x.example');
    await assert.rejects(() => S.verschicken(konto, 'x', { an: 'a@x.example', bcc: 'kaputt', betreff: 'T', text: 'T' }), /keine gültige/);
  } finally { await new Promise(r => smtp.close(r)); }
});

test('Entwurf: liegt auf dem Server, kommt vollständig zurück, und die Suche findet alles', async () => {
  const mail = (i, betreff, text) => `From: Frau Berg <b@hv.example>\r\nTo: info@muster.example\r\nSubject: ${betreff}\r\nMessage-ID: <${i}@x>\r\nDate: Mon, 28 Dec 2026 10:0${i}:00 +0100\r\n\r\n${text}`;
  const imap = hoodiecrow({ secureConnection: false, storage: { INBOX: { messages: [{ raw: mail(1, 'Licht', 'Im Treppenhaus Ahornweg flackert die Lampe') }, { raw: mail(2, 'Rabatt', '100% sicher') }] }, '': { separator: '/', folders: { Drafts: { 'special-use': '\\Drafts', messages: [] } } } } });
  await new Promise(r => imap.listen(11451, r));
  try {
    const db = await DB.oeffnen(); const k = await db.kontoMitPasswort(await db.kontoSpeichern({ ...konto, passwort: 'x' })); await POST.abholen(db, k, 'testpass');
    const datei = require('node:path').join(require('node:os').tmpdir(), 'pk-test-anhang.txt'); require('node:fs').writeFileSync(datei, 'Inhalt der Datei');
    const r = await S.entwurfAblegen(k, 'testpass', { an: 'halb', cc: '', bcc: 'g@x.example', betreff: '', text: 'Angefangen', html: '<b>Angefangen</b>', inReplyTo: '<1@x>', anhaenge: [{ name: 'Plan Süd.txt', pfad: datei, groesse: 16 }] });
    assert.equal(r.ordner, 'Drafts'); assert.doesNotMatch(r.roh.toString(), /Viele Gr/, 'Signatur erst beim Senden');
    await POST.abholen(db, k, 'testpass');
    const l = await db.liste({ sicht: 'entwuerfe' }); assert.equal(l.length, 1); const n = await db.nachricht(l[0].id);
    assert.match(n.bcc, /g@x\.example/); assert.equal(n.antwort_auf, '<1@x>'); assert.match(n.html, /<b>Angefangen<\/b>/); assert.equal(n.anhaenge[0].name, 'Plan Süd.txt');
    const alle = await A.holen(POST.verbindung, (await db.fundorte(n.id)).map(f => ({ ...f, konto: k, passwort: 'testpass' })), null); assert.equal(alle.length, 1); assert.equal(alle[0].inhalt.toString(), 'Inhalt der Datei');
    const such = async (suche, mehr = {}) => (await db.liste({ suche, ...mehr })).map(m => m.betreff);
    assert.deepEqual(await such('ahornweg lampe'), ['Licht'], 'im Text, mehrere Wörter'); assert.deepEqual(await such('ahornweg heizung'), []); assert.deepEqual(await such('100%'), ['Rabatt'], 'Prozentzeichen wörtlich'); assert.equal((await such('plan süd')).length, 1, 'Name des Anhangs');
    assert.equal((await db.liste({ filter: 'anhang', sicht: 'entwuerfe' })).length, 1); assert.equal((await db.liste({ filter: 'anhang' })).length, 0); assert.equal((await db.liste({ filter: 'ungelesen' })).length, 2);
    assert.equal((await db.sichten({ kontoId: k.id })).eingang, 2); assert.equal((await db.sichten({ kontoId: 999 })).eingang, 0);
    assert.equal((await db.neuImEingang(new Date(Date.now() + 1000))).length, 0);
    await db.merkerSetzen('schreibsicherung', '{"a":1}'); assert.equal(await db.merkerLesen('schreibsicherung'), '{"a":1}'); await db.merkerSetzen('schreibsicherung', null); assert.equal(await db.merkerLesen('schreibsicherung'), null);
    await db.schliessen();
  } finally { await new Promise(r => imap.close(r)); }
});
