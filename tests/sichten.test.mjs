import { test } from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module';
const DB = createRequire(import.meta.url)('../src/main/datenbank.js');
test('Ordner links: Gesendet, Entwürfe, Markiert, Zurückgestellt über alle Postfächer, Bereich filtert mit', async () => {
  const db = await DB.oeffnen(), konto = (name, bereich) => db.kontoSpeichern({ name, adresse: name + '@x.example', bereich, farbe: '#fff', imap_host: 'h', imap_port: 993, benutzer: 'y', passwort: null });
  const g = await konto('info', 'geschaeftlich'), p = await konto('max', 'privat'); let uid = 0;
  const mail = async (k, ordner, betreff, von) => { await db.nachrichtSpeichern(k, ordner, 1, ++uid, { messageId: `<${uid}@t>`, vonAdresse: von || `a${uid}@fremd${uid}.example`, betreff, datum: new Date(Date.now() - 864e5 + uid * 1000), text: betreff }); };
  for (const k of [g, p]) await db.ordnerSpeichern(k, [['INBOX', 'eingang'], ['Sent', 'gesendet'], ['Drafts', 'entwuerfe'], ['Trash', 'papierkorb']].map(([pfad, art], i) => ({ pfad, name: pfad, art, eltern: '', ebene: 0, reihenfolge: i })));
  await mail(g, 'INBOX', 'Eins'); await mail(g, 'INBOX', 'Zwei'); await mail(g, 'Sent', 'Raus geschäftlich', 'info@x.example'); await mail(p, 'Sent', 'Raus privat', 'max@x.example'); await mail(p, 'Drafts', 'Halb fertig', 'max@x.example'); await mail(p, 'Trash', 'Müll');
  const B = async (f) => (await db.liste(f)).map(m => m.betreff).sort();
  assert.deepEqual(await B({}), ['Eins', 'Zwei']); assert.deepEqual(await B({ sicht: 'gesendet' }), ['Raus geschäftlich', 'Raus privat']);
  assert.deepEqual(await B({ sicht: 'gesendet', bereich: 'privat' }), ['Raus privat']); assert.deepEqual(await B({ sicht: 'entwuerfe' }), ['Halb fertig']); assert.deepEqual(await B({ sicht: 'papierkorb' }), ['Müll']);
  assert.deepEqual(await B({ sicht: "x'; drop table konten" }), ['Eins', 'Zwei'], 'Unbekanntes zeigt den Posteingang');
  const eins = (await db.liste({})).find(m => m.betreff === 'Eins'); await db.markieren(eins.id, true); assert.deepEqual(await B({ sicht: 'markiert' }), ['Eins']);
  const vorher = Date.now(); await db.zurueckstellen(eins.id, new Date(Date.now() + 1200)); assert.deepEqual(await B({}), ['Zwei']); assert.deepEqual(await B({ sicht: 'zurueck' }), ['Eins']);
  assert.deepEqual(await db.sichten(), { eingang: 1, markiert: 1, offen: 0, zurueck: 1 }); assert.deepEqual(await B({ suche: 'eins' }), ['Eins'], 'die Suche findet auch Zurückgestelltes');
  await new Promise(r => setTimeout(r, 1500)); assert.equal((await db.liste({}))[0].betreff, 'Eins', 'kommt oben wieder herein'); assert.equal(await db.wiederDa(vorher), 1); assert.equal((await db.sichten()).eingang, 2);
  await assert.rejects(db.zurueckstellen(eins.id, new Date(Date.now() - 9e6)), /vorbei/); await db.zurueckstellen(eins.id, null); await db.schliessen();
});
