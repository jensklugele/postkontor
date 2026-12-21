import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
process.env.POSTKONTOR_TEST_OHNE_TLS = '1';
const hoodiecrow = require('hoodiecrow-imap');
const DB = require('../src/main/datenbank.js');
const POST = require('../src/main/abholen.js');
const A = require('../src/main/aktionen.js');
const roh = (id, betreff) => `From: a@hv.example\r\nTo: info@muster.example\r\nSubject: ${betreff}\r\nMessage-ID: <${id}@x>\r\nDate: Mon, 21 Dec 2026 10:00:00 +0100\r\n\r\nHallo ${betreff}`;

test('Ordnerliste wird geordnet: Posteingang zuerst, Sonderordner, dann eigene; Gmail-Sammelordner fallen weg', () => {
  const l = [{ path: 'Spanien', name: 'Spanien', flags: new Set() }, { path: 'INBOX', name: 'INBOX', flags: new Set() },
    { path: 'Gesendete Objekte', name: 'Gesendete Objekte', flags: new Set() }, { path: '[Gmail]', name: '[Gmail]', flags: new Set(['\\Noselect']) },
    { path: '[Gmail]/Alle Nachrichten', name: 'Alle Nachrichten', parentPath: '[Gmail]', specialUse: '\\All', flags: new Set() },
    { path: 'Archiv/2025', name: '2025', parentPath: 'Archiv', delimiter: '/', flags: new Set() }, { path: 'Archiv', name: 'Archiv', flags: new Set() }];
  const o = POST.ordnerAufbereiten(l);
  assert.deepEqual(o.map(x => [x.pfad, x.art]), [['INBOX', 'eingang'], ['Gesendete Objekte', 'gesendet'], ['Archiv', 'archiv'], ['Archiv/2025', 'eigen'], ['Spanien', 'eigen']]);
  assert.equal(o[0].name, 'Posteingang');
  assert.equal(o[3].ebene, 1);
});

test('Alle Ordner werden abgeholt; Verschieben gilt auf dem Server und sofort in Postkontor; Suche geht über alle Ordner', async () => {
  const server = hoodiecrow({ secureConnection: false, storage: {
    INBOX: { messages: [{ raw: roh(1, 'Rohrbruch') }, { raw: roh(2, 'Laub') }] },
    '': { separator: '/', folders: {
      'Gesendet': { 'special-use': '\\Sent', messages: [{ raw: roh(3, 'Angebot gesendet'), flags: ['\\Seen'] }] },
      'Wohnungskauf': { messages: [{ raw: roh(4, 'Notartermin'), flags: ['\\Seen'] }] } } } } });
  await new Promise(r => server.listen(11435, r));
  try {
    const db = await DB.oeffnen();
    const k = await db.kontoMitPasswort(await db.kontoSpeichern({ name: 'Info', adresse: 'info@muster.example', bereich: 'geschaeftlich', farbe: '#8b5cf6', imap_host: 'localhost', imap_port: 11435, benutzer: 'testuser', passwort: 'x' }));
    const r = await POST.abholen(db, k, 'testpass');
    assert.equal(r.fehler, null); assert.equal(r.neu, 4);
    const ordner = await db.ordnerListe();
    assert.deepEqual(ordner.map(o => [o.pfad, o.anzahl]), [['INBOX', 2], ['Gesendet', 1], ['Wohnungskauf', 1]]);
    assert.deepEqual((await db.liste()).map(m => m.betreff).sort(), ['Laub', 'Rohrbruch'], 'Startansicht = Posteingang');
    assert.deepEqual((await db.liste({ ordner: { kontoId: k.id, pfad: 'Wohnungskauf' } })).map(m => m.betreff), ['Notartermin']);
    assert.deepEqual((await db.liste({ suche: 'Notar' })).map(m => m.betreff), ['Notartermin'], 'Suche ohne Ordner findet in allen Ordnern');
    /* Verschieben aus dem Posteingang in einen eigenen Ordner */
    const laub = (await db.liste()).find(m => m.betreff === 'Laub');
    const fo = (await db.fundorte(laub.id)).map(f => ({ ...f, konto: k, passwort: 'testpass' }));
    const erg = await A.ausfuehren(POST.verbindung, fo, 'verschieben', 'Wohnungskauf');
    assert.deepEqual(erg.fehler, []);
    await db.ablegen(laub.id, null, erg.ok);
    assert.deepEqual((await db.liste()).map(m => m.betreff), ['Rohrbruch']);
    /* Mit UIDPLUS (z. B. IONOS) steht die Mail sofort im Zielordner, sonst spätestens nach dem nächsten Abholen */
    const sofort = (await db.liste({ ordner: { kontoId: k.id, pfad: 'Wohnungskauf' } })).map(m => m.betreff).sort();
    assert.ok(['Laub,Notartermin', 'Notartermin'].includes(sofort.join(',')));
    await assert.rejects(async () => { const x = await A.ausfuehren(POST.verbindung, (await db.fundorte((await db.liste())[0].id)).map(f => ({ ...f, konto: k, passwort: 'testpass' })), 'verschieben', 'Gibtsnicht'); if (x.fehler.length) throw new Error(x.fehler[0]); }, /gibt es im Postfach/);
    /* Erneutes Abholen: nichts doppelt, Server und Postkontor stimmen überein */
    const r2 = await POST.abholen(db, k, 'testpass');
    assert.equal(r2.neu, 0);
    assert.deepEqual((await db.ordnerListe()).map(o => [o.pfad, o.anzahl]), [['INBOX', 1], ['Gesendet', 1], ['Wohnungskauf', 2]]);
    /* Auf dem Server (z. B. im Webmail) gelöscht: verschwindet beim nächsten Abholen auch hier */
    const c = POST.verbindung(k, 'testpass'); await c.connect();
    const lock = await c.getMailboxLock('INBOX'); await c.messageDelete('1:*'); lock.release(); await c.logout();
    await POST.abholen(db, k, 'testpass');
    assert.deepEqual((await db.liste()).map(m => m.betreff), []);
    assert.equal((await db.zahlen()).ungelesen, 0);
    await db.schliessen();
  } finally { await new Promise(r => server.close(r)); }
});

