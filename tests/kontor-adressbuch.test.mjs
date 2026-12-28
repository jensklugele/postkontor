import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
process.env.POSTKONTOR_TEST_OHNE_TLS = '1';
const DB = require('../src/main/datenbank.js'), B = require('../src/main/kontor-bruecke.js');
const kunden = [
  { kdnr: '1', name: 'WEG Weg 1', verwaltung: 'HV Nord', email: 'Berger@hv.example', telefon: '', objekte: ['Weg 1'], akten: [] },
  { kdnr: '2', name: 'WEG Weg 2', verwaltung: 'HV Nord', email: 'berger@hv.example', telefon: '0341 1', objekte: ['Weg 2'], akten: [{ ansprechpartner: '', telefon: null, email: null }] },
  { kdnr: '3', name: 'WEG Weg 3', verwaltung: 'Süd Service', email: 'rechnung@sued.example', telefon: '0341 2', objekte: ['Weg 3'], akten: [{ ansprechpartner: 'Max Süd', telefon: '', email: 'post@sued.example' }] },
  { kdnr: '4', name: 'Otto Direkt', verwaltung: '– (direkt)', email: 'a@otto.example, b@otto.example', objekte: [], akten: null },
  { kdnr: '5', name: 'Ohne Mail', email: '', objekte: ['Weg 5'] },
  { kdnr: '6', name: 'WEG Weg 6', verwaltung: 'West', email: 'ost@west.example', objekte: ['Weg 6'], akten: [{ ansprechpartner: 'Frau Ost' }] }];
const finde = (L, a) => L.find(k => k.adresse === a);

test('Aus Kunden werden Kontakte: je Adresse einer, alle Häuser dabei, Rechnung und Schriftverkehr getrennt', () => {
  const L = B.kontakteAusKunden(kunden);
  assert.equal(L.length, 6);
  assert.deepEqual(finde(L, 'berger@hv.example'), { adresse: 'berger@hv.example', name: 'HV Nord', firma: 'HV Nord', telefon: '0341 1', notiz: 'Häuser: Weg 1, Weg 2' });
  assert.equal(finde(L, 'post@sued.example').name, 'Max Süd'); assert.equal(finde(L, 'rechnung@sued.example').name, 'Süd Service');
  assert.equal(finde(L, 'a@otto.example').firma, 'Otto Direkt'); assert.equal(finde(L, 'ost@west.example').name, 'Frau Ost');
});

test('Abgleich: Kontor führt, Eigenes bleibt, Entferntes verschwindet, zweiter Lauf ändert nichts', async () => {
  const db = await DB.oeffnen();
  await db.kontaktSpeichern({ adresse: 'berger@hv.example', name: 'Frau Berger (meine)', telefon: '999', notiz: 'mag Kaffee' });
  await db.kontaktSpeichern({ adresse: 'freund@privat.example', name: 'Freund' });
  const L = B.kontakteAusKunden(kunden);
  assert.deepEqual(await db.kontakteAusKontor(L), { neu: 5, geaendert: 1, weg: 0, gesamt: 6 });
  assert.deepEqual(await db.kontakteAusKontor(L), { neu: 0, geaendert: 0, weg: 0, gesamt: 6 });
  const b = await db.kontakt('berger@hv.example');
  assert.deepEqual([b.name, b.telefon, b.firma, b.notiz, b.quelle], ['Frau Berger (meine)', '0341 1', 'HV Nord', 'mag Kaffee', 'hand']);
  const neu = kunden.filter(k => k.kdnr !== '4').map(k => k.kdnr === '3' ? { ...k, telefon: '0341 77' } : k);
  assert.deepEqual(await db.kontakteAusKontor(B.kontakteAusKunden(neu)), { neu: 0, geaendert: 2, weg: 2, gesamt: 4 });
  assert.equal((await db.kontakt('rechnung@sued.example')).telefon, '0341 77');
  assert.ok(await db.kontakt('freund@privat.example')); assert.equal(await db.kontakt('a@otto.example'), null);
  assert.deepEqual(await db.kontakteAusKontor([]), { neu: 0, geaendert: 0, weg: 0, gesamt: 0 }, 'leere Liste löscht nie etwas');
  assert.equal((await db.kontakte()).length, 5);
  await db.schliessen();
});

test('Server: neuer liefert Kontakte, alter oder kaputter führt zum Fehler statt zum Löschen', async () => {
  let antwort = { ok: true, alle: true, kunden }, code = 200, gesehen = null;
  const s = http.createServer((q, r) => { let t = ''; q.on('data', d => t += d); q.on('end', () => { gesehen = [q.url, q.headers['x-kontor-token'], t]; r.writeHead(code, { 'content-type': 'application/json' }); r.end(JSON.stringify(antwort)); }); });
  await new Promise(r => s.listen(0, '127.0.0.1', r)); const e = { adresse: `http://127.0.0.1:${s.address().port}`, schluessel: 'x' };
  assert.equal((await B.adressbuch(e)).length, 6); assert.deepEqual(gesehen, ['/kontor/kunden', 'x', '{"alle":true}']);
  antwort = { ok: true, kunden: [] }; await assert.rejects(B.adressbuch(e), /noch kein Adressbuch/);
  antwort = { ok: true, alle: true, kunden: [] }; await assert.rejects(B.adressbuch(e), /noch kein Adressbuch/);
  code = 403; await assert.rejects(B.adressbuch(e), /abgelehnt/); code = 503; await assert.rejects(B.adressbuch(e), /nicht erreichbar/);
  assert.equal(await B.adressbuch(null), null); s.close();
});
