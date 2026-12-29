import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { tresor } = require('../src/main/tresor.js');

test('Tresor: Passwort festlegen, prüfen, ändern, Sperre nach 5 Fehlversuchen; gespeichert wird nur ein Prüfwert', () => {
  let ablage = null, zeit = 1000;
  const t = tresor(() => ablage, (v) => { ablage = v; }, () => zeit);
  assert.equal(t.gesetzt(), false);
  assert.deepEqual(t.pruefen('x'), { ok: false, grund: 'kein-passwort' });
  assert.throws(() => t.setzen('123'), /mindestens 4/);
  t.setzen('Geheim-2026');
  assert.equal(JSON.stringify(ablage).includes('Geheim'), false, 'Passwort darf nicht im Klartext liegen');
  assert.deepEqual(t.pruefen('Geheim-2026'), { ok: true });
  assert.throws(() => t.setzen('Neu-1234', 'falsch'), /bisherige Passwort/);
  t.setzen('Neu-1234', 'Geheim-2026');
  assert.equal(t.pruefen('Geheim-2026').ok, false);
  for (let i = 0; i < 2; i++) t.pruefen('nein');   // zusammen mit dem alten Passwort eben: 3 Fehlversuche
  assert.equal(t.pruefen('nein').grund, 'falsch');
  assert.equal(t.pruefen('nein').grund, 'gesperrt');
  assert.equal(t.pruefen('Neu-1234').grund, 'gesperrt', 'auch das richtige Passwort wartet die Sperre ab');
  zeit += 31000;
  assert.deepEqual(t.pruefen('Neu-1234'), { ok: true });
});

test('Tresor: vier Ziffern gelten als PIN, ein altes Passwort noch nicht', () => {
  let ablage = null, zeit = 0; const t = tresor(() => ablage, (v) => { ablage = v; }, () => zeit);
  t.setzen('altescode9'); assert.equal(t.istPin(), false); assert.equal(t.pruefen('altescode9').ok, true);
  t.setzen('2468', 'altescode9'); assert.equal(t.istPin(), true); assert.equal(t.pruefen('2468').ok, true);
});
test('Tresor: jede weitere Sperrrunde dauert länger, höchstens eine Stunde', () => {
  let ablage = null, zeit = 1000; const t = tresor(() => ablage, (v) => { ablage = v; }, () => zeit); t.setzen('2468'); const s = [];
  for (let r = 0; r < 6; r++) { let e; for (let i = 0; i < 5; i++) e = t.pruefen('0000'); assert.equal(e.grund, 'gesperrt'); s.push(e.sekunden); zeit += e.sekunden * 1000 + 1; }
  assert.deepEqual(s, [30, 120, 480, 1920, 3600, 3600]);
});
