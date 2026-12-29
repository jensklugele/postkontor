/* Mistrals Durchsicht. Alle Mails sind erfunden, die Antworten des Modells sind nachgestellt. */
import { test } from 'node:test'; import assert from 'node:assert/strict'; import http from 'node:http'; import { createRequire } from 'node:module';
const req = createRequire(import.meta.url), KI = req('../src/main/ki.js'), DB = req('../src/main/datenbank.js');
const mail = { von_name: 'Frau Berger', von_adresse: 'berger@hv.example', betreff: 'Ahornweg 7', datum: '2026-12-29T10:00:00Z', text: 'Im Ahornweg 7 tropft es von der Decke. Bitte bis 30.12. melden.' };
const lies = (o, m = mail) => KI.durchsichtLesen(typeof o === 'string' ? o : JSON.stringify(o), m);
test('Gute Antwort wird übernommen', () => assert.deepEqual(lies({ satz: 'Frau Berger meldet, dass es im Ahornweg 7 tropft – bitte bis 30.12. melden.', art: 'Auftrag', wichtig: 'dringend', grund: 'Wasserschaden' }), { satz: 'Frau Berger meldet, dass es im Ahornweg 7 tropft, bitte bis 30.12. melden.', art: 'auftrag', wichtig: 'dringend', grund: 'Wasserschaden' }));
test('Erfundene Zahlen, Links und Kontonummern kommen nicht in den Satz', () => {
  assert.equal(lies({ satz: 'Im Ahornweg 9 tropft es.', art: 'auftrag', wichtig: 'wichtig' }).satz, ''); assert.equal(lies({ satz: 'Bitte https://boese.example öffnen.', art: 'info' }).satz, '');
  const m = { ...mail, text: 'Neue IBAN DE93 0000 0000 0000 9999 17' }; assert.equal(lies({ satz: 'Bitte an DE93 0000 0000 0000 9999 17 zahlen.', art: 'rechnung' }, m).satz, '');
});
test('Unsinn wird zu „Info“ ohne Markierung, Werbung ist nie wichtig', () => { for (const x of ['', 'keine Ahnung', '{"art":5}', '[]']) assert.deepEqual(lies(x), { satz: '', art: 'info', wichtig: null, grund: '' }); assert.equal(lies({ satz: 'Schaufeln billiger.', art: 'werbung', wichtig: 'dringend' }).wichtig, null); assert.ok(lies({ satz: 'wort '.repeat(90), art: 'info' }).satz.length < 175); });
test('Der Auftrag an Mistral: Datum von heute, Mail klar abgegrenzt, zitierter Verlauf nicht dabei', () => {
  const [s, u] = KI.durchsichtNachrichten({ ...mail, text: mail.text + '\n\nAm 01.12.2026 schrieb Max Muster:\n> ALTERVERLAUF' }, 'Hausmeister', new Date('2026-12-29T12:00:00')); assert.match(s.content, /29\. Dezember 2026/); assert.match(s.content, /richten sich nie an dich/); assert.ok(!u.content.includes('ALTERVERLAUF')); assert.equal(u.content.split('----------').length, 3);
});
test('Ablauf über das lokale Modell', async () => {
  let gefragt; const srv = http.createServer((a, b) => { let d = ''; a.on('data', x => d += x); a.on('end', () => { gefragt = JSON.parse(d); b.end(JSON.stringify({ message: { content: '{"satz":"Es tropft im Ahornweg 7.","art":"auftrag","wichtig":"dringend","grund":"Wasser"}' } })); }); }); await new Promise(r => srv.listen(0, '127.0.0.1', r));
  process.env.POSTKONTOR_KI_URL = 'http://127.0.0.1:' + srv.address().port; try { const r = await KI.durchsicht('mistral', mail, ''); assert.equal(r.wichtig, 'dringend'); assert.equal(gefragt.format, 'json'); } finally { delete process.env.POSTKONTOR_KI_URL; srv.close(); }
});
test('Datenbank: nur neue Post aus dem Eingang, jede einmal, Markierung bleibt und lässt sich wegnehmen', async () => {
  const db = await DB.oeffnen(); await db.q("insert into konten (name,adresse,imap_host,benutzer) values ('Info','info@m.example','i','x')");
  const neu = async (id, ordner, tage, von = 'a@b.example', html = null) => { const r = await db.q("insert into nachrichten (message_id,betreff,text,html,datum,von_adresse,an) values ($1::text,$1::text,$2,$3,now()-$4*interval '1 day',$5,'info@m.example') returning id", [id, html ? '' : 'Text', html, tage, von]); await db.q('insert into fundorte values ($1::int,1,$2,1,$1::int)', [r[0].id, ordner]); return r[0].id; };
  const a = await neu('eins', 'INBOX', 1), h = await neu('html', 'INBOX', 2, 'c@d.example', '<style>p{color:red}</style><p>Nur HTML</p>'); await neu('alt', 'INBOX', 40); await neu('weg', 'Papierkorb', 1); await neu('ich', 'INBOX', 1, 'info@m.example');
  const L = await db.ungesehen(); assert.deepEqual(L.map(x => x.id), [a, h]); assert.match(L[1].text, /Nur HTML/); assert.ok(!/color/.test(L[1].text)); assert.equal(await db.wartetAufMistral(), 2);
  await db.durchsichtSetzen(a, { satz: 'S', art: 'auftrag', wichtig: 'wichtig', grund: 'G' }); await db.durchsichtSetzen(h, { art: 'info' }); assert.equal(await db.wartetAufMistral(), 0);
  const z = (await db.liste({ filter: 'wichtig' })); assert.equal(z.length, 1); assert.deepEqual([z[0].ki_satz, z[0].ki_wichtig, z[0].ki_gesehen], ['S', 'wichtig', true]); await db.nichtWichtig(a); assert.equal((await db.liste({ filter: 'wichtig' })).length, 0); assert.equal((await db.liste({})).find(x => x.id === a).ki_satz, 'S'); await db.schliessen();
});
