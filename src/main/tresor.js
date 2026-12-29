'use strict';
/* Postkontor – Tresor vor „Für Kontor“: ein eigenes Passwort, damit nichts aus Versehen an Kontor geht.
   Gespeichert wird nur ein Prüfwert (scrypt mit Salz), nie das Passwort selbst. Nach 5 Fehlversuchen 30 Sekunden Pause, danach immer länger, höchstens eine Stunde. Seit 1.10.0 vier Ziffern wie in Kontor. */
const crypto = require('node:crypto');

function pruefwert(pw, salz = crypto.randomBytes(16).toString('base64')) {
  const h = crypto.scryptSync(String(pw), Buffer.from(salz, 'base64'), 32, { N: 16384, r: 8, p: 1 }).toString('base64');
  return { salz, h };
}

function tresor(lesen, schreiben, jetzt = () => Date.now()) {
  /* Fehlversuche und Sperre liegen mit in den Einstellungen: Ein Neustart des Programms setzt sie nicht zurück */
  const g = (lesen() || {}).sperre || {};
  let fehler = Number(g.fehler) || 0, gesperrtBis = Math.min(Number(g.bis) || 0, jetzt() + 3600e3), stufe = Number(g.stufe) || 0;
  const merken = () => { const t = lesen(); if (t && t.h) schreiben({ ...t, sperre: fehler || stufe || gesperrtBis > jetzt() ? { fehler, bis: gesperrtBis, stufe } : undefined }); };
  const gesetzt = () => { const t = lesen(); return !!(t && t.salz && t.h); };
  function pruefen(pw) {
    if (!gesetzt()) return { ok: false, grund: 'kein-passwort' };
    if (jetzt() < gesperrtBis) return { ok: false, grund: 'gesperrt', sekunden: Math.ceil((gesperrtBis - jetzt()) / 1000) };
    const t = lesen(); const soll = Buffer.from(t.h, 'base64'); const ist = Buffer.from(pruefwert(pw, t.salz).h, 'base64');
    const ok = soll.length === ist.length && crypto.timingSafeEqual(soll, ist);
    if (ok) { if (fehler || stufe) { fehler = 0; stufe = 0; gesperrtBis = 0; merken(); } if (/^\d{4}$/.test(String(pw)) && !t.pin) schreiben({ ...lesen(), pin: true }); return { ok: true }; }
    fehler++; if (fehler >= 5) { fehler = 0; const s = Math.min(3600, 30 * 4 ** stufe++); gesperrtBis = jetzt() + s * 1000; merken(); return { ok: false, grund: 'gesperrt', sekunden: s }; }     // jede weitere Runde dauert viermal so lange
    merken(); return { ok: false, grund: 'falsch', rest: 5 - fehler };
  }
  function setzen(neu, alt) {
    neu = String(neu || '');
    if (neu.length < 4) throw new Error('Das Passwort braucht mindestens 4 Zeichen.');
    if (gesetzt() && !pruefen(alt).ok) throw new Error('Das bisherige Passwort stimmt nicht.');
    schreiben({ ...pruefwert(neu), pin: /^\d{4}$/.test(neu) }); return true;
  }
  const istPin = () => !!(lesen() || {}).pin;
  return { gesetzt, istPin, pruefen, setzen };
}

module.exports = { tresor, pruefwert };
