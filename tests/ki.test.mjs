import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const KI = require('../src/main/ki.js');

function server(handler) { return new Promise(r => { const s = http.createServer(handler); s.listen(0, '127.0.0.1', () => r(s)); }); }
const lesen = (req) => new Promise(r => { let d = ''; req.on('data', c => d += c); req.on('end', () => r(d ? JSON.parse(d) : null)); });
const MAIL = { von_name: 'Frau Berger', von_adresse: 'berger@hv-nord.example', an: 'info@muster.example', betreff: 'Zählerstände Ahornweg 7',
  datum: new Date('2026-12-21T10:00:00Z'), text: 'Hallo Jens,\nbitte die Zählerstände für Ahornweg 7, 04318 Leipzig bis Freitag melden. Rückfragen: 0341 1234567.\nViele Grüße\nB. Berger' };

test('Mistral/Qwen lokal: Status, Laden mit Fortschritt, Vorschlag gestreamt und sauber zerlegt', async () => {
  let gesendet = null;
  const s = await server(async (req, res) => {
    if (req.url === '/api/tags') return res.end(JSON.stringify({ models: [{ name: 'mistral-nemo:latest' }] }));
    if (req.url === '/api/pull') { await lesen(req); res.write(JSON.stringify({ status: 'pulling', total: 100, completed: 50 }) + '\n'); return res.end(JSON.stringify({ status: 'success' }) + '\n'); }
    if (req.url === '/api/chat') {
      gesendet = await lesen(req);
      for (const t of ['Kurz: Zählerstände bis Freitag melden.\n', 'Antwort:\nHallo Frau Berger,\n\nich melde die Zählerstände ', 'bis Freitag – versprochen.\n\nViele Grüße'])
        res.write(JSON.stringify({ message: { content: t } }) + '\n');
      return res.end(JSON.stringify({ done: true }) + '\n');
    }
    res.statusCode = 404; res.end();
  });
  process.env.POSTKONTOR_KI_URL = `http://127.0.0.1:${s.address().port}`;
  try {
    const st = await KI.status();
    assert.deepEqual(st, { laeuft: true, modelle: { mistral: true, qwen: false } });
    const stufen = []; await KI.laden('qwen', (f) => stufen.push(f.prozent));
    assert.deepEqual(stufen, [50, null]);
    const teile = [];
    const r = await KI.vorschlag('mistral', MAIL, 'Ich bin Hausmeister.', (t) => teile.push(t));
    assert.equal(teile.length, 3);
    assert.equal(r.kurz, 'Zählerstände bis Freitag melden.');
    assert.match(r.antwort, /^Hallo Frau Berger,/);
    assert.doesNotMatch(r.antwort, /[–—]/, 'keine Gedankenstriche');
    assert.equal(gesendet.model, 'mistral-nemo');
    assert.match(gesendet.messages[0].content, /Ich bin Hausmeister\./);
    assert.match(gesendet.messages[0].content, /NIE mit Dankesfloskeln/);
    assert.match(gesendet.messages[1].content, /Ahornweg 7/, 'lokal darf die echte Mail sehen');
  } finally { s.close(); delete process.env.POSTKONTOR_KI_URL; }
});

test('Lokale KI verweigert jede Adresse außerhalb dieses Rechners', async () => {
  process.env.POSTKONTOR_KI_URL = 'https://beispiel.example';
  try {
    assert.deepEqual(await KI.status(), { laeuft: false, modelle: {} });
    await assert.rejects(KI.vorschlag('mistral', MAIL, ''), /nur auf diesem Rechner/);
  } finally { delete process.env.POSTKONTOR_KI_URL; }
});

test('Claude: nur geschwärzt gesendet, Antwort auf dem Rechner wieder mit echten Angaben', async () => {
  let gesendet = null, schluessel = null;
  const s = await server(async (req, res) => {
    schluessel = req.headers['x-api-key']; gesendet = await lesen(req);
    const u = gesendet.messages[0].content;
    const name = (u.match(/\[NAME \d\]/) || ['?'])[0], adr = (u.match(/\[ADRESSE \d\]/) || ['?'])[0];
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify({ content: [{ type: 'text', text: `Kurz: Zählerstände melden.\nAntwort:\nHallo ${name},\n\ndie Zählerstände für ${adr} kommen bis Freitag.\n\nViele Grüße` }] }));
  });
  process.env.POSTKONTOR_CLAUDE_URL = `http://127.0.0.1:${s.address().port}/v1/messages`;
  try {
    await assert.rejects(KI.claudeVorschlag(MAIL, null), /kein Zugangsschlüssel/);
    const r = await KI.claudeVorschlag(MAIL, 'sk-ant-test');
    assert.equal(schluessel, 'sk-ant-test');
    const alles = JSON.stringify(gesendet);
    for (const echt of ['Berger', 'berger@hv-nord.example', 'Ahornweg 7', '04318 Leipzig', '0341 1234567'])
      assert.equal(alles.includes(echt), false, `„${echt}“ darf nicht an Claude gehen`);
    assert.match(r.antwort, /Hallo Frau Berger,/);
    assert.match(r.antwort, /Ahornweg 7/);
    assert.ok(r.geschwaerzt >= 4);
  } finally { s.close(); delete process.env.POSTKONTOR_CLAUDE_URL; }
});
