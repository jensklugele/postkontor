import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const DB = require('../src/main/datenbank.js');
const A = require('../src/main/ablage.js');

test('Zielordner bekommt immer einen eigenen Unterordner und kollidiert nie mit dem Programmordner', () => {
  assert.equal(A.zielOrdner(path.join('D:', 'kontor')), path.join('D:', 'kontor', 'Postkontor-Daten'));
  assert.equal(A.zielOrdner(path.join('D:', 'kontor', 'Postkontor-Daten')), path.join('D:', 'kontor', 'Postkontor-Daten'));
  /* Windows: „Postkontor“ und „postkontor“ sind derselbe Ordner – darum nie „Postkontor“ als Datenordner */
  assert.notEqual(A.zielOrdner('/x/kontor').toLowerCase(), path.join('/x/kontor', 'postkontor').toLowerCase());
  assert.equal(A.liegtIn('/x/kontor/postkontor', '/x/kontor/Postkontor/Postkontor-Daten'), true);
  assert.equal(A.liegtIn('/x/kontor/postkontor', '/x/kontor/Postkontor-Daten'), false);
  assert.equal(A.liegtIn('/x/kontor/postkontor', '/x/kontor/POSTKONTOR'), true);
});

test('Einstellungen werden sicher geschrieben und gelesen', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'pk-e-')); const e = A.einstellungen(path.join(d, 'x', 'einstellungen.json'));
  assert.deepEqual(e.lesen(), {});
  e.schreiben({ datenOrdner: 'D:/kontor/Postkontor' }); e.schreiben({ anderes: 1 });
  assert.deepEqual(e.lesen(), { datenOrdner: 'D:/kontor/Postkontor', anderes: 1 });
});

test('Umzug: Datenbank wird vollständig kopiert, alter Ordner bleibt, Ziel mit Daten wird erkannt', async () => {
  const basis = fs.mkdtempSync(path.join(os.tmpdir(), 'pk-u-'));
  const alt = path.join(basis, 'alt'), ziel = A.zielOrdner(path.join(basis, 'D-kontor'));
  let db = await DB.oeffnen({ ordner: path.join(alt, 'datenbank') });
  const k = await db.kontoSpeichern({ name: 'Info', adresse: 'info@muster.example', farbe: '#8b5cf6', bereich: 'geschaeftlich', imap_host: 'imap.example', imap_port: 993, benutzer: 'info@muster.example', passwort: 'geheim-verschluesselt' });
  for (let i = 1; i <= 25; i++) await db.nachrichtSpeichern(k, 'INBOX', 1, i, { messageId: `<${i}@x>`, betreff: 'Mail ' + i, datum: new Date() });
  await db.schliessen();
  assert.equal(A.istLeerOderNeu(ziel), true);
  A.kopieren(alt, ziel);
  A.schmuecken(ziel, null);
  assert.equal(A.istLeerOderNeu(ziel), false);
  assert.ok(fs.existsSync(path.join(ziel, 'LIES MICH.txt')));
  db = await DB.oeffnen({ ordner: path.join(ziel, 'datenbank') });
  assert.equal((await db.zahlen()).mails, 25);
  assert.equal((await db.kontoMitPasswort(k)).passwort, 'geheim-verschluesselt');
  await db.schliessen();
  const altDb = await DB.oeffnen({ ordner: path.join(alt, 'datenbank') });
  assert.equal((await altDb.zahlen()).mails, 25, 'alter Ordner unverändert');
  await altDb.schliessen();
  assert.throws(() => A.kopieren(alt, ziel), 'überschreibt nie vorhandene Daten');
});
