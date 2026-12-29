/* Unterhaltungen: was gehört zusammen, was nicht */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const DB = createRequire(import.meta.url)('../src/main/datenbank.js');
test('Unterhaltung: Verweis zählt, Betreff nur mit Antwort und gleichem Gegenüber, Privates bleibt getrennt', async () => {
  const db = await DB.oeffnen(); const konto = (name, bereich) => db.kontoSpeichern({ name, adresse: name.toLowerCase() + '@muster.example', bereich, farbe: '#fff', imap_host: 'x', imap_port: 1, benutzer: 'x', passwort: 'x' });
  const g = await konto('Info', 'geschaeftlich'), p = await konto('Privat', 'privat'); let u = 0; const ids = {};
  const mail = async (k, name, o) => { await db.nachrichtSpeichern(k, 'INBOX', 1, ++u, { messageId: `<${name}@x>`, vonName: name, vonAdresse: 'berg@hv.example', an: 'info@muster.example', betreff: 'x', text: 'Text ' + name, datum: new Date(Date.UTC(2026, 11, 1, u)), gelesen: true, anhaenge: [], ...o }); ids[name] = (await db.liste({ suche: 'Text ' + name })).find(m => m.von_name === name).id; };
  await mail(g, 'eins', { betreff: 'Licht flackert' }); await mail(g, 'zwei', { betreff: 'Ganz neuer Betreff', vonAdresse: 'info@muster.example', an: 'berg@hv.example', antwortAuf: '<eins@x>' }); await mail(g, 'drei', { betreff: 'Danke', antwortAuf: '<zwei@x>' });
  await mail(g, 'fremd', { betreff: 'AW: Licht flackert', vonAdresse: 'fremd@x.example' }); await mail(p, 'privat', { betreff: 'AW: Licht', antwortAuf: '<drei@x>' });
  await mail(g, 'rechnung1', { betreff: 'Ihre Monatsrechnung' }); await mail(g, 'rechnung2', { betreff: 'Ihre Monatsrechnung' });
  await mail(g, 'alt1', { betreff: 'Termin 100% am_Montag' }); await mail(g, 'alt2', { betreff: 'Re: AW: Termin 100% am_Montag', vonAdresse: 'info@muster.example', an: 'Berg <berg@hv.example>' });
  const namen = async (n) => (await db.unterhaltung(ids[n])).map(x => x.von_name);
  for (const n of ['eins', 'zwei', 'drei']) assert.deepEqual(await namen(n), ['eins', 'zwei', 'drei']);
  assert.equal((await db.unterhaltung(ids.eins))[1].eigene, true);
  assert.deepEqual(await namen('fremd'), []); assert.deepEqual(await namen('rechnung1'), [], 'gleicher Betreff allein ist kein Gespräch');
  assert.deepEqual(await namen('alt1'), ['alt1', 'alt2']); assert.deepEqual(await db.unterhaltung(999), []);
});
