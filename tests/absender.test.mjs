import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const DB = require('../src/main/datenbank.js');

test('Gemerkte Spam-Absender: neue Mails von ihnen werden zum Aussortieren gefunden, Vergessen hebt das auf', async () => {
  const db = await DB.oeffnen();
  const k = await db.kontoSpeichern({ name: 'Info', adresse: 'info@muster.example', bereich: 'geschaeftlich', farbe: '#8b5cf6', imap_host: 'imap.ionos.de', imap_port: 993, benutzer: 'x', passwort: null });
  const m = (id, von) => ({ messageId: `<${id}@x>`, vonAdresse: von, betreff: 'Angebot', datum: new Date(), text: 'x' });
  await db.nachrichtSpeichern(k, 'INBOX', 1, 1, m(1, 'Werbung@Shop.example'));
  await db.nachrichtSpeichern(k, 'INBOX', 1, 2, m(2, 'kunde@hv.example'));
  assert.deepEqual(await db.spamImPosteingang(), []);
  assert.equal(await db.absenderMerken('werbung@shop.example', 'spam'), true);
  assert.equal(await db.absenderMerken('kein-absender', 'spam'), false);
  const ids = await db.spamImPosteingang();
  assert.equal(ids.length, 1, 'Groß-/Kleinschreibung der Adresse spielt keine Rolle');
  assert.equal((await db.nachricht(ids[0])).von_adresse, 'Werbung@Shop.example');
  assert.deepEqual((await db.absenderListe()).map(a => a.adresse), ['werbung@shop.example']);
  await db.absenderVergessen('werbung@shop.example');
  assert.deepEqual(await db.spamImPosteingang(), []);
  await db.schliessen();
});
