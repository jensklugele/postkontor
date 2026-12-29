/* Baut die aus Kontor übernommenen Teile (src/teile) zu einfachen Skripten für die Oberfläche. Aufruf: node tools/teile-bauen.mjs */
import { createRequire } from 'node:module'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const wo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url);
let esbuild; esbuild = require('esbuild');
const T = { 'gaeste.js': 'schoner/gaeste-kontor.js', ...(process.argv.includes('--alle') ? { 'kontor.js': 'kontor-teile.js' } : {}) };
for (const [ein, aus] of Object.entries(T)) { await esbuild.build({ entryPoints: [path.join(wo, 'src/teile', ein)], outfile: path.join(wo, 'src/renderer', aus), bundle: true, format: 'iife', target: 'chrome140', charset: 'utf8', legalComments: 'none', banner: { js: '/* Erzeugt aus src/teile mit tools/teile-bauen.mjs. Bitte dort ändern. */' } }); console.log(aus); }
