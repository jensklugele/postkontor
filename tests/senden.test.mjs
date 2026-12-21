import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
process.env.POSTKONTOR_TEST_OHNE_TLS = '1';
const { SMTPServer } = require('smtp-server');
const hoodiecrow = require('hoodiecrow-imap');
const S = require('../src/main/senden.js');

test('Eingaben werden geprüft, bevor irgendetwas gesendet wird', () => {
  const k = { name: 'Info', adresse: 'info@muster.example' };
  assert.throws(() => S.nachricht(k, { an: '', betreff: 'x', text: 'y' }), /Empfänger/);
  assert.throws(() => S.nachricht(k, { an: 'kaputt', betreff: 'x', text: 'y' }), /keine gültige/);
  assert.throws(() => S.nachricht(k, { an: 'a@b.example', betreff: '', text: 'y' }), /Betreff/);
  assert.throws(() => S.nachricht(k, { an: 'a@b.example', betreff: 'x', text: '  ' }), /leer/);
  const m = S.nachricht({ ...k, signatur: 'Jens Muster\nMusterbetrieb', absendername: 'Musterbetrieb' }, { an: 'Frau Berger <b@hv.example>; c@d.example', betreff: 'Re: Licht', text: 'Hallo', inReplyTo: '<1@x>' });
  assert.equal(m.to, 'Frau Berger <b@hv.example>, c@d.example');
  assert.match(m.text, /Hallo\n\n-- \nJens Muster/);
  assert.equal(m.inReplyTo, '<1@x>');
  assert.equal(m.from.name, 'Musterbetrieb');
  const z = S.mitSignatur('Hallo Frau Berger,\n\nich komme.\n\nAm 21.12.2026, 10:00 schrieb Frau Berger:\n> Licht flackert', 'Max Muster');
  assert.equal(z, 'Hallo Frau Berger,\n\nich komme.\n\n-- \nMax Muster\n\n\nAm 21.12.2026, 10:00 schrieb Frau Berger:\n> Licht flackert'.replace('\n\n\nAm', '\n\nAm'));
});

test('Senden per SMTP mit Anmeldung, Kopie landet im Ordner Gesendet', async () => {
  const angekommen = [];
  const smtp = new SMTPServer({ secure: false, disabledCommands: ['STARTTLS'], authOptional: false,
    onAuth(a, _s, cb) { a.username === 'testuser' && a.password === 'testpass' ? cb(null, { user: 1 }) : cb(new Error('535 falsch')); },
    onData(stream, s, cb) { let d = ''; stream.on('data', c => d += c); stream.on('end', () => { angekommen.push({ an: s.envelope.rcptTo.map(r => r.address), d }); cb(); }); } });
  await new Promise(r => smtp.listen(11587, '127.0.0.1', r));
  const imap = hoodiecrow({ secureConnection: false, storage: { INBOX: { messages: [] }, '': { separator: '/', folders: { Gesendet: { 'special-use': '\\Sent', messages: [] } } } } });
  await new Promise(r => imap.listen(11432, r));
  const konto = { name: 'Info', adresse: 'info@muster.example', benutzer: 'testuser', smtp_host: 'localhost', smtp_port: 11587, imap_host: 'localhost', imap_port: 11432, signatur: 'Viele Grüße aus dem Musterbetrieb' };
  try {
    await assert.rejects(S.senden(konto, 'falsch', { an: 'b@hv.example', betreff: 'Test', text: 'Hallo' }), /Anmeldung zum Senden abgelehnt/);
    const r = await S.senden(konto, 'testpass', { an: 'Frau Berger <b@hv.example>', cc: 'c@d.example', betreff: 'Re: Licht im Treppenhaus', text: 'Hallo Frau Berger,\n\nich komme morgen.', inReplyTo: '<z1@hv.example>' });
    assert.equal(r.ok, true);
    assert.equal(angekommen.length, 1);
    assert.deepEqual(angekommen[0].an.sort(), ['b@hv.example', 'c@d.example']);
    assert.match(angekommen[0].d, /Subject: Re: Licht im Treppenhaus/);
    assert.match(angekommen[0].d, /In-Reply-To: <z1@hv.example>/);
    assert.match(angekommen[0].d, /Musterbetrieb/);
    assert.ok(r.abgelegt, 'Kopie in Gesendet abgelegt');
  } finally { await new Promise(r => smtp.close(r)); await new Promise(r => imap.close(r)); }
});
