/* Baut die Mac-Fassung, auch unter Linux: node tools/mac-bauen.cjs [arm64|x64]
   Unterschrieben wird „ad hoc“ mit rcodesign (cargo install apple-codesign). Ohne Unterschrift startet auf Apple-Prozessoren gar nichts,
   mit ihr fragt macOS nur beim ersten Öffnen nach. Eine Beglaubigung durch Apple bräuchte ein bezahltes Entwicklerkonto. */
'use strict';
const { execFileSync } = require('node:child_process'); const fs = require('node:fs'), path = require('node:path');
const ROOT = path.resolve(__dirname, '..'), arch = process.argv[2] === 'x64' ? 'x64' : 'arm64', { version } = require(path.join(ROOT, 'package.json'));
const lauf = (c, a, cwd = ROOT) => execFileSync(c, a, { cwd, stdio: 'inherit' });
lauf('npx', ['electron-builder', '--mac', 'dir', '--' + arch, '-c.mac.identity=null']);
const dir = path.join(ROOT, 'release', arch === 'arm64' ? 'mac-arm64' : 'mac'), appPfad = path.join(dir, 'Postkontor.app');
const sign = process.env.RCODESIGN || 'rcodesign';
lauf(process.platform === 'darwin' ? 'codesign' : sign, process.platform === 'darwin' ? ['--force', '--deep', '--sign', '-', appPfad] : ['sign', appPfad]);
const out = path.join(ROOT, 'release', `Postkontor-${version}-${arch}.zip`); fs.rmSync(out, { force: true });
lauf('zip', ['-qry', out, 'Postkontor.app'], dir);
console.log('Mac:', out, '\nSHA-256:', require('node:crypto').createHash('sha256').update(fs.readFileSync(out)).digest('hex'));
