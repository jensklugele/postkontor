import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const DB = require('../src/main/datenbank.js');

test('Gemerkte Spam-Absender: neue Mails von ihnen werden zum Aussortieren gefunden, Vergessen hebt das auf', async () => {
  const db = await DB.oeffnen();
  const k = await db.kontoSpeichern({ name: 'Info', adresse: 'info@muster.example', bereich: 'geschaeftlich', farbe: '#8b5cf6', imap_host: 'imap.ionos.de', imap_port: 993, benutzer: 'x', passwort: null });
  const m = (id, von) => ({ messageId: `<${id}@x>`, vonAdresse: von, betreff: 'Angebot', datum: new Date(), text: 'x' });
  await db.nachrichtSpeichern(k, 'INBOX', 1, 1, m(1, 'Werbung@Shop.example'));
  await db.nachrichtSpeichern(k, 'INBOX', 1, 2, m(2, 'kunde@hv.example'));
  assert.deepEqual(await db.spamImPosteingang(), []);
  assert.equal(await db.absenderMerken('werbung@shop.example', 'spam'), true);
  assert.equal(await db.absenderMerken('kein-absender', 'spam'), false);
  const ids = await db.spamImPosteingang();
  assert.equal(ids.length, 1, 'Groß-/Kleinschreibung der Adresse spielt keine Rolle');
  assert.equal((await db.nachricht(ids[0])).von_adresse, 'Werbung@Shop.example');
  assert.deepEqual((await db.absenderListe()).map(a => a.adresse), ['werbung@shop.example']);
  await db.absenderVergessen('werbung@shop.example');
  assert.deepEqual(await db.spamImPosteingang(), []);
  await db.schliessen();
});

test('Geschäftlich trotz Gmail: Mails an die Geschäftsadresse und gemerkte Absender landen im Geschäftlichen', async () => {
  const db = await DB.oeffnen();
  const info = await db.kontoSpeichern({ name: 'Info', adresse: 'info@muster.example', bereich: 'geschaeftlich', farbe: '#8b5cf6', imap_host: 'imap.ionos.de', imap_port: 993, benutzer: 'x', passwort: null });
  const priv = await db.kontoSpeichern({ name: 'Privat', adresse: 'max@gmail.example', bereich: 'privat', farbe: '#34d399', imap_host: 'imap.gmail.com', imap_port: 993, benutzer: 'y', passwort: null });
  const m = (id, von, an) => ({ messageId: `<${id}@x>`, vonAdresse: von, an, betreff: 'B' + id, datum: new Date(Date.now() - id * 1000), text: 'x' });
  await db.nachrichtSpeichern(priv, 'INBOX', 1, 1, m(1, 'verwaltung@hv.example', 'Info <INFO@muster.example>'));   // weitergeleitet
  await db.nachrichtSpeichern(priv, 'INBOX', 1, 2, m(2, 'k.mueller@wohnen.example', 'max@gmail.example'));         // direkt ans Private
  await db.nachrichtSpeichern(priv, 'INBOX', 1, 3, m(3, 'oma@gmx.de', 'max@gmail.example'));
  await db.nachrichtSpeichern(info, 'INBOX', 1, 4, m(4, 'kunde@firma.example', 'info@muster.example'));
  const betreffe = async (bereich) => (await db.liste({ bereich })).map(x => x.betreff).sort();
  assert.deepEqual(await betreffe('geschaeftlich'), ['B1', 'B4']);
  assert.deepEqual(await betreffe('privat'), ['B2', 'B3']);
  const umgeleitet = (await db.liste({ bereich: 'geschaeftlich' })).find(x => x.betreff === 'B1');
  assert.equal(umgeleitet.umgeleitet, true); assert.equal(umgeleitet.konto, 'Info', 'Anzeige in der Farbe des Geschäftskontos');
  const r = await db.geschaeftlichUmschalten('K.Mueller@wohnen.example');
  assert.deepEqual(r, { an: true, regel: ['@wohnen.example'] }, 'Firmen-Domain: gleich die ganze Domain');
  assert.deepEqual(await betreffe('geschaeftlich'), ['B1', 'B2', 'B4']);
  assert.deepEqual((await db.geschaeftlichUmschalten('oma@gmx.de')).regel, ['oma@gmx.de'], 'Freemail: nur die Adresse');
  assert.equal((await db.geschaeftlichUmschalten('oma@gmx.de')).an, false, 'zweites Mal hebt wieder auf');
  assert.deepEqual(await betreffe('privat'), ['B3']);
  assert.deepEqual(await db.absenderListe(), [], 'Spam-Liste bleibt davon unberührt');
  await db.schliessen();
});

