import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const DB = require('../src/main/datenbank.js');
const { zerlegen } = require('../src/main/abholen.js');

const konto = (name, bereich, adresse) => ({ name, adresse, farbe: '#8b5cf6', bereich, imap_host: 'imap.example', imap_port: 993, smtp_host: null, smtp_port: 465, benutzer: adresse, passwort: 'verschluesselt' });

test('gleiche Mail über zwei Postfächer wird nur einmal gespeichert', async () => {
  const db = await DB.oeffnen();
  const a = await db.kontoSpeichern(konto('Info', 'geschaeftlich', 'info@muster.example'));
  const b = await db.kontoSpeichern(konto('Privat', 'privat', 'privat@muster.example'));
  const mail = { messageId: '<abc@muster.example>', vonName: 'Frau Berger', vonAdresse: 'berger@hv.example', betreff: 'Licht im Treppenhaus', datum: new Date('2026-12-21T10:00:00Z'), text: 'Hallo' };
  assert.equal(await db.nachrichtSpeichern(a, 'INBOX', 1, 10, mail), 'neu');
  assert.equal(await db.nachrichtSpeichern(a, 'INBOX', 1, 10, mail), 'bekannt');
  assert.equal(await db.nachrichtSpeichern(b, 'INBOX', 7, 99, { ...mail, messageId: '<ABC@muster.example>' }), 'doppelt');
  const z = await db.zahlen();
  assert.deepEqual([z.mails, z.doppelt, z.ungelesen], [1, 1, 1]);
  const alle = await db.liste({});
  assert.equal(alle.length, 1);
  assert.equal(alle[0].wege, 2);
  assert.equal(alle[0].konto, 'Info');
  const n = await db.nachricht(alle[0].id);
  assert.equal(n.wege.length, 2);
  await db.schliessen();
});

test('Bereiche, Konto-Filter, Suche, gelesen und höchste UID', async () => {
  const db = await DB.oeffnen();
  const a = await db.kontoSpeichern(konto('Info', 'geschaeftlich', 'info@muster.example'));
  const p = await db.kontoSpeichern(konto('Privat', 'privat', 'privat@muster.example'));
  await db.nachrichtSpeichern(a, 'INBOX', 5, 3, { messageId: '<1@x>', vonName: 'Lindner', betreff: 'Winterdienst', datum: new Date() });
  await db.nachrichtSpeichern(a, 'INBOX', 5, 8, { messageId: '<2@x>', vonName: 'Musterbau', betreff: 'Zahlungsavis', datum: new Date(), gelesen: true });
  await db.nachrichtSpeichern(p, 'INBOX', 9, 1, { messageId: '<3@x>', vonName: 'Sohn', betreff: 'Sonntag Essen', datum: new Date() });
  assert.equal((await db.liste({ bereich: 'geschaeftlich' })).length, 2);
  assert.equal((await db.liste({ bereich: 'privat' })).length, 1);
  assert.equal((await db.liste({ kontoId: p })).length, 1);
  assert.equal((await db.liste({ suche: 'winter' })).length, 1);
  assert.equal(Math.max(...await db.bekannteUids(a, 'INBOX', 5)), 8);
  assert.deepEqual(await db.bekannteUids(a, 'INBOX', 6), []);
  const k = await db.konten();
  assert.equal(k.find(x => x.id === a).ungelesen, 1);
  assert.equal(k[0].hat_passwort, true);
  assert.equal('passwort' in k[0], false, 'Konto-Liste gibt kein Passwort heraus');
  const id = (await db.liste({ suche: 'Sonntag' }))[0].id;
  await db.gelesen(id); assert.equal((await db.nachricht(id)).gelesen, true);
  await db.kontoLoeschen(p);
  assert.equal((await db.zahlen()).mails, 2, 'Mails des gelöschten Kontos sind weg');
  await db.schliessen();
});

test('Mail ohne Message-ID bekommt eine feste Ersatz-Kennung', () => {
  const m = { vonAdresse: 'a@b.example', datum: new Date('2026-01-01T00:00:00Z'), betreff: 'X', groesse: 10 };
  assert.equal(DB.kennung(m), DB.kennung({ ...m }));
  assert.match(DB.kennung(m), /^ohne-id:/);
});

test('Mail wird sauber zerlegt', async () => {
  const roh = Buffer.from(['From: "Frau Berger" <berger@hv.example>', 'To: info@muster.example', 'Subject: =?UTF-8?Q?Licht_im_Treppenhaus_=C3=A4?=',
    'Message-ID: <z1@hv.example>', 'Date: Mon, 21 Dec 2026 10:00:00 +0100', 'Content-Type: text/plain; charset=utf-8', '', 'Hallo, bitte ansehen.'].join('\r\n'));
  const m = await zerlegen(roh, { flags: new Set(['\\Seen']), size: 200 });
  assert.equal(m.vonName, 'Frau Berger'); assert.equal(m.vonAdresse, 'berger@hv.example');
  assert.equal(m.betreff, 'Licht im Treppenhaus ä'); assert.equal(m.messageId, '<z1@hv.example>');
  assert.equal(m.gelesen, true); assert.match(m.text, /bitte ansehen/);
});

test('Gelesen, aber noch zu erledigen: bleibt gemerkt und hängt nicht am Gelesen-Zustand', async () => {
  const db = await DB.oeffnen();
  const k = await db.kontoSpeichern({ name: 'Info', adresse: 'info@hms.example', bereich: 'geschaeftlich', farbe: '#8b5cf6', imap_host: 'x', imap_port: 1, benutzer: 'x' });
  await db.nachrichtSpeichern(k, 'INBOX', 1, 1, { messageId: 'a', vonAdresse: 'a@b.example', betreff: 'Zähler', datum: new Date() });
  const m = (await db.liste())[0]; assert.equal(m.offen, false);
  await db.offenSetzen(m.id, true); await db.gelesen(m.id); assert.deepEqual((await db.liste()).map(x => [x.gelesen, x.offen]), [[true, true]]);
  await db.offenSetzen(m.id, false); assert.equal((await db.liste())[0].offen, false);
  await db.schliessen();
});

test('Bearbeitet: bleibt gemerkt, hebt „noch zu erledigen“ auf und umgekehrt', async () => {
  const db = await DB.oeffnen();
  const k = await db.kontoSpeichern({ name: 'Info', adresse: 'info@hms.example', bereich: 'geschaeftlich', farbe: '#8b5cf6', imap_host: 'x', imap_port: 1, benutzer: 'x' });
  await db.nachrichtSpeichern(k, 'INBOX', 1, 1, { messageId: 'a', vonAdresse: 'a@b.example', betreff: 'Zähler', datum: new Date() });
  const m = (await db.liste())[0]; assert.equal(m.bearbeitet, null);
  await db.offenSetzen(m.id, true); await db.bearbeitetSetzen(m.id, true);
  let z = (await db.liste())[0]; assert.ok(z.bearbeitet); assert.equal(z.offen, false);
  await db.nachrichtSpeichern(k, 'INBOX', 1, 1, { messageId: 'a', vonAdresse: 'a@b.example', betreff: 'Zähler', datum: new Date() });
  assert.ok((await db.liste())[0].bearbeitet, 'ein erneutes Abholen nimmt den Haken nicht weg');
  await db.offenSetzen(m.id, true); z = (await db.liste())[0]; assert.equal(z.bearbeitet, null); assert.equal(z.offen, true);
  await db.schliessen();
});
