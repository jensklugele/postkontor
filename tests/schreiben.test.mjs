import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const S = require('../src/main/senden.js');
const KI = require('../src/main/ki.js');
const MailComposer = require('nodemailer/lib/mail-composer');
const konto = { name: 'Info', adresse: 'info@muster.example', signatur: 'Max Muster\nMusterbetrieb' };
const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

test('Formatierte Mail: fett, Farbe, eingefügtes Bild als cid, Signatur vor dem Zitat, Gefährliches raus', async () => {
  const html = `<b>Hallo</b> <span style="color:#6d28d9">lila</span><img src="data:image/png;base64,${PNG}" onerror="alert(1)"><script>alert(2)</script><a href="javascript:alert(3)">x</a><br><div class="pk-zitat">Am 1.1. schrieb A:<br>&gt; alt</div>`;
  const m = S.nachricht(konto, { an: 'kunde@hv.example', betreff: 'Test', text: 'Hallo lila\n\nAm 1.1. schrieb A:\n> alt', html });
  assert.match(m.html, /<b>Hallo<\/b>/); assert.match(m.html, /color:#6d28d9/);
  assert.doesNotMatch(m.html, /script|onerror|javascript:/i);
  assert.match(m.html, /src="cid:bild1\.\d+@postkontor"/);
  assert.ok(m.html.indexOf('pk-signatur') < m.html.indexOf('pk-zitat'), 'Signatur steht über dem Zitat');
  assert.equal(m.attachments.length, 1); assert.equal(m.attachments[0].contentType, 'image/png');
  assert.match(m.text, /-- \nMax Muster/);
  const roh = (await new MailComposer(m).compile().build()).toString();
  assert.match(roh, /multipart\/related/); assert.match(roh, /Content-Id: <bild1\./i);
});

test('Anhänge: Dateien gehen mit, nur Bild ohne Text ist erlaubt, über 24 MB wird abgelehnt', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'pk-an-')); const f = path.join(d, 'Angebot.pdf'); fs.writeFileSync(f, 'PDF');
  const m = S.nachricht(konto, { an: 'a@b.example', betreff: 'Anhang', text: '', anhaenge: [{ pfad: f, name: 'Angebot.pdf', groesse: 3 }] });
  assert.deepEqual(m.attachments.map(a => a.filename), ['Angebot.pdf']);
  assert.throws(() => S.nachricht(konto, { an: 'a@b.example', betreff: 'x', text: 'x', anhaenge: [{ pfad: f, name: 'gross.zip', groesse: 30 * 1048576 }] }), /25 MB/);
  assert.throws(() => S.nachricht(konto, { an: 'a@b.example', betreff: 'x', text: '' }), /leer/);
  const nurText = S.nachricht(konto, { an: 'a@b.example', betreff: 'x', text: 'Hallo' });
  assert.equal(nurText.html, undefined, 'ohne Formatierung bleibt es eine reine Textmail'); assert.equal(nurText.attachments, undefined);
});

test('Mistral-Schreibhilfe: Aufgabe und Regeln im Auftrag, Antwort wird gesäubert', () => {
  const n = KI.schreibNachrichten({ art: 'kuerzer', text: 'lang lang', betreff: 'B' }, 'Hausmeister');
  assert.match(n[0].content, /kürzer/); assert.match(n[0].content, /Ich-Form/); assert.match(n[0].content, /Dankesfloskeln/);
  assert.match(n[1].content, /Betreff: B/);
  assert.equal(KI.schreibSaeubern('Hier ist die überarbeitete Fassung:\nHallo – morgen — gerne'), 'Hallo, morgen, gerne');
});
