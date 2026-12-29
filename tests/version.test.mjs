/* Die Fußzeile im Programm muss zur Paketversion passen */
import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
test('Version in der Fußzeile stimmt mit package.json überein', () => {
  const v = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url))).version;
  assert.ok(fs.readFileSync(new URL('../src/renderer/index.html', import.meta.url), 'utf8').includes(`Postkontor ${v} · JK Soft`));
});
