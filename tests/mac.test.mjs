import { test } from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module'; import fs from 'node:fs';
const M = createRequire(import.meta.url)('../src/main/menueleiste.js');
test('Windows und Linux behalten das Fenster ohne Menüleiste', () => { assert.equal(M.vorlage('win32'), null); assert.equal(M.vorlage('linux'), null); assert.equal(M.rahmen('win32').titleBarOverlay.height, 52); });
test('Mac: Menüleiste mit Kopieren, Einsetzen, Beenden, Einstellungen und Fenster', () => {
  const v = M.vorlage('darwin'); const rollen = v.flatMap(m => m.submenu.map(p => p.role)); for (const r of ['copy', 'paste', 'cut', 'selectAll', 'quit', 'minimize', 'close', 'hide']) assert.ok(rollen.includes(r), r);
  assert.ok(v[0].submenu.some(p => p.accelerator === 'Cmd+,')); });
test('Mac: Ampelknöpfe statt Windows-Knöpfe', () => { const r = M.rahmen('darwin'); assert.equal(r.titleBarStyle, 'hiddenInset'); assert.ok(r.trafficLightPosition); assert.ok(!r.titleBarOverlay); });
test('Menübefehle kommen an', () => { const an = []; const v = M.vorlage('darwin', { tu: w => an.push(w) }); v.forEach(m => m.submenu.forEach(p => p.click && p.click())); assert.deepEqual(an.sort(), ['abholen', 'einstellungen', 'hilfe', 'neu', 'sperren', 'start']); });
test('Ollama wird je System am richtigen Ort gesucht', () => { assert.match(M.ollamaOrte('win32', { LOCALAPPDATA: 'C:\\L' })[0], /^C:\\L\\Programs\\Ollama\\ollama\.exe$/); assert.ok(M.ollamaOrte('darwin', {}, '/Users/x').some(o => o.startsWith('/Applications/Ollama.app'))); });
test('Paket für den Mac: Symbol und beide Prozessoren', () => { const b = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url))).build; assert.deepEqual(b.mac.target[0].arch, ['x64', 'arm64']); assert.ok(fs.statSync(new URL('../' + b.mac.icon, import.meta.url)).size > 20000); });