test('Mistral räumt auf: unsortierte private Mails, Ergebnis zählt, Hand geht vor', async () => {
  const KI = require('../src/main/ki.js');
  assert.deepEqual(KI.bereichLesen('{"bereich":"Geschäftlich","grund":"Zähler"}'), { bereich: 'geschaeftlich', grund: 'Zähler' });
  assert.equal(KI.bereichLesen('Unsinn').bereich, 'privat', 'im Zweifel privat');
  assert.equal(KI.bereichLesen('{"bereich":"rechnung"}').bereich, 'rechnung');
  assert.match(KI.bereichNachrichten({ betreff: 'Zählerablesung' })[0].content, /Spanien/);
  const db = await DB.oeffnen();
  await db.kontoSpeichern({ name: 'Info', adresse: 'info@muster.example', bereich: 'geschaeftlich', farbe: '#8b5cf6', imap_host: 'i', imap_port: 993, benutzer: 'x', passwort: null });
  const priv = await db.kontoSpeichern({ name: 'Privat', adresse: 'max@gmail.example', bereich: 'privat', farbe: '#34d399', imap_host: 'g', imap_port: 993, benutzer: 'y', passwort: null });
  const m = (id, von, an, betreff) => ({ messageId: `<k${id}@x>`, vonAdresse: von, an, betreff, datum: new Date(Date.now() - id * 1000), text: 'x' });
  await db.nachrichtSpeichern(priv, 'INBOX', 1, 1, m(1, 'hausverwaltung@hv.example', 'max@gmail.example', 'Zähler Keller'));
  await db.nachrichtSpeichern(priv, 'INBOX', 1, 2, m(2, 'tochter@gmx.de', 'max@gmail.example', 'Hallo Papa'));
  await db.nachrichtSpeichern(priv, 'INBOX', 1, 3, m(3, 'x@y.example', 'info@muster.example', 'weitergeleitet'));
  const offen = await db.unsortiert();
  assert.deepEqual(offen.map(x => x.betreff), ['Zähler Keller', 'Hallo Papa'], 'Weitergeleitete brauchen Mistral nicht');
  await db.kiBereichSetzen(offen[0].id, 'geschaeftlich'); await db.kiBereichSetzen(offen[1].id, 'privat');
  assert.deepEqual(await db.unsortiert(), []);
  const g = await db.liste({ bereich: 'geschaeftlich' });
  assert.deepEqual(g.map(x => [x.betreff, x.grund]).sort(), [['Zähler Keller', 'mistral'], ['weitergeleitet', 'adresse']]);
  await db.bereichHand(offen[0].id, 'privat');
  assert.deepEqual((await db.liste({ bereich: 'privat' })).map(x => x.betreff).sort(), ['Hallo Papa', 'Zähler Keller'], 'von Hand privat gilt vor Mistral');
  await db.bereichHand(offen[1].id, 'geschaeftlich');
  assert.ok((await db.liste({ bereich: 'geschaeftlich' })).some(x => x.betreff === 'Hallo Papa' && x.grund === 'hand'));
  await db.schliessen();
});

test('Rechnungen zu Rechnungen: von Mistral erkannte Rechnungen stehen im Rechnungskonto', async () => {
  const db = await DB.oeffnen();
  await db.kontoSpeichern({ name: 'Info', adresse: 'info@muster.example', bereich: 'geschaeftlich', farbe: '#8b5cf6', imap_host: 'i', imap_port: 993, benutzer: 'x', passwort: null });
  await db.kontoSpeichern({ name: 'Rechnung', adresse: 'rechnung@muster.example', bereich: 'geschaeftlich', farbe: '#f2c94c', imap_host: 'i', imap_port: 993, benutzer: 'r', passwort: null });
  const priv = await db.kontoSpeichern({ name: 'Privat', adresse: 'max@gmail.example', bereich: 'privat', farbe: '#34d399', imap_host: 'g', imap_port: 993, benutzer: 'y', passwort: null });
  await db.nachrichtSpeichern(priv, 'INBOX', 1, 1, { messageId: '<r1@x>', vonAdresse: 'buchhaltung@lieferant.example', an: 'max@gmail.example', betreff: 'Rechnung 4711', datum: new Date(), text: 'x' });
  const [m] = await db.unsortiert(); await db.kiBereichSetzen(m.id, 'rechnung');
  const [z] = await db.liste({ bereich: 'geschaeftlich' });
  assert.equal(z.konto, 'Rechnung'); assert.equal(z.grund, 'mistral');
  await db.schliessen();
});

