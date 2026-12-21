'use strict';
/* Postkontor – Tresor vor „Für Kontor“: ein eigenes Passwort, damit nichts aus Versehen an Kontor geht.
   Gespeichert wird nur ein Prüfwert (scrypt mit Salz), nie das Passwort selbst. Nach 5 Fehlversuchen 30 Sekunden Pause. */
const crypto = require('node:crypto');

function pruefwert(pw, salz = crypto.randomBytes(16).toString('base64')) {
  const h = crypto.scryptSync(String(pw), Buffer.from(salz, 'base64'), 32, { N: 16384, r: 8, p: 1 }).toString('base64');
  return { salz, h };
}

function tresor(lesen, schreiben, jetzt = () => Date.now()) {
  let fehler = 0, gesperrtBis = 0;
  const gesetzt = () => { const t = lesen(); return !!(t && t.salz && t.h); };
  function pruefen(pw) {
    if (!gesetzt()) return { ok: false, grund: 'kein-passwort' };
    if (jetzt() < gesperrtBis) return { ok: false, grund: 'gesperrt', sekunden: Math.ceil((gesperrtBis - jetzt()) / 1000) };
    const t = lesen(); const soll = Buffer.from(t.h, 'base64'); const ist = Buffer.from(pruefwert(pw, t.salz).h, 'base64');
    const ok = soll.length === ist.length && crypto.timingSafeEqual(soll, ist);
    if (ok) { fehler = 0; return { ok: true }; }
    fehler++; if (fehler >= 5) { fehler = 0; gesperrtBis = jetzt() + 30000; return { ok: false, grund: 'gesperrt', sekunden: 30 }; }
    return { ok: false, grund: 'falsch', rest: 5 - fehler };
  }
  function setzen(neu, alt) {
    neu = String(neu || '');
    if (neu.length < 4) throw new Error('Das Passwort braucht mindestens 4 Zeichen.');
    if (gesetzt() && !pruefen(alt).ok) throw new Error('Das bisherige Passwort stimmt nicht.');
    schreiben(pruefwert(neu)); return true;
  }
  return { gesetzt, pruefen, setzen };
}

module.exports = { tresor, pruefwert };
