import { test } from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module';
const R = createRequire(import.meta.url), K = R('../src/main/kontowaechter.js'), DB = R('../src/main/datenbank.js');
const iban = (nr) => { const b = String(nr).padStart(18, '0'); return 'DE' + String(98n - BigInt(b + '131400') % 97n).padStart(2, '0') + b; };
const A = iban(42), B = iban(999917), C = iban(7001), schoen = (i) => i.replace(/(.{4})(?=.)/g, '$1 ');

test('Kontonummern: Schreibweisen, Prüfziffer, Zitate', () => {
  assert.deepEqual(K.ibans(`IBAN: ${schoen(A)} BIC XXXXDEFF`), [A]); assert.deepEqual(K.ibans(A.toLowerCase()), [A]);
  assert.deepEqual(K.ibans(schoen(A).replace(/ /g, '\u00a0')), [A]); assert.deepEqual(K.ibans(schoen(A).replace(/ /g, '-')), [A]);
  assert.deepEqual(K.ibans('DE' + (A[2] === '9' ? '8' : '9') + A.slice(3)), [], 'Zahlendreher zählt nicht');
  assert.deepEqual(K.ibans(A + '7'), [], 'längere Zahlenfolge ist keine IBAN'); assert.deepEqual(K.ibans('Rechnung RE12 3456, Kunde DE44'), []);
  assert.deepEqual(K.ibans('ES9121000418450200051332 und GB29NWBK60161331926819'), ['ES9121000418450200051332', 'GB29NWBK60161331926819']);
  assert.deepEqual(K.ibans(`Danke, passt.\n> ${A}`), [], 'Zitat zählt nicht');
  assert.deepEqual(K.ibans(`Danke, das passt so für uns, wir überweisen morgen früh.\n\nAm 3. Mai schrieb Max:\n${A}`), []);
});
test('Wechsel der Bankverbindung in Worten, Schutzhinweis ist keiner', () => {
  for (const t of ['Bitte beachten Sie unsere neue Bankverbindung.', 'Unsere Bankverbindung hat sich geändert.', 'Our bank details have changed.', 'Le informamos de nuestra nueva cuenta bancaria.', 'Bitte nicht mehr auf das alte Konto zahlen, unsere neue Bankverbindung lautet wie folgt.', 'Unsere\nneue\nIBAN steht unten.']) assert.ok(K.meldetWechsel(t), t);
  for (const t of ['Unsere Bankverbindung ändern wir nie per Mail.', 'Unsere Kontonummer ändern wir nie einfach per E-Mail.', 'Unsere Bankverbindung hat sich nicht geändert.', 'Neue Rechnung im Anhang. Unsere Bankverbindung steht unten.', 'Bitte an die erneuerte Klingel denken.']) assert.ok(!K.meldetWechsel(t), t);
});
test('Ähnliche Adressen', () => {
  assert.equal(K.taeuschendAehnlich('hv-nrod.example', ['hv-nord.example']), 'hv-nord.example'); assert.equal(K.taeuschendAehnlich('hv-nord.example', ['hv-nord.example']), null);
  assert.equal(K.taeuschendAehnlich('gmx.de', ['web.de']), null); assert.equal(K.taeuschendAehnlich('ganz-anders.example', ['hv-nord.example']), null);
});
test('Im Bestand: erste Nummer gilt, andere warnt, Wiederholen und Rückdatieren helfen nicht, Bestätigen schon', async () => {
  const db = await DB.oeffnen(); const k = await db.kontoSpeichern({ name: 'Info', adresse: 'info@x.example', bereich: 'geschaeftlich', farbe: '#fff', imap_host: 'h', imap_port: 993, benutzer: 'y', passwort: null, signatur: 'IBAN ' + C });
  await db.ordnerSpeichern(k, [['INBOX', 'eingang'], ['Spam', 'spam']].map(([pfad, art], i) => ({ pfad, name: pfad, art, eltern: '', ebene: 0, reihenfolge: i })));
  let uid = 0; const T = 864e5, mail = async (von, text, tageHer, { name = 'Dachdeckerei Süd', ordner = 'INBOX', eingangHer = null } = {}) => {
    const mid = `<${++uid}@t>`; await db.nachrichtSpeichern(k, ordner, 1, uid, { messageId: mid, vonName: name, vonAdresse: von, betreff: 'Rechnung', datum: new Date(Date.now() - tageHer * T), text });
    const id = (await db.q('select id from nachrichten where message_id = $1', [mid]))[0].id; await db.q(`update nachrichten set eingang = now() - $2 * interval '1 day' where id = $1`, [id, eingangHer ?? tageHer]); return id; };
  const D = 'rechnung@dach-sued.example', w = (id) => db.kontowaechter(id);
  const spam = await mail(D, 'IBAN ' + B, 500, { ordner: 'Spam' }), eins = await mail(D, 'IBAN ' + schoen(A), 400);
  assert.equal((await w(eins)).art, 'erste', 'Spam ist keine Vorgeschichte'); const zwei = await mail('buero@dach-sued.example', 'IBAN ' + A, 200);
  assert.equal((await w(zwei)).art, 'bekannt', 'gleiche Firma, andere Person');
  const f1 = await mail(D, 'IBAN ' + schoen(B), 20), b = await w(f1); assert.equal(b.stufe, 'rot'); assert.equal(b.art, 'anders'); assert.deepEqual([b.bisher, b.neu], [[A], [B]]);
  const f2 = await mail(D, 'IBAN ' + B, 10); assert.equal((await w(f2)).art, 'anders', 'Wiederholen macht nicht vertraut');
  const alt = await mail(D, 'IBAN ' + B, 900, { eingangHer: 5 }); assert.equal((await w(alt)).art, 'anders', 'Rückdatieren hilft nicht'); assert.equal((await w(eins)).art, 'erste');
  const fremd = await mail('dachdecker@web.de', 'IBAN ' + B, 4); assert.equal((await w(fremd)).art, 'fremde-adresse');
  const dreher = await mail('rechnung@dach-seud.example', 'IBAN ' + A, 3, { name: 'Büro' }); assert.equal((await w(dreher)).art, 'aehnlich');
  const nurWort = await mail('neu@firma-neu.example', 'Achtung, neue Bankverbindung im Anhang.', 3, { name: 'Neu' }); assert.deepEqual([(await w(nurWort)).stufe, (await w(nurWort)).neu], ['gelb', []]); assert.equal(await db.bankverbindungBestaetigen(nurWort), false);
  assert.equal(await w(await mail(D, 'Wir kommen Dienstag.', 2)), null); assert.equal(await w(await mail(D, 'Ihre Zahlung an ' + C, 2)), null, 'die eigene Nummer aus der Signatur stört nicht'); assert.equal(await w(await mail('info@x.example', 'IBAN ' + B, 2)), null);
  assert.equal(await db.bankverbindungBestaetigen(f1), true); assert.deepEqual([(await w(f2)).art, (await w(f2)).bestaetigt], ['bekannt', true]); assert.ok(spam); await db.schliessen();
});
