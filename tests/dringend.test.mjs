import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const require = createRequire(import.meta.url);
const S = require('../src/main/senden.js');
const A = require('../src/main/abholen.js');
const DB = require('../src/main/datenbank.js');
const MailComposer = require('nodemailer/lib/mail-composer');
const { simpleParser } = require('mailparser');
const konto = { name: 'Info', adresse: 'info@musterbetrieb.de', absendername: 'Max Muster' };

test('Dringend und Lesebestätigung landen als richtige Kopfzeilen in der Mail', async () => {
  const roh = (await new MailComposer(S.nachricht(konto, { an: 'kunde@example.com', betreff: 'Wasserschaden', text: 'Bitte heute noch.', dringend: true, lesebestaetigung: true })).compile().build()).toString();
  assert.match(roh, /^X-Priority: 1/m);
  assert.match(roh, /^Importance: High/mi);
  assert.match(roh, /^Disposition-Notification-To: info@musterbetrieb\.de/m);
  const normal = (await new MailComposer(S.nachricht(konto, { an: 'kunde@example.com', betreff: 'x', text: 'y' })).compile().build()).toString();
  assert.doesNotMatch(normal, /X-Priority|Disposition-Notification-To/);
});

test('Eingehende dringende Mails und Bitten um Lesebestätigung werden erkannt und gespeichert', async () => {
  const roh = (await new MailComposer(S.nachricht({ ...konto, adresse: 'verwaltung@example.com' }, { an: 'info@musterbetrieb.de', betreff: 'Rohrbruch', text: 'Sofort kommen', dringend: true, lesebestaetigung: true })).compile().build());
  const m = await A.zerlegen(roh, { size: roh.length });
  assert.equal(m.dringend, true);
  assert.equal(m.lesebestaetigungAn, 'verwaltung@example.com');
  const m2 = await A.zerlegen(Buffer.from('From: a@b.de\r\nSubject: x\r\nX-Priority: 3 (Normal)\r\n\r\nHallo'), {});
  assert.equal(m2.dringend, false); assert.equal(m2.lesebestaetigungAn, null);
  const ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'pk-dr-'));
  const db = await DB.oeffnen({ ordner });
  const k = await db.kontoSpeichern({ name: 'Info', adresse: 'info@musterbetrieb.de', farbe: '#8b5cf6', bereich: 'geschaeftlich', imap_host: 'imap.ionos.de', imap_port: 993, benutzer: 'info@musterbetrieb.de', passwort: null });
  await db.nachrichtSpeichern(k, 'INBOX', 1, 1, m);
  await db.nachrichtSpeichern(k, 'INBOX', 1, 2, { ...m, messageId: '<schon-gelesen@x>', gelesen: true, datum: new Date(new Date(m.datum || Date.now()).getTime() + 600000) });
  const [l2, l1] = await db.liste();
  assert.equal(l1.dringend, true);
  const n1 = await db.nachricht(l1.id), n2 = await db.nachricht(l2.id);
  assert.equal(n1.lesebestaetigung_an, 'verwaltung@example.com');
  assert.equal(n2.lesebestaetigung_an, null, 'am Handy schon gelesen: nicht mehr nachfragen');
  await db.lesebestaetigungErledigt(n1.id, 'abgelehnt');
  assert.equal((await db.nachricht(n1.id)).lesebestaetigung, 'abgelehnt');
  await db.schliessen();
});

test('Die Lesebestätigung ist eine echte Bestätigungsmail (multipart/report) an den Absender', async () => {
  const { roh, an } = S.lesebestaetigungRoh(konto, { lesebestaetigung_an: 'Verwaltung <verwaltung@example.com>', betreff: 'Rohrbruch Küche', message_id: '<abc@x>' }, new Date('2026-12-21T20:00:00Z'));
  assert.equal(an, 'verwaltung@example.com');
  assert.match(roh, /multipart\/report; report-type=disposition-notification/);
  assert.match(roh, /Disposition: manual-action\/MDN-sent-manually; displayed/);
  assert.match(roh, /Original-Message-ID: <abc@x>/);
  const p = await simpleParser(roh);
  assert.equal(p.subject, 'Gelesen: Rohrbruch Küche');
  assert.match(p.text, /wurde am .* angezeigt/);
  assert.throws(() => S.lesebestaetigungRoh(konto, { lesebestaetigung_an: 'keine adresse' }), /ungültig/);
  assert.throws(() => S.lesebestaetigungRoh(konto, { lesebestaetigung_an: 'a@b.de\r\nBcc: x@y.de' }), /ungültig/);
});
