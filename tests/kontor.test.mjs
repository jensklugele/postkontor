import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
process.env.POSTKONTOR_TEST_OHNE_TLS = '1';
const KI = require('../src/main/ki.js');
const B = require('../src/main/kontor-bruecke.js');
const MAIL = { von_name: 'Frau Berger', von_adresse: 'berger@hv.example', betreff: 'Licht Ahornweg 7', datum: new Date('2026-12-21T10:00:00Z'), text: 'Bitte Licht im 2. OG prüfen, diese Woche.' };
const server = (h) => new Promise(r => { const s = http.createServer(h); s.listen(0, '127.0.0.1', () => r(s)); });
const lesen = (req) => new Promise(r => { let d = ''; req.on('data', c => d += c); req.on('end', () => r(JSON.parse(d || '{}'))); });

test('Auftrag aus der Mail: JSON wird sauber gelesen, Lücken aus der Mail ergänzt, nichts Fremdes übernommen', async () => {
  const s = await server(async (req, res) => { const b = await lesen(req); assert.equal(b.format, 'json'); assert.equal(b.stream, false);
    res.end(JSON.stringify({ message: { content: '{"kunde":"Hausverwaltung Nord","objekt":"Ahornweg 7","auftrag":"Licht prüfen","frist":"diese Woche","boese":"x"}' } })); });
  process.env.POSTKONTOR_KI_URL = `http://127.0.0.1:${s.address().port}`;
  try {
    const a = await KI.auftrag('mistral', MAIL);
    assert.deepEqual(Object.keys(a), KI.FELDER);
    assert.equal(a.kunde, 'Hausverwaltung Nord'); assert.equal(a.email, 'berger@hv.example'); assert.equal(a.ansprechpartner, 'Frau Berger');
    assert.equal(KI.auftragLesen('kein json', MAIL).auftrag, '');
  } finally { s.close(); delete process.env.POSTKONTOR_KI_URL; }
});

test('An Kontor: ohne Server als Übergabe-Datei, mit Server als Arbeitsnotiz, Wartende werden nachgereicht', async () => {
  const ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'pk-k-'));
  const a = { kunde: 'Hausverwaltung Nord', objekt: 'Ahornweg 7', auftrag: 'Licht prüfen', frist: 'diese Woche', ansprechpartner: 'Frau Berger', email: 'berger@hv.example' };
  const r1 = await B.senden(null, a, MAIL, ordner);
  assert.equal(r1.weg, 'datei'); assert.ok(fs.existsSync(r1.datei));
  const inhalt = JSON.parse(fs.readFileSync(r1.datei, 'utf8'));
  assert.match(inhalt.text, /^Licht prüfen\nFrist: diese Woche\nAnsprechpartner: Frau Berger, berger@hv.example/);
  const angekommen = []; let token = null;
  const s = await server(async (req, res) => { token = req.headers['x-kontor-token']; angekommen.push(await lesen(req)); res.end(JSON.stringify({ id: angekommen.length })); });
  try {
    const einst = { adresse: `http://127.0.0.1:${s.address().port}`, schluessel: 'geheim' };
    const r2 = await B.senden(einst, a, MAIL, ordner);
    assert.equal(r2.weg, 'server'); assert.equal(r2.nachgereicht, 1); assert.equal(token, 'geheim');
    assert.equal(angekommen.length, 2); assert.equal(angekommen[0].kunde, 'Hausverwaltung Nord');
    assert.equal(fs.readdirSync(path.join(ordner, 'an-kontor')).filter(f => f.endsWith('.json')).length, 0, 'nichts mehr wartend');
    await assert.rejects(B.senden({ adresse: 'http://beispiel.example', schluessel: 'x' }, a, MAIL, ordner), /https/);
  } finally { s.close(); }
});