test('Bekannte Geschäftskontakte: wer schon ans Geschäftspostfach schrieb, landet auch über Gmail im Geschäftlichen', async () => {
  const db = await DB.oeffnen();
  const info = await db.kontoSpeichern({ name: 'Info', adresse: 'info@muster.example', bereich: 'geschaeftlich', farbe: '#8b5cf6', imap_host: 'i', imap_port: 993, benutzer: 'x', passwort: null });
  const priv = await db.kontoSpeichern({ name: 'Privat', adresse: 'max@gmail.com', bereich: 'privat', farbe: '#34d399', imap_host: 'g', imap_port: 993, benutzer: 'y', passwort: null });
  const m = (id, von, betreff) => ({ messageId: `<b${id}@x>`, vonAdresse: von, an: 'x@y.example', betreff, datum: new Date(Date.now() - id * 600000), text: 'x' });
  await db.nachrichtSpeichern(info, 'INBOX', 1, 1, m(1, 'a.meier@verwaltung.example', 'Auftrag'));
  await db.nachrichtSpeichern(info, 'INBOX', 1, 2, m(2, 'mieter.huber@gmx.de', 'Heizung kalt'));
  await db.nachrichtSpeichern(priv, 'INBOX', 1, 3, m(3, 'b.schulz@verwaltung.example', 'Zähler'));
  await db.nachrichtSpeichern(priv, 'INBOX', 1, 4, m(4, 'mieter.huber@gmx.de', 'Nochmal Heizung'));
  await db.nachrichtSpeichern(priv, 'INBOX', 1, 5, m(5, 'tante@gmx.de', 'Weihnachten'));
  const privat = (await db.liste({ kontoId: priv })).map(x => x.betreff);
  assert.deepEqual(privat, ['Weihnachten'], 'im privaten Postfach bleibt nur Privates');
  const g = await db.liste({ kontoId: info });
  assert.deepEqual(g.map(x => x.betreff).sort(), ['Auftrag', 'Heizung kalt', 'Nochmal Heizung', 'Zähler']);
  assert.equal(g.find(x => x.betreff === 'Zähler').grund, 'bekannt');
  const k = (await db.konten()).find(x => x.id === priv); assert.equal(k.ungelesen, 1, 'Zahl am privaten Konto zählt nur Privates');
  await db.schliessen();
});

test('Regeln aus einordnung.txt: Domain, Adresse und Name, privat schlägt bekannte Geschäftskontakte', async () => {
  const db = await DB.oeffnen();
  const info = await db.kontoSpeichern({ name: 'Info', adresse: 'info@muster.example', bereich: 'geschaeftlich', farbe: '#8b5cf6', imap_host: 'i', imap_port: 993, benutzer: 'x', passwort: null });
  const priv = await db.kontoSpeichern({ name: 'Privat', adresse: 'max@gmail.com', bereich: 'privat', farbe: '#34d399', imap_host: 'g', imap_port: 993, benutzer: 'y', passwort: null });
  const m = (id, von, name, betreff) => ({ messageId: `<r${id}@x>`, vonAdresse: von, vonName: name, an: 'x@y.example', betreff, datum: new Date(Date.now() - id * 600000), text: 'x' });
  await db.nachrichtSpeichern(info, 'INBOX', 1, 1, m(1, 'noreply@github.com', 'GitHub', 'Team'));
  await db.nachrichtSpeichern(priv, 'INBOX', 1, 2, m(2, 'notifications@github.com', 'GitHub', 'Pull Request'));
  await db.nachrichtSpeichern(priv, 'INBOX', 1, 3, m(3, 'tk@firma.example', 'Tom Kutzscher', 'Hallo'));
  await db.nachrichtSpeichern(priv, 'INBOX', 1, 4, m(4, 'x@verwaltung.example', 'Hausverwaltung', 'Auftrag'));
  assert.equal(await db.regelnUebernehmen('privat: github.com\nprivat: Tom Kutzscher\ngeschäftlich: verwaltung.example\nunsinn'), 3);
  const p = (await db.liste({ kontoId: priv })).map(x => x.betreff).sort();
  assert.deepEqual(p, ['Hallo', 'Pull Request', 'Team'], 'GitHub bleibt privat, obwohl es auch ans Geschäftspostfach schrieb');
  assert.deepEqual((await db.liste({ kontoId: info })).map(x => x.betreff), ['Auftrag']);
  await db.schliessen();
});

