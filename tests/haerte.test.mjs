/* Härteprüfung vom 29.12.2026: jeder Fund als Beweis (nur erfundene Mails) */
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'module';
const req = createRequire(import.meta.url), DB = req('../src/main/datenbank.js'), A = req('../src/main/anzeige.js'), T = req('../src/main/tresor.js'), S = req('../src/main/senden.js');
const m = (x) => ({ messageId: '<Gleich@Kunde.example>', vonName: 'A', vonAdresse: 'a@kunde.example', an: 'info@betrieb.example', betreff: 'Erste', datum: new Date(), text: 'eins', anhaenge: [], ...x });
async function neu() {
  const db = await DB.oeffnen({});
  const k = await db.kontoSpeichern({ name: 'G', adresse: 'info@betrieb.example', bereich: 'geschaeftlich', farbe: '#112233', imap_host: 'x', imap_port: 993, smtp_host: 'x', smtp_port: 465, benutzer: 'x', passwort: null, signatur: '', absendername: '' });
  await db.ordnerSpeichern(k, [{ pfad: 'INBOX', name: 'Posteingang', art: 'eingang', eltern: '', ebene: 0, reihenfolge: 0 }, { pfad: 'Spam', name: 'Spam', art: 'spam', eltern: '', ebene: 0, reihenfolge: 1 }]);
  return { db, k };
}
test('Gleiche Kennung, andere Mail: nichts wird verschluckt, dieselbe Mail bleibt einmal', async () => {
  const { db, k } = await neu();
  assert.equal(await db.nachrichtSpeichern(k, 'INBOX', 1, 1, m()), 'neu');
  assert.equal(await db.nachrichtSpeichern(k, 'INBOX', 1, 2, m({ text: ' eins \r\n' })), 'doppelt');
  assert.equal(await db.fundortWennBekannt(k, 'INBOX', 1, 3, '<gleich@kunde.example>', false, { von: 'b@anders.example', betreff: 'Rohrbruch' }), false);
  assert.equal(await db.nachrichtSpeichern(k, 'INBOX', 1, 3, m({ vonAdresse: 'b@anders.example', betreff: 'Rohrbruch' })), 'neu');
  assert.equal(await db.nachrichtSpeichern(k, 'INBOX', 1, 4, m({ vonAdresse: 'b@anders.example', betreff: 'Rohrbruch' })), 'doppelt');
  const L = await db.liste({}); assert.equal(L.length, 2);
  assert.equal((await db.nachricht(L.find(x => x.betreff === 'Erste').id)).kennung_echt, '<Gleich@Kunde.example>');
  await db.schliessen();
});
test('Spam: Lockwörter von Fremden reichen nicht, Bekannte und echte Arbeit kommen heraus', async () => {
  const { db, k } = await neu(); let u = 0; const rein = (o, x) => db.nachrichtSpeichern(k, o, 1, ++u, m({ messageId: `<${u}@x>`, ...x }));
  await rein('Spam', { vonAdresse: 'mahnung@betrug.example', betreff: 'Dringend: offene Rechnung, Auftrag wichtig' });
  await rein('Spam', { vonAdresse: 'mieter@neu.example', betreff: 'Wasserschaden in der Lindenstraße 12' });
  await rein('INBOX', { vonAdresse: 'chef@kunde.example', betreff: 'Hallo' }); await rein('Spam', { vonAdresse: 'chef@kunde.example', betreff: 'Unterlagen' });
  const R = await db.spamRetten(); assert.deepEqual(R.map(x => [x.von, x.fremd]).sort(), [['chef@kunde.example', false], ['mieter@neu.example', true]]);
  await db.schliessen();
});
test('Verschachteltes HTML setzt sich nach dem Säubern nicht wieder zusammen', () => {
  const s = A.saeubern('<me<meta x>ta http-equiv="refresh" content="0;url=https://b.example"><li<link x>nk rel="dns-prefetch" href="//s.example"><scr<script></script>ipt>x</script><img/onerror=alert(1) src=x><p>Hallo</p>');
  assert.doesNotMatch(s, /<meta|<link|<script|onerror/i); assert.match(s, /<p>Hallo<\/p>/);
});
test('Verkleidete Links werden benannt, ehrliche bleiben unberührt', () => {
  const s = A.linksPruefen('<a href="https://boese.example/a?x=1&amp;y=2">www.sparkasse.example.de</a><a href="https://shop.example.de/x">example.de</a><a href="https://a.example">Hier klicken</a>');
  assert.equal((s.match(/führt zu/g) || []).length, 1); assert.match(s, /führt zu boese\.example/);
  assert.match(A.linkVerdacht('https://boese.example/a?x=1&y=2'), /sparkasse/); assert.equal(A.linkVerdacht('https://shop.example.de/x'), null);
  assert.ok(A.linkVerdacht('https://xn--sprkasse-0za.example/')); assert.ok(A.linkVerdacht('http://203.0.113.7/login'));
});
test('Tresor: Neustart hebt die Sperre nicht auf, richtige PIN räumt auf', () => {
  let w, z = 1e12; const mk = () => T.tresor(() => w, v => { w = v; }, () => z); let t = mk(); t.setzen('4711');
  for (let i = 0; i < 3; i++) t.pruefen('0000'); t = mk(); assert.equal(t.pruefen('0000').rest, 1); assert.equal(t.pruefen('0000').grund, 'gesperrt');
  t = mk(); assert.equal(t.pruefen('4711').grund, 'gesperrt'); z += 31000; assert.equal(t.pruefen('4711').ok, true); assert.equal(w.sperre, undefined); assert.equal(mk().pruefen('0000').rest, 4);
});
test('Lesebestätigung nennt die Kennung unverändert', () => {
  const r = S.lesebestaetigungRoh({ adresse: 'a@b.example', name: 'A' }, { lesebestaetigung_an: 'x@y.example', betreff: 'Q', message_id: '<abc@x>#pk-00ff', kennung_echt: '<AbC@X>' });
  assert.match(r.roh, /In-Reply-To: <AbC@X>\r\n/);
});
