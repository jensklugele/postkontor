'use strict';
/* Kontakte aus Thunderbird übernehmen – liest nur die Adressbuch-Dateien auf diesem Rechner.
   Nichts verlässt den Rechner, Thunderbird selbst wird nicht verändert. */
const fs = require('node:fs');
const path = require('node:path');

function profilOrdner() {
  const basis = process.env.APPDATA ? path.join(process.env.APPDATA, 'Thunderbird', 'Profiles')
    : process.platform === 'darwin' ? path.join(require('node:os').homedir(), 'Library', 'Thunderbird', 'Profiles')
      : path.join(require('node:os').homedir(), '.thunderbird');
  try { return fs.readdirSync(basis).map(n => path.join(basis, n)).filter(p => fs.statSync(p).isDirectory()); } catch { return []; }
}

/* Adressbuch-Dateien: abook.sqlite (Persönliches Adressbuch) und abook-*.sqlite (weitere) */
function adressbuecher(ordner = profilOrdner()) {
  const dateien = [];
  for (const p of ordner) { let l = []; try { l = fs.readdirSync(p); } catch { continue; } for (const n of l) if (/^abook(-\d+)?\.sqlite$/i.test(n)) dateien.push(path.join(p, n)); }
  return dateien;
}

/* vCard-Felder (Thunderbird 102+ speichert Karten als _vCard) */
function ausVcard(v) {
  const z = String(v || '').replace(/\r?\n[ \t]/g, '').split(/\r?\n/);
  const feld = (n) => z.filter(l => new RegExp('^(item\\d+\\.)?' + n + '[;:]', 'i').test(l)).map(l => l.slice(l.indexOf(':') + 1).trim());
  const ent = (s) => s.replace(/\\([,;\\])/g, '$1').replace(/\\n/gi, ' ');
  const n = feld('N')[0]; const nTeile = n ? n.split(';') : [];
  const name = ent(feld('FN')[0] || [nTeile[1], nTeile[0]].filter(Boolean).join(' '));
  return { name, adressen: feld('EMAIL').map(ent), firma: ent((feld('ORG')[0] || '').split(';')[0]), telefon: ent(feld('TEL')[0] || '') };
}

async function lesen(dateien = adressbuecher()) {
  const initSqlJs = require('sql.js');
  const SQL = await initSqlJs({ locateFile: (f) => path.join(path.dirname(require.resolve('sql.js')), f) });
  const karten = new Map();
  for (const datei of dateien) {
    let db; try { db = new SQL.Database(fs.readFileSync(datei)); } catch { continue; }
    try {
      const r = db.exec('select card, name, value from properties');
      for (const [card, name, value] of (r[0] ? r[0].values : [])) {
        const k = karten.get(datei + card) || {}; k[name] = value; karten.set(datei + card, k);
      }
    } catch { /* keine Kartentabelle */ } finally { db.close(); }
  }
  const aus = new Map();
  for (const k of karten.values()) {
    const v = k._vCard ? ausVcard(k._vCard) : { name: '', adressen: [], firma: '', telefon: '' };
    const name = (v.name || k.DisplayName || [k.FirstName, k.LastName].filter(Boolean).join(' ') || '').trim();
    const adressen = [...v.adressen, k.PrimaryEmail, k.SecondEmail].map(a => String(a || '').trim().toLowerCase()).filter(a => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(a));
    for (const adresse of new Set(adressen)) if (!aus.has(adresse)) aus.set(adresse, { adresse, name, firma: (v.firma || k.Company || '').trim(), telefon: (v.telefon || k.WorkPhone || k.CellularNumber || k.HomePhone || '').trim() });
  }
  return [...aus.values()];
}

module.exports = { profilOrdner, adressbuecher, ausVcard, lesen };
