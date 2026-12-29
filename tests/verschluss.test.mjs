/* Verschlüsselte Datenbank. Alle Inhalte sind erfunden. */
import { test } from 'node:test'; import assert from 'node:assert/strict'; import crypto from 'node:crypto'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { createRequire } from 'node:module';
const req = createRequire(import.meta.url), V = req('../src/main/verschluss.js'), DB = req('../src/main/datenbank.js'), B = V.BLOCK;
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'pkv-')), K = crypto.randomBytes(64);
const suche = (ordner, wort) => { const t = []; const g = (o) => { for (const e of fs.readdirSync(o, { withFileTypes: true })) { const p = path.join(o, e.name); if (e.isDirectory()) g(p); else if (fs.readFileSync(p).includes(wort)) t.push(e.name); } }; g(ordner); return t; };

test('XTS ist Byte für Byte dasselbe wie in OpenSSL', () => {
  const w = V.xts(K), id = crypto.randomBytes(8);
  for (const [ab, n] of [[0, 1], [7, 3], [2 ** 33, 2]]) {
    const klar = crypto.randomBytes(n * B), soll = [];
    for (let i = 0; i < n; i++) { const iv = Buffer.alloc(16); id.copy(iv); iv.writeBigUInt64LE(BigInt(ab + i), 8); const c = crypto.createCipheriv('aes-256-xts', K, iv); soll.push(c.update(klar.subarray(i * B, (i + 1) * B)), c.final()); }
    const ist = w(Buffer.from(klar), id, ab, true); assert.ok(ist.equals(Buffer.concat(soll))); assert.ok(w(ist, id, ab, false).equals(klar));
  }
  assert.throws(() => V.xts(Buffer.alloc(64)), /unbrauchbar/); assert.throws(() => V.xts(Buffer.alloc(32)), /unbrauchbar/);
});
test('Tausend zufällige Zugriffe: verhält sich wie eine gewöhnliche Datei', () => {
  const o = tmp(), p = path.join(o, 'a'), L = V.lager(K); let soll = Buffer.alloc(0); L.writeFile(p, ''); let g = L.open(p);
  for (let i = 0; i < 1000; i++) {
    const art = crypto.randomInt(10);
    if (art < 5) { const pos = crypto.randomInt(soll.length + 6000), b = crypto.randomBytes(1 + crypto.randomInt(i % 3 ? 300 : 3 * B)); L.write(g, b, 0, b.length, pos); if (pos + b.length > soll.length) soll = Buffer.concat([soll, Buffer.alloc(pos + b.length - soll.length)]); b.copy(soll, pos); }
    else if (art < 8) { const pos = crypto.randomInt(soll.length + 10), z = Buffer.alloc(9000), n = L.read(g, z, 5, 8000, pos); assert.ok(z.subarray(5, 5 + n).equals(soll.subarray(pos, pos + 8000))); }
    else if (art === 8) { const n = crypto.randomInt(soll.length + 5000); L.truncate(p, n); soll = n <= soll.length ? Buffer.from(soll.subarray(0, n)) : Buffer.concat([soll, Buffer.alloc(n - soll.length)]); }
    else { L.close(g); g = L.open(p); }
    assert.equal(L.fstat(g).size, soll.length); assert.equal(L.lstat(p).size, soll.length);
  }
  const z = Buffer.alloc(soll.length); L.read(g, z, 0, z.length, 0); assert.ok(z.equals(soll)); L.rename(p, p + '2'); L.write(g, Buffer.from('neu'), 0, 3, 0); L.close(g); assert.equal(L.lstat(p + '2').size, Math.max(3, soll.length));
});
test('Gleicher Inhalt sieht in zwei Dateien verschieden aus', () => { const o = tmp(), L = V.lager(K); for (const n of ['a', 'b']) L.writeFile(path.join(o, n), Buffer.alloc(B, 65)); assert.ok(!fs.readFileSync(path.join(o, 'a')).subarray(B).equals(fs.readFileSync(path.join(o, 'b')).subarray(B))); });
const fuelle = async (db, n) => { await db.q("insert into konten (name,adresse,imap_host,benutzer) values ('Info','info@muster.example','imap.example','x')"); for (let i = 0; i < n; i++) await db.q('insert into nachrichten (message_id, betreff, text) values ($1,$2,$3)', [`<${i}@x>`, 'GEHEIMWORTBETREFF ' + i, 'Kellerlampe defekt '.repeat(60)]); };
test('Offene Datenbank wird übertragen: alles da, nichts mehr lesbar', async () => {
  const o = tmp(), a = path.join(o, 'datenbank'), b = path.join(o, 'neu'); assert.equal(V.zustand(a), 'leer');
  let db = await DB.oeffnen({ ordner: a }); await fuelle(db, 300); await db.q('checkpoint'); await db.schliessen(); assert.equal(V.zustand(a), 'offen'); assert.ok(suche(a, 'GEHEIMWORTBETREFF').length);
  await assert.rejects(DB.oeffnen({ ordner: a, schluessel: K }), /noch nicht/);
  await V.uebertragen(a, b, K); assert.equal(V.zustand(b), 'zu'); assert.deepEqual(suche(b, 'GEHEIMWORTBETREFF'), []);
  await assert.rejects(DB.oeffnen({ ordner: b }), (e) => e.code === 'SCHLUESSEL');
  db = await DB.oeffnen({ ordner: b, schluessel: K }); assert.equal((await db.zahlen()).mails, 300); await db.q("insert into nachrichten (message_id, betreff) values ('<neu@x>', 'NACHTRAGWORT')"); await db.q('checkpoint');
  const paket = await db.paket(); await db.schliessen(); assert.deepEqual(suche(b, 'NACHTRAGWORT'), []);
  db = await DB.oeffnen({ ordner: b, schluessel: K }); assert.equal((await db.zahlen()).mails, 301); await db.schliessen();
  await assert.rejects(DB.oeffnen({ ordner: b, schluessel: crypto.randomBytes(64) }));
  const c = path.join(o, 'zurueck'); db = await DB.oeffnen({ ordner: c, schluessel: K, paket }); assert.equal((await db.zahlen()).mails, 301); await db.schliessen(); assert.equal(V.zustand(c), 'zu'); assert.deepEqual(suche(c, 'NACHTRAGWORT'), []);
});
test('Absturz mitten im Schreiben: die Datenbank öffnet sich wieder', async () => {
  const o = tmp(), a = path.join(o, 'datenbank'), b = path.join(o, 'absturz'); const db = await DB.oeffnen({ ordner: a, schluessel: K }); await fuelle(db, 50); fs.cpSync(a, b, { recursive: true }); await db.schliessen();
  const d2 = await DB.oeffnen({ ordner: b, schluessel: K }); assert.equal((await d2.zahlen()).mails, 50); await d2.schliessen();
});
test('Schlüssel lässt sich nur mit dem Notfallcode auspacken', () => { const h = V.huelle(K, 'ABC'); assert.ok(V.enthuellen(h, 'ABC').equals(K)); assert.throws(() => V.enthuellen(h, 'ABD')); });