test('Rechnung von Hand: Mail und künftige Mails des Absenders stehen im Rechnungskonto', async () => {
  const db = await DB.oeffnen();
  await db.kontoSpeichern({ name: 'Info', adresse: 'info@muster.example', bereich: 'geschaeftlich', farbe: '#8b5cf6', imap_host: 'i', imap_port: 993, benutzer: 'x', passwort: null });
  const re = await db.kontoSpeichern({ name: 'Rechnung', adresse: 'rechnung@muster.example', bereich: 'geschaeftlich', farbe: '#f2c94c', imap_host: 'i', imap_port: 993, benutzer: 'r', passwort: null });
  const priv = await db.kontoSpeichern({ name: 'Privat', adresse: 'max@gmail.com', bereich: 'privat', farbe: '#34d399', imap_host: 'g', imap_port: 993, benutzer: 'y', passwort: null });
  const m = (id, betreff) => ({ messageId: `<re${id}@x>`, vonAdresse: 'buchhaltung@lieferant.example', an: 'max@gmail.com', betreff, datum: new Date(Date.now() - id * 600000), text: 'x' });
  await db.nachrichtSpeichern(priv, 'INBOX', 1, 1, m(1, 'Rechnung 1'));
  const [x] = await db.liste({ kontoId: priv });
  await db.bereichHand(x.id, 'rechnung'); await db.geschaeftlichSetzen('buchhaltung@lieferant.example', 'rechnung');
  await db.nachrichtSpeichern(priv, 'INBOX', 1, 2, m(2, 'Rechnung 2'));
  assert.deepEqual((await db.liste({ kontoId: re })).map(y => y.betreff).sort(), ['Rechnung 1', 'Rechnung 2']);
  assert.deepEqual(await db.liste({ kontoId: priv }), []);
  await db.schliessen();
});

test('Doppelte: nur wirklich gleiche Mails, eine bleibt (die geschäftliche)', async () => {
  const db = await DB.oeffnen();
  const ge = await db.kontoSpeichern({ name: 'Info', adresse: 'info@muster.example', bereich: 'geschaeftlich', farbe: '#8b5cf6', imap_host: 'i', imap_port: 993, benutzer: 'x', passwort: null });
  const pr = await db.kontoSpeichern({ name: 'Privat', adresse: 'max@gmail.com', bereich: 'privat', farbe: '#34d399', imap_host: 'g', imap_port: 993, benutzer: 'y', passwort: null });
  const d = new Date('2026-12-20T10:00:00Z');
  const m = (id, text, plus = 0) => ({ messageId: `<d${id}@x>`, vonAdresse: 'verwalter@hv.example', an: 'x', betreff: 'Zählerstand', datum: new Date(d.getTime() + plus), text });
  await db.nachrichtSpeichern(ge, 'INBOX', 1, 1, m(1, 'Bitte  Zähler ablesen.'));
  await db.nachrichtSpeichern(pr, 'INBOX', 1, 1, m(2, 'Bitte Zähler ablesen.', 30000));
  await db.nachrichtSpeichern(pr, 'INBOX', 1, 2, m(3, 'Bitte auch den Keller prüfen.', 40000));
  await db.nachrichtSpeichern(pr, 'INBOX', 1, 3, m(4, 'Bitte Zähler ablesen.', 3600000));
  const weg = await db.doppelte();
  const alle = await db.liste({}); const id = (mid) => alle.find(x => x.betreff && true) && null;
  assert.equal(weg.length, 1);
  const n = await db.nachricht(weg[0]); assert.equal(n.message_id, '<d2@x>');
  await db.schliessen();
});

test('Doppelte: weitergeleitete Kopie zählt, andere Bestellnummer nicht', async () => {
  const db = await DB.oeffnen();
  const ge = await db.kontoSpeichern({ name: 'Info', adresse: 'info@muster.example', bereich: 'geschaeftlich', farbe: '#8b5cf6', imap_host: 'i', imap_port: 993, benutzer: 'x', passwort: null });
  const pr = await db.kontoSpeichern({ name: 'Privat', adresse: 'max@gmail.com', bereich: 'privat', farbe: '#34d399', imap_host: 'g', imap_port: 993, benutzer: 'y', passwort: null });
  const d = new Date('2026-12-20T10:00:00Z').getTime();
  const m = (id, text, betreff = 'Ausführung Ihrer Order') => ({ messageId: `<w${id}@x>`, vonAdresse: 'bank@bank.example', an: 'x', betreff, datum: new Date(d + id * 1000), text });
  await db.nachrichtSpeichern(ge, 'INBOX', 1, 1, m(1, 'Wir bestätigen die Ausführung der Order Nummer 4711 über 10 Stück.'));
  await db.nachrichtSpeichern(pr, 'INBOX', 1, 1, m(2, '---------- Weitergeleitete Nachricht ----------\nVon: bank\n\nWir bestätigen die Ausführung der Order Nummer 4711 über 10 Stück.'));
  await db.nachrichtSpeichern(pr, 'INBOX', 1, 2, m(3, 'Wir bestätigen die Ausführung der Order Nummer 4712 über 25 Stück.'));
  const weg = await db.doppelte();
  assert.equal(weg.length, 1); assert.equal((await db.nachricht(weg[0])).message_id, '<w2@x>');
  await db.schliessen();
});
