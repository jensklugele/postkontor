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
