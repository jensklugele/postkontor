/* Schlüssel und Umzug der Datenbank. Alle Inhalte sind erfunden. */
import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { createRequire } from 'node:module';
const req = createRequire(import.meta.url), V = req('../src/main/verschluss.js'), DB = req('../src/main/datenbank.js'), { schloss, ALT, NEU } = req('../src/main/schloss.js');
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'pks-'));
/* Ein Rechner mit eigenem Schlüsselbund */
const rechner = (name, code, eingaben = [], da = true) => { let c = code; const gefragt = []; return { gefragt, ...schloss({ verfuegbar: () => da, packen: t => name + ':' + t, auspacken: t => { if (!t.startsWith(name + ':')) throw new Error('fremd'); return t.slice(name.length + 1); }, code: n => (n ? (c = n) : c), fragen: async x => { gefragt.push(x.falsch); return eingaben.shift() ?? null; } }) }; };
const auf = async (ort, k) => { const d = await DB.oeffnen({ ordner: ort, schluessel: k }); try { await d.zahlen(); } finally { await d.schliessen(); } };
async function offene(o, n = 20) { const d = await DB.oeffnen({ ordner: path.join(o, 'datenbank') }); for (let i = 0; i < n; i++) await d.q('insert into nachrichten (message_id, betreff) values ($1,$2)', [`<${i}@x>`, 'Lampe']); await d.schliessen(); }
const mails = async (o, k) => { const d = await DB.oeffnen({ ordner: path.join(o, 'datenbank'), schluessel: k }); try { return (await d.zahlen()).mails; } finally { await d.schliessen(); } };

test('Umzug: danach verschlüsselt, vollständig, der offene Stand ist weg', async () => {
  const o = tmp(); await offene(o); const s = rechner('A', 'C1'), k = await s.fuer(o); assert.ok(await s.umziehen(o, k, auf));
  assert.deepEqual(fs.readdirSync(o).sort(), ['datenbank', V.SCHLUESSELDATEI]); assert.equal(V.zustand(path.join(o, 'datenbank')), 'zu'); assert.equal(await mails(o, k), 20);
  assert.equal(await s.umziehen(o, k, auf), false); assert.ok((await s.fuer(o)).equals(k)); assert.ok(!fs.readFileSync(path.join(o, V.SCHLUESSELDATEI), 'utf8').includes('C1'));
});
test('Geht das Prüfen schief, bleibt der offene Stand unberührt', async () => {
  const o = tmp(); await offene(o); const s = rechner('A', 'C1'), k = await s.fuer(o); await assert.rejects(s.umziehen(o, k, async () => { throw new Error('kaputt'); }), /kaputt/);
  assert.equal(V.zustand(path.join(o, 'datenbank')), 'offen'); assert.equal(await mails(o), 20); assert.ok(await s.umziehen(o, k, auf)); assert.equal(await mails(o, k), 20);
});
test('Stromausfall an jeder Stelle des Tauschs: beim nächsten Start ist alles da', async () => {
  for (const stelle of ['vor', 'mitte', 'nach']) {
    const o = tmp(); await offene(o, 7); const s = rechner('A', 'C1'), k = await s.fuer(o), p = n => path.join(o, n); await V.uebertragen(p('datenbank'), p(NEU), k);
    if (stelle !== 'vor') fs.renameSync(p('datenbank'), p(ALT)); if (stelle === 'nach') fs.renameSync(p(NEU), p('datenbank'));
    await s.umziehen(o, k, auf); assert.equal(await mails(o, k), 7, stelle); assert.ok(!fs.existsSync(p(ALT)) && !fs.existsSync(p(NEU)), stelle);
  }
});
test('Neuer Rechner: erst der Notfallcode öffnet, danach ohne Nachfrage', async () => {
  const o = tmp(), k = await rechner('A', 'C1').fuer(o), b = rechner('B', 'C2', ['FALSCH', 'C1']); assert.ok((await b.fuer(o)).equals(k)); assert.deepEqual(b.gefragt, [false, true]); assert.ok((await b.fuer(o)).equals(k)); assert.equal(b.gefragt.length, 2);
  const o2 = tmp(); await rechner('A', 'C1').fuer(o2); await assert.rejects(rechner('B', 'C2').fuer(o2), e => e.code === 'SCHLUESSEL');
});
test('Verschlüsselte Mails ohne Schlüsseldatei: Meldung statt neuem Schlüssel', async () => { const o = tmp(); await offene(o, 1); const s = rechner('A', 'C1'), k = await s.fuer(o); await s.umziehen(o, k, auf); fs.unlinkSync(path.join(o, V.SCHLUESSELDATEI)); await assert.rejects(s.fuer(o), /fehlt/); assert.ok(!fs.existsSync(path.join(o, V.SCHLUESSELDATEI))); });
test('Ohne Schlüsselbund bleibt es offen, neuer Notfallcode wird übernommen, ältere Stände kommen mit', async () => {
  const o = tmp(); assert.equal(await rechner('A', 'C1', [], false).fuer(o), null);
  const s = rechner('A', 'C1'), k = await s.fuer(o); await offene(o, 3); fs.cpSync(path.join(o, 'datenbank'), path.join(o, 'datenbank-vor-adressbuch'), { recursive: true }); assert.equal(await s.nebenan(o, k), 1); assert.equal(V.zustand(path.join(o, 'datenbank-vor-adressbuch')), 'zu'); assert.equal(await s.nebenan(o, k), 0);
  const s2 = rechner('A', 'NEU'); await s2.codeGeaendert(o); assert.ok(V.enthuellen(s2.lesen(o).notfall, 'NEU').equals(k));
});