test('Gmail-Labels: bekannte Mails nur verknüpfen, Wichtig und Alle Nachrichten auslassen', async () => {
  const { createRequire } = await import('node:module'); const req = createRequire(import.meta.url);
  const DB = req('../src/main/datenbank.js'); const A = req('../src/main/abholen.js');
  const o = (path, extra = {}) => ({ path, name: path.split('/').pop(), delimiter: '/', flags: new Set(), parentPath: path.includes('/') ? path.split('/').slice(0, -1).join('/') : '', ...extra });
  const liste = A.ordnerAufbereiten([o('INBOX'), o('[Gmail]/Wichtig'), o('[Gmail]/Alle Nachrichten'), o('[Gmail]/Markiert'), o('Spanien'), o('Spanien/Ecolex Steuerberater')]);
  assert.deepEqual(liste.map(x => x.pfad), ['INBOX', 'Spanien', 'Spanien/Ecolex Steuerberater']);
  const db = await DB.oeffnen();
  const k = await db.kontoSpeichern({ name: 'Privat', adresse: 'max@gmail.example', bereich: 'privat', farbe: '#34d399', imap_host: 'g', imap_port: 993, benutzer: 'y', passwort: null });
  await db.nachrichtSpeichern(k, 'INBOX', 1, 10, { messageId: '<Abc@x>', vonAdresse: 'a@b.example', betreff: 'Steuer Spanien', datum: new Date(), text: 'x' });
  assert.equal(await db.fundortWennBekannt(k, 'Spanien/Ecolex Steuerberater', 7, 3, '<ABC@x>'), true);
  assert.equal(await db.fundortWennBekannt(k, 'Spanien/Ecolex Steuerberater', 7, 3, '<ABC@x>'), true, 'zweites Mal ohne Fehler');
  assert.equal(await db.fundortWennBekannt(k, 'Spanien', 7, 4, '<neu@x>'), false);
  const im = await db.liste({ ordner: { kontoId: k, pfad: 'Spanien/Ecolex Steuerberater' } });
  assert.deepEqual(im.map(x => x.betreff), ['Steuer Spanien']);
  await db.schliessen();
});
