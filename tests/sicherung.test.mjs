import { test } from 'node:test'; import assert from 'node:assert/strict'; import http from 'node:http'; import crypto from 'node:crypto'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url); process.env.POSTKONTOR_TEST_OHNE_TLS = '1';
const S = require('../src/main/sicherung.js'), DB = require('../src/main/datenbank.js');
/* Der Testserver verhält sich wie der echte: nimmt an, prüft die Prüfsumme, gibt nur unter dem richtigen Ort heraus */
async function server() {
  const lager = new Map();
  const s = http.createServer((q, r) => { const t = []; q.on('data', d => t.push(d)); q.on('end', () => { const j = (c, o) => { r.writeHead(c, { 'content-type': 'application/json' }); r.end(JSON.stringify(o)); }, ort = q.headers['x-sicherung-ort'], L = lager.get(ort) || [];
    if (q.url.endsWith('/hoch')) { const b = Buffer.concat(t); if (q.headers['x-kontor-token'] !== 'tok') return j(403, { ok: false, fehler: 'nicht erlaubt' }); if (crypto.createHash('sha256').update(b).digest('hex') !== q.headers['x-sicherung-sha256']) return j(400, { ok: false, fehler: 'unvollständig' }); L.push(b); lager.set(ort, L); return j(200, { ok: true, bytes: b.length, anzahl: L.length }); }
    if (q.url.endsWith('/liste')) return j(200, { ok: true, sicherungen: L.map((b, i) => ({ name: `2026-01-0${i + 1}_020000.pks`, bytes: b.length })) });
    const m = /holen\/2026-01-0(\d)_/.exec(q.url); if (!m || !L[m[1] - 1]) return j(404, { ok: false }); r.end(L[m[1] - 1]); }); });
  await new Promise(r => s.listen(0, '127.0.0.1', r)); return { s, lager, adresse: `http://127.0.0.1:${s.address().port}` };
}
test('Notfallcode: lang genug, ohne verwechselbare Zeichen, Abschreiben in Kleinbuchstaben und mit Leerzeichen geht', () => {
  const c = S.neuerCode(); assert.match(c, /^([A-HJKMNP-TV-Z2-9]{6}-){4}[A-HJKMNP-TV-Z2-9]{6}$/); assert.notEqual(c, S.neuerCode());
  assert.equal(S.rein(' ' + c.toLowerCase().replace(/-/g, ' ')), S.rein(c)); assert.throws(() => S.rein(c.slice(1)), /Notfallcode/); assert.match(S.notfallblatt({ adresse: 'https://x.example', code: c }), new RegExp(c));
});
test('Einmal ganz herum: Datenbank sichern, auf „neuem Rechner“ zurückholen, alles ist da', async () => {
  const { s, lager, adresse } = await server(), code = S.neuerCode(), db = await DB.oeffnen();
  for (let i = 0; i < 40; i++) await db.kontaktSpeichern({ adresse: `k${i}@test.example`, name: 'Geheimer Name ' + i });
  await S.sichern(await db.paket(), { adresse, schluessel: 'tok', code });
  const roh = [...lager.values()][0][0]; for (const w of ['Geheimer Name', 'test.example', code, S.rein(code)]) assert.equal(roh.includes(w), false, 'steht lesbar im Paket: ' + w);
  assert.equal([...lager.keys()][0].includes(S.rein(code)), false);
  const [x] = await S.liste({ adresse, code }); const ordner = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'pks-')), 'datenbank');
  const neu = await DB.oeffnen({ ordner, paket: await S.holen({ adresse, code, name: x.name }) }); assert.equal((await neu.kontakte()).length, 40); await neu.schliessen();
  const wieder = await DB.oeffnen({ ordner }); assert.equal((await wieder.kontakt('k7@test.example')).name, 'Geheimer Name 7'); await wieder.schliessen(); await db.schliessen();
  assert.deepEqual(await S.liste({ adresse, code: S.neuerCode() }), [], 'fremder Code sieht nichts');
  await assert.rejects(S.sichern(Buffer.from('x'.repeat(200)), { adresse, schluessel: 'falsch', code }), /nicht erlaubt/); s.close();
});
test('Falscher Code, ein gekipptes Bit oder eine andere Datei: klare Meldung statt Datenmüll', () => {
  const c = S.neuerCode(), p = S.verschluesseln(Buffer.from('hallo'), c); assert.equal(S.entschluesseln(p, c).toString(), 'hallo');
  assert.throws(() => S.entschluesseln(p, S.neuerCode()), /passt nicht/); p[p.length - 20] ^= 1; assert.throws(() => S.entschluesseln(p, c), /passt nicht/); assert.throws(() => S.entschluesseln(Buffer.alloc(200), c), /keine Postkontor/);
});
test('Ohne https geht nichts raus', async () => { await assert.rejects(S.liste({ adresse: 'http://boese.example', code: S.neuerCode() }), /https/); });
