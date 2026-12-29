'use strict';
/* Postkontor – hält den Schlüssel der Mail-Datenbank und zieht eine offene Datenbank einmalig in eine verschlüsselte um.
   Grundregel beim Umzug: Der offene Stand wird erst gelöscht, wenn der verschlüsselte vollständig verglichen und einmal geöffnet ist.
   Bricht es irgendwo ab, geht es beim nächsten Start vom letzten heilen Stand weiter. */
const fs = require('node:fs'), path = require('node:path');
const V = require('./verschluss');
const ALT = 'datenbank-offen-alt', NEU = 'datenbank-wird-verschluesselt';
const warte = (ms) => new Promise(r => setTimeout(r, ms));
/* Virenscanner halten unter Windows frische Dateien kurz fest */
async function umbenennen(a, b) { for (let i = 0; ; i++) { try { return fs.renameSync(a, b); } catch (e) { if (i >= 12 || !/EPERM|EACCES|EBUSY/.test(e.code)) throw e; await warte(250); } } }
const loeschen = (o) => fs.rmSync(o, { recursive: true, force: true, maxRetries: 8, retryDelay: 250 });

/* packen/auspacken: Schlüsselbund des Betriebssystems. code(): Notfallcode, wird bei Bedarf angelegt. fragen(): Notfallcode eintippen lassen */
function schloss({ packen, auspacken, verfuegbar, code, fragen, melde = () => {} }) {
  const datei = (o) => path.join(o, V.SCHLUESSELDATEI);
  const lesen = (o) => { let t; try { t = fs.readFileSync(datei(o), 'utf8'); } catch (e) { if (e.code === 'ENOENT') return null; throw e; } return JSON.parse(t); };
  function schreiben(o, k, c) {
    const tmp = datei(o) + '.neu', fd = fs.openSync(tmp, 'w');
    try { fs.writeSync(fd, JSON.stringify({ hinweis: 'Ohne diese Datei lassen sich die Mails in diesem Ordner nicht öffnen. Bitte immer mit sichern.', art: 'aes-256-xts', rechner: verfuegbar() ? packen(k.toString('base64')) : null, notfall: V.huelle(k, c) }, null, 2)); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
    fs.renameSync(tmp, datei(o));
  }
  async function holen(o) {
    const d = lesen(o); if (!d) return null;
    if (d.rechner) { try { const k = Buffer.from(auspacken(d.rechner), 'base64'); if (k.length === 64) return k; } catch {} }
    /* anderer Rechner oder neu aufgesetztes Windows */
    try { const k = V.enthuellen(d.notfall, code()); schreiben(o, k, code()); return k; } catch {}
    for (let falsch = false; ;) {
      const c = await fragen({ ordner: o, falsch }); if (!c) throw Object.assign(new Error('Ohne Notfallcode lassen sich diese Mails nicht öffnen.'), { code: 'SCHLUESSEL' });
      try { const k = V.enthuellen(d.notfall, c); schreiben(o, k, code(c)); return k; } catch { falsch = true; }
    }
  }
  const neu = (o) => { const k = V.neuerSchluessel(); fs.mkdirSync(o, { recursive: true }); schreiben(o, k, code()); const d = lesen(o); if (!V.enthuellen(d.notfall, code()).equals(k) || (d.rechner && !Buffer.from(auspacken(d.rechner), 'base64').equals(k))) throw new Error('Der Schlüssel ließ sich nicht sicher ablegen.'); return k; };

  /* Schlüssel für den Datenordner; null heißt: hier ist kein Schlüsselbund, es bleibt bei der offenen Datenbank */
  async function fuer(o) { return (await holen(o)) || (V.zustand(path.join(o, 'datenbank')) === 'zu' ? Promise.reject(Object.assign(new Error('Zu den verschlüsselten Mails fehlt die Datei „' + V.SCHLUESSELDATEI + '“.'), { code: 'SCHLUESSEL' })) : verfuegbar() ? neu(o) : null); }

  function reparieren(o) {
    const db = path.join(o, 'datenbank'), alt = path.join(o, ALT), n = path.join(o, NEU);
    if (V.zustand(db) === 'leer' && V.zustand(alt) === 'offen') {                 // mitten im Tausch ausgegangen
      if (fs.existsSync(db)) fs.rmdirSync(db); fs.renameSync(alt, db);
    }
    if (fs.existsSync(n)) loeschen(n);                                             // angefangener Umzug: neu beginnen
  }
  async function umziehen(o, k, pruefen) {
    const db = path.join(o, 'datenbank'), alt = path.join(o, ALT), n = path.join(o, NEU); reparieren(o);
    if (V.zustand(db) !== 'offen') { if (V.zustand(db) === 'zu' && fs.existsSync(alt)) { await pruefen(db, k); loeschen(alt); } return false; }
    let groesse = 0; const z = (p) => { for (const e of fs.readdirSync(p, { withFileTypes: true })) { const q = path.join(p, e.name); if (e.isDirectory()) z(q); else groesse += fs.statSync(q).size + 8192; } }; z(db);
    const f = fs.statfsSync(o); if (f.bavail * f.bsize < groesse * 1.1 + 50e6) throw new Error('Zum Verschlüsseln der Mails ist auf dem Laufwerk zu wenig Platz frei.');
    melde('beginn', groesse); const r = await V.uebertragen(db, n, k); await pruefen(n, k);
    await umbenennen(db, alt); try { await umbenennen(n, db); } catch (e) { await umbenennen(alt, db); throw e; }
    await pruefen(db, k); loeschen(alt); return r;
  }
  /* Ältere Stände, die noch offen daneben liegen (zum Beispiel vor einem Zurückholen), bekommen denselben Schlüssel */
  async function nebenan(o, k) {
    let n = 0; let l = []; try { l = fs.readdirSync(o); } catch { return 0; }
    for (const name of l) { const p = path.join(o, name); if (!/^datenbank-/.test(name) || name === ALT || name === NEU || V.zustand(p) !== 'offen') continue;
      const t = p + '.zu', a = p + '.offen'; loeschen(t); await V.uebertragen(p, t, k); await umbenennen(p, a); await umbenennen(t, p); loeschen(a); n++; }
    return n;
  }
  /* Neuer Notfallcode: Hülle erneuern */
  const codeGeaendert = async (o) => { const k = await holen(o); if (k) schreiben(o, k, code()); };
  return { fuer, umziehen, nebenan, codeGeaendert, lesen };
}
module.exports = { schloss, ALT, NEU };
