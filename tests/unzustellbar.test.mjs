import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const U = require('../src/main/unzustellbar.js');
const DB = require('../src/main/datenbank.js');
const POST = require('../src/main/abholen.js');
const eigene = ['info@hms.example'];
const dsn = (action, status, diag, extra = '') => Buffer.from(['From: Mail Delivery System <MAILER-DAEMON@mx.example>', 'To: info@hms.example', 'Subject: Undelivered Mail Returned to Sender', 'Message-ID: <dsn1@mx.example>', 'Date: Tue, 22 Dec 2026 09:00:00 +0100', 'MIME-Version: 1.0', 'Content-Type: multipart/report; report-type=delivery-status;', ' boundary="G"', '', '--G', 'Content-Type: text/plain; charset=us-ascii', '', 'I\'m sorry to have to inform you that your message could not be delivered. ' + extra, '', '--G', 'Content-Type: message/delivery-status', '', 'Reporting-MTA: dns; mx.example', '', 'Final-Recipient: rfc822; weg@lwb.example', 'Original-Recipient: rfc822;weg@lwb.example', `Action: ${action}`, `Status: ${status}`, `Diagnostic-Code: smtp; ${diag}`, '', '--G', 'Content-Type: message/rfc822', '', 'From: info@hms.example', 'To: weg@lwb.example', 'Subject: Wasser im Keller', 'Message-ID: <Orig-1@hms.example>', '', 'Hallo', '--G--', ''].join('\r\n'));

test('Zustellbericht: Empfänger, Grund und ursprüngliche Mail; Verzögerung zählt nicht', async () => {
  const m = await POST.zerlegen(dsn('failed', '5.1.1', '550 5.1.1 User unknown'), {}, eigene);
  assert.deepEqual(m.unzustellbar, { empfaenger: ['weg@lwb.example'], grund: 'Diese Adresse gibt es nicht.', originalId: '<orig-1@hms.example>', art: 'server' });
  assert.equal((await POST.zerlegen(dsn('delayed', '4.4.1', 'timeout'), {}, eigene)).unzustellbar, null);
  assert.match((await POST.zerlegen(dsn('failed', '5.2.2', 'mailbox full'), {}, eigene)).unzustellbar.grund, /voll/);
  assert.deepEqual((await POST.zerlegen(dsn('failed', '5.1.1', 'x', '<innen@x.example> (expanded from <info@kunde.example>): unknown'), {}, eigene)).unzustellbar.empfaenger, ['info@kunde.example']);
});

test('Meldungen ohne Bericht und automatische Antworten; normale Post bleibt unberührt', () => {
  const e = (vonAdresse, betreff, text) => U.erkennen({ vonAdresse, betreff, text }, { eigene });
  assert.deepEqual(e('mailer-daemon@kundenserver.de', 'Mail delivery failed: returning message to sender', 'Your email could not be delivered\nThe following recipient address(es) could not be reached:\n* rechnungen@verwaltung.example\n').empfaenger, ['rechnungen@verwaltung.example']);
  assert.deepEqual(e('mailer-daemon@googlemail.com', 'Delivery Status Notification (Failure)', '** Die Adresse wurde nicht gefunden **\nIhre Nachricht wurde nicht an t@fh.example zugestellt, weil die Adresse nicht gefunden wurde').grund, 'Diese Adresse gibt es nicht.');
  assert.equal(e('mailer-daemon@googlemail.com', 'Delivery Status Notification (Delay)', 'Es gibt ein vorübergehendes Problem. Gmail versucht es weiter.'), null);
  assert.match(e('damm@lwb.example', 'Automatische Antwort: Keller', 'Guten Tag, diese E-Mail-Adresse wird nicht mehr verwendet. Bitte schreiben Sie an x@lwb.example').grund, /nicht mehr benutzt/) ;
  assert.match(e('damm@lwb.example', 'Automatische Antwort: Keller', 'Frau Damm ist nicht mehr bei der LWB tätig.').grund, /nicht mehr tätig/);
  assert.equal(e('a@b.example', 'Automatische Antwort: Urlaub', 'Ich bin bis zum 5. Januar nicht erreichbar.'), null);
  assert.equal(e('a@b.example', 'AW: Keller', 'Hallo, bitte alle Mails an mich.\n\nVon: x\nDiese E-Mail-Adresse wird nicht mehr verwendet.'), null);
  assert.equal(e('mailer-daemon@kundenserver.de', 'Mail delivery failed: returning message to sender', 'Error message for [info@hms.example]\n550-5.7.1 blocked, message could not be delivered'), null, 'Weiterleitung an sich selbst');
  assert.equal(e('kunde@b.example', 'Zustellung heute', 'Paket nicht zugestellt'), null);
});

test('Sammelstelle: alle Konten, passende Mail aus Gesendet, gefälschte im Spam fallen weg, Erledigt bleibt erledigt', async () => {
  const db = await DB.oeffnen();
  const k = await db.kontoSpeichern({ name: 'Info', adresse: 'info@hms.example', bereich: 'geschaeftlich', farbe: '#8b5cf6', imap_host: 'x', imap_port: 1, benutzer: 'x' });
  await db.ordnerSpeichern(k, [{ pfad: 'INBOX', name: 'E', art: 'eingang' }, { pfad: 'Gesendet', name: 'G', art: 'gesendet' }, { pfad: 'Spam', name: 'S', art: 'spam' }]);
  const jetzt = Date.now(), s = (id, an, vor) => db.nachrichtSpeichern(k, 'Gesendet', 1, id, { messageId: `<s${id}@hms.example>`, vonAdresse: 'info@hms.example', an, betreff: 'Mail ' + id, datum: new Date(jetzt - vor), gelesen: true });
  await s(1, 'weg@kunde.example', 9e6); await s(2, 'andere@kunde.example', 8e6);
  /* Altbestand ohne Erkennung beim Abholen */
  const alt = (ordner, uid, an) => db.nachrichtSpeichern(k, ordner, 1, uid, { messageId: `<d${ordner}${uid}>`, vonAdresse: 'mailer-daemon@kundenserver.de', betreff: 'Mail delivery failed', text: `could not be delivered\n* ${an}`, datum: new Date(jetzt - 7e6) });
  await alt('INBOX', 1, 'weg@kunde.example'); await alt('INBOX', 2, 'weg@kunde.example'); await alt('Spam', 1, 'nie@geschrieben.example');
  assert.equal(await db.unzustellbarNachtragen(), 3); assert.equal(await db.unzustellbarNachtragen(), 0);
  let L = await db.unzustellbarListe();
  assert.deepEqual(L.map(x => [x.empfaenger, x.anzahl, x.betreff, x.konto]), [['weg@kunde.example', 2, 'Mail 1', 'Info']]);
  await db.unzustellbarErledigt(L[0].empfaenger, L[0].schluessel); assert.equal((await db.unzustellbarListe()).length, 0); assert.equal((await db.unzustellbarListe(true)).length, 1);
  /* neu abgeholt */
  const m = await POST.zerlegen(dsn('failed', '5.1.1', 'User unknown'), {}, eigene); await db.nachrichtSpeichern(k, 'INBOX', 1, 9, m);
  await db.unzustellbarMerken('<s2@hms.example>', ['Andere@kunde.example'], 'Der Mailserver hat diese Adresse sofort abgelehnt.');
  L = await db.unzustellbarListe(); assert.deepEqual(L.map(x => x.empfaenger).sort(), ['andere@kunde.example', 'weg@lwb.example']); assert.equal(L.find(x => /andere/.test(x.empfaenger)).betreff, 'Mail 2');
  await db.schliessen();
});
