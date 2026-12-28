/* Baut das Windows-Setup: node tools/setup-bauen.cjs   (braucht makensis) */
'use strict';
const { execFileSync } = require('node:child_process');
const fs = require('node:fs'), path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const { version } = require(path.join(ROOT, 'package.json'));
const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const lauf = (c, a) => execFileSync(c, a, { cwd: ROOT, stdio: 'inherit', shell: /\.cmd$/i.test(c) });
lauf(npx, ['electron-builder', '--win', 'dir', '--x64']);
const src = path.join(ROOT, 'release', 'win-unpacked');
if (!fs.existsSync(path.join(src, 'Postkontor.exe'))) throw new Error('Postkontor.exe fehlt in ' + src);
const out = path.join(ROOT, 'release', `Postkontor-Setup-${version}.exe`);
lauf(process.env.MAKENSIS || 'makensis', ['-V2', '-DVERSION=' + version, '-DVERSION4=' + version + '.0', '-DSRC=' + src, '-DOUT=' + out, '-DICON=' + path.join(ROOT, 'build', 'icon.ico'), path.join(ROOT, 'build', 'installer.nsi')]);
const sha = require('node:crypto').createHash('sha256').update(fs.readFileSync(out)).digest('hex');
fs.writeFileSync(out + '.sha256', sha + '  ' + path.basename(out) + '\n');
console.log('Setup:', out, '\nSHA-256:', sha);
