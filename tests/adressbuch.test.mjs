import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const DB = require('../src/main/datenbank.js');
const TB = require('../src/main/thunderbird.js');

test('Adressbuch: speichern, suchen, ändern, löschen; ungültige Adresse wird abgelehnt', async () => {
  const db = await DB.oeffnen();
  await db.kontaktSpeichern({ name: 'Frau Berger', adresse: 'Berger@HV-Nord.example', firma: 'Hausverwaltung Nord' });
  await db.kontaktSpeichern({ name: 'Max Muster', adresse: 'max@muster.example' });
  await assert.rejects(db.kontaktSpeichern({ name: 'X', adresse: 'keine-adresse' }), /nicht gültig/);
  assert.deepEqual((await db.kontakte()).map(k => k.adresse), ['berger@hv-nord.example', 'max@muster.example']);
  assert.deepEqual((await db.kontakte('nord')).map(k => k.name), ['Frau Berger'], 'Suche auch über die Firma');
  await db.kontaktSpeichern({ name: 'Frau B. Berger', adresse: 'berger@hv-nord.example', firma: 'HV Nord' });
  assert.equal((await db.kontakte('berger'))[0].name, 'Frau B. Berger');
  await db.kontaktLoeschen('MAX@muster.example');
  assert.equal((await db.kontakte()).length, 1);
  await db.schliessen();
});

test('Vorschläge beim Tippen: Adressbuch zuerst, dann Absender aus der Post; Spam und no-reply nie', async () => {
  const db = await DB.oeffnen();
  const k = await db.kontoSpeichern({ name: 'Info', adresse: 'info@muster.example', bereich: 'geschaeftlich', farbe: '#8b5cf6', imap_host: 'imap.ionos.de', imap_port: 993, benutzer: 'x', passwort: null });
  const m = (id, name, von) => ({ messageId: `<${id}@x>`, vonName: name, vonAdresse: von, betreff: 'x', datum: new Date(), text: 'x' });
  await db.nachrichtSpeichern(k, 'INBOX', 1, 1, m(1, 'Bernd Bauer', 'bernd@bau.example'));
  await db.nachrichtSpeichern(k, 'INBOX', 1, 2, m(2, 'Berlin Shop', 'werbung@berlinshop.example'));
  await db.nachrichtSpeichern(k, 'INBOX', 1, 3, m(3, 'Bestellung', 'noreply@ber-versand.example'));
  await db.absenderMerken('werbung@berlinshop.example', 'spam');
  await db.kontaktSpeichern({ name: 'Frau Berger', adresse: 'berger@hv-nord.example' });
  const v = await db.vorschlaege('ber');
  assert.deepEqual(v.map(x => [x.adresse, x.art]), [['berger@hv-nord.example', 'adressbuch'], ['bernd@bau.example', 'post']]);
  assert.deepEqual((await db.vorschlaege('bauer')).map(x => x.name), ['Bernd Bauer'], 'Suche auch nach Namen');
  const b = await db.vorschlaege('be');
  assert.deepEqual(b.map(x => x.adresse), ['berger@hv-nord.example', 'bernd@bau.example']);
  assert.deepEqual(await db.vorschlaege(''), []);
  await db.schliessen();
});

test('Thunderbird-Übernahme: liest altes Format und vCard, übernimmt nur Neues, überschreibt nichts', async () => {
  const initSqlJs = require('sql.js');
  const SQL = await initSqlJs();
  const sq = new SQL.Database();
  sq.run('create table properties (card text, name text, value text)');
  const ein = (c, n, v) => sq.run('insert into properties values (?,?,?)', [c, n, v]);
  ein('a', 'DisplayName', 'Frau Berger'); ein('a', 'PrimaryEmail', 'Berger@HV-Nord.example'); ein('a', 'Company', 'Hausverwaltung Nord');
  ein('b', '_vCard', 'BEGIN:VCARD\r\nVERSION:4.0\r\nFN:Max Muster\r\nN:Muster;Max;;;\r\nEMAIL;PREF=1:max@muster.example\r\nEMAIL:max.privat@muster.example\r\nORG:Muster\\, GmbH\r\nTEL;TYPE=work:0341 1\r\n 23456\r\nEND:VCARD\r\n');
  ein('c', 'DisplayName', 'Ohne Adresse');
  const ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'pk-tb-')); const profil = path.join(ordner, 'xyz.default-release'); fs.mkdirSync(profil);
  fs.writeFileSync(path.join(profil, 'abook.sqlite'), Buffer.from(sq.export())); sq.close();
  fs.writeFileSync(path.join(profil, 'history.sqlite'), 'egal');
  const dateien = TB.adressbuecher([profil]);
  assert.equal(dateien.length, 1, 'nur abook*.sqlite');
  const liste = await TB.lesen(dateien);
  assert.deepEqual(liste.map(k => k.adresse).sort(), ['berger@hv-nord.example', 'max.privat@muster.example', 'max@muster.example']);
  const max = liste.find(k => k.adresse === 'max@muster.example');
  assert.equal(max.name, 'Max Muster'); assert.equal(max.firma, 'Muster, GmbH'); assert.equal(max.telefon, '0341 123456');
  const db = await DB.oeffnen();
  await db.kontaktSpeichern({ name: 'B. Berger (selbst gepflegt)', adresse: 'berger@hv-nord.example' });
  assert.equal(await db.kontakteUebernehmen(liste), 2);
  assert.equal((await db.kontakte('berger'))[0].name, 'B. Berger (selbst gepflegt)', 'eigene Pflege bleibt');
  assert.equal(await db.kontakteUebernehmen(liste), 0, 'zweiter Lauf übernimmt nichts doppelt');
  await db.schliessen();
});
