// Jahresuhr „In Time“: zählt rechts neben „Kundenkonto“ das laufende Jahr rückwärts bis null. Die Darstellung wechselt jeden Monat.
// Ein Klick zeigt, wohin das Jahr geht. Streift die Lichtschlange darüber, wird aus „In Time“ kurz „Deine Zeit läuft ab“. Bei null kommt jahreswechsel.js.
const verhext = () => false;
const KEY = 'pk-jahresuhr', GEZEIGT = 'pk-jahreswechsel';
const lies = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch (e) { return d; } }, merke = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* ohne Speicher */ } };
export const ANZEIGEN = [['aus', 'Aus'], ['wechsel', 'Jeden Monat anders'], ['sekunden', 'Nur Sekunden'], ['uhr', 'Wochen bis Sekunden']];
export const FARBEN = [['lila', 'Lila', '#bda4ff'], ['gruen', 'Grün', '#6ff7b0'], ['gold', 'Gold', '#f7cf7a'], ['eis', 'Eisblau', '#9fdcff'], ['rose', 'Rosé', '#ffb0cf'], ['weiss', 'Weiß', '#efeaf8']];
export const uhrFarbe = () => { const w = lies(KEY + '-farbe', 'lila'); return FARBEN.some(([a]) => a === w) ? w : 'lila'; };
export function farbeSetzen(w) { merke(KEY + '-farbe', w); anwenden(); }
export const uhrWahl = () => { const w = lies(KEY, 'wechsel'); return ANZEIGEN.some(([a]) => a === w) ? w : 'wechsel'; };

/* ---------- Reine Rechnung ---------- */
export const jahresende = d => new Date(d.getFullYear() + 1, 0, 1);
/* Kalendertage statt fester 24 Stunden, damit die Umstellung auf Sommer- und Winterzeit nicht stört */
export function rest(d) {
  const ende = jahresende(d), s = Math.max(0, Math.ceil((ende - d) / 1000)), tage = Math.round((Date.UTC(ende.getFullYear(), 0, 1) - Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5);
  const heute = 86400 - (d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds()); return { s, tage: tage - 1 + Math.floor(heute / 86400), h: Math.floor(heute % 86400 / 3600), m: Math.floor(heute % 3600 / 60), sek: heute % 60 };
}
const zz = (n, l = 2) => String(n).padStart(l, '0');
export function zeichen(d, wahl = 'wechsel') {
  const r = rest(d), art = wahl === 'wechsel' ? ['uhr', 'sekunden', 'tage'][(d.getMonth() + 1) % 3] : wahl;
  return art === 'sekunden' ? zz(r.s, 8) : art === 'tage' ? [zz(r.tage, 3), zz(r.h), zz(r.m), zz(r.sek)].join('·') : [zz(Math.floor(r.tage / 7)), r.tage % 7, zz(r.h), zz(r.m), zz(r.sek)].join('·');
}
/* Aufteilung des Jahres in Sekunden: im Kontor gearbeitet, übrige vergangene Zeit, noch übrig */
export function aufteilung(d, arbeit = 0) { const ganz = (jahresende(d) - new Date(d.getFullYear(), 0, 1)) / 1000, uebrig = rest(d).s, weg = ganz - uebrig, a = Math.max(0, Math.min(weg, arbeit)); return { ganz, arbeit: a, frei: weg - a, uebrig }; }

/* ---------- Eigene Leuchtziffern mit runden Enden ---------- */
const ZIFFER = ['M5 1C8 1 9 3.6 9 8S8 15 5 15 1 12.4 1 8 2 1 5 1Z', 'M2.6 3.6 6 1V15', 'M1.3 4.4C1.5 2.2 3 1 5 1S8.7 2.4 8.7 4.7C8.7 8.2 1.4 10.8 1.2 15H9', 'M1.5 1H8.6L4.7 6.3C7.4 6.2 9 8 9 10.6S7.3 15 4.9 15 1.4 13.8 1 12', 'M6.9 15V1L1 10.8H9.2', 'M8.4 1H2.4L1.8 7.1C2.6 6.3 3.8 5.9 5 5.9 7.4 5.9 9 7.6 9 10.3S7.3 15 4.8 15C3 15 1.6 14.2 1 12.6',
  'M8.3 2.6C7.5 1.5 6.4 1 5.3 1 2.5 1 1 4 1 9 1 12.8 2.6 15 5 15S9 13 9 10.4 7.4 6 5 6 1 7.8 1 10.2', 'M1 1H9L4 15', 'M5 7.4C3 7.4 1.7 6 1.7 4.2S3 1 5 1 8.3 2.4 8.3 4.2 7 7.4 5 7.4C2.6 7.4 1 9 1 11.2S2.6 15 5 15 9 13.4 9 11.2 7.4 7.4 5 7.4Z', 'M1.7 13.4C2.5 14.5 3.6 15 4.7 15 7.5 15 9 12 9 7 9 3.2 7.4 1 5 1S1 3 1 5.6 2.6 10 5 10 9 8.2 9 5.8'];
function bauen(text) { let x = 0; const teile = [...text].map(c => { const p = c === '·' ? `<circle cx="${x + 2.6}" cy="8" r="1.1"/>` : `<path transform="translate(${x} 0)" d="${ZIFFER[c]}"/>`; x += c === '·' ? 7.2 : 13; return p; }).join(''); return { teile, breit: x - 3 }; }

let U = null;
export function jahresuhrAnbringen() {
  if (U) return; const k = document.createElement('button'); k.type = 'button'; k.id = 'jahresuhr'; k.className = 'jahresuhr'; k.setAttribute('aria-haspopup', 'dialog'); k.setAttribute('aria-expanded', 'false');
  k.innerHTML = '<span class="ju-name" aria-hidden="true"><i>In Time</i><i lang="de">Deine Zeit läuft ab</i></span><svg aria-hidden="true" focusable="false"></svg><span class="ju-strich" aria-hidden="true"><i></i><i></i><i></i></span>'; (document.getElementById('pk-uhr') ? document.getElementById('pk-uhr').before(k) : document.body.append(k));
  U = { k, svg: k.querySelector('svg'), alt: '', jahr: new Date().getFullYear(), arbeit: 0, tafel: null, takt: 0 };
  k.onclick = () => (U.tafel ? zu() : auf());
  addEventListener('kontor:schlange-uhr', () => { if (U.deutsch) return; U.deutsch = true; k.classList.add('deutsch'); setTimeout(() => { U.deutsch = false; k.classList.remove('deutsch'); }, 4500); });
  addEventListener('kontor:verhext', () => { if (uhrWahl() !== 'aus') { clearTimeout(U.takt); ticken(); } });
  document.addEventListener('pointerdown', e => { if (U.tafel && !U.tafel.contains(e.target) && !k.contains(e.target)) zu(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && U.tafel) { zu(); k.focus(); } });
  anwenden(); arbeitHolen(); setInterval(arbeitHolen, 600000); nachholen();
}
export function uhrSetzen(w) { merke(KEY, w); anwenden(); }
function anwenden() { if (!U) return; const an = uhrWahl() !== 'aus'; U.k.hidden = !an; document.documentElement.style.setProperty('--ju', FARBEN.find(([a]) => a === uhrFarbe())[2]); clearTimeout(U.takt); if (an) { U.alt = ''; U.jahr = new Date().getFullYear(); ticken(); } else zu(); }
function ticken() {
  const d = new Date(); if (verhext()) U.hex = U.hex || Date.now(); else U.hex = 0;
  const t = zeichen(U.hex ? new Date(d - Math.min((Date.now() - U.hex) * 900, d - new Date(d.getFullYear(), 0, 1))) : d, uhrWahl());   // verhext: die Zeit kommt zurück, der Zähler wächst
  if (t !== U.alt) { const { teile, breit } = bauen(t); if (t.length !== U.alt.length) { U.svg.setAttribute('viewBox', `-1 -1 ${breit + 2} 18`); U.svg.style.width = ((breit + 2) * .84).toFixed(1) + 'px'; } U.svg.innerHTML = teile; }
  if (!U.alt || d.getSeconds() === 0) { const s = `Jahresuhr: noch ${rest(d).tage} Tage im Jahr ${d.getFullYear()}. Klick zeigt, wohin die Zeit geht.`; U.k.title = s; U.k.setAttribute('aria-label', s); striche(d); }
  U.alt = t; if (U.tafel) zahlen(d);
  if (d.getFullYear() !== U.jahr) { U.jahr = d.getFullYear(); U.arbeit = 0; feiern(U.jahr); }
  U.takt = setTimeout(ticken, U.hex ? 90 : 1003 - new Date().getMilliseconds());
}
function arbeitHolen() { striche(new Date()); }
function striche(d) { const a = aufteilung(d, U.arbeit), s = U.k.querySelectorAll('.ju-strich i'); [a.arbeit, a.frei, a.uebrig].forEach((x, i) => { s[i].style.flexGrow = x / a.ganz; }); }

/* ---------- Tafel: wohin das Jahr geht ---------- */
const h = s => (s / 3600).toLocaleString('de-DE', { maximumFractionDigits: s < 36000 ? 1 : 0 }) + ' h', pz = x => (x * 100).toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' %';
function auf() {
  const t = document.createElement('div'); t.className = 'ju-tafel'; t.setAttribute('role', 'dialog'); t.setAttribute('aria-label', 'Wohin das Jahr geht');
  const zeile = (k, titel, text) => `<li class="${k}"><b>${titel}</b><span data-w="${k}"></span><i><u data-b="${k}"></u></i><small>${text}</small></li>`;
  t.innerHTML = `<div class="satz-kopf"><h2>In Time</h2><button type="button" class="knopf klein" data-zu aria-label="Schließen">✕</button></div><p class="blass">Deine Zeit läuft ab. Lebenszeit im Jahr <span data-w="jahr"></span>: <span data-w="ganz"></span>.</p>
    <ul>${zeile('frei', 'Schon vergangen', 'was dieses Jahr hinter dir liegt')}${zeile('uebrig', 'Noch übrig', 'gehört ganz dir')}</ul>`;
  document.body.append(t); U.tafel = t; U.k.setAttribute('aria-expanded', 'true'); const r = U.k.getBoundingClientRect(); t.style.top = Math.round(r.bottom + 8) + 'px'; t.style.left = Math.round(Math.max(12, Math.min(innerWidth - t.offsetWidth - 12, r.right - t.offsetWidth))) + 'px';
  t.querySelector('[data-zu]').onclick = () => { zu(); U.k.focus(); }; zahlen(new Date()); t.querySelector('[data-zu]').focus(); arbeitHolen();
}
function zahlen(d) { const a = aufteilung(d, U.arbeit), q = s => U.tafel.querySelector(s); q('[data-w=jahr]').textContent = d.getFullYear(); q('[data-w=ganz]').textContent = h(a.ganz); for (const k of ['frei', 'uebrig']) { q(`[data-w=${k}]`).textContent = h(a[k]) + ' · ' + pz(a[k] / a.ganz); q(`[data-b=${k}]`).style.width = a[k] / a.ganz * 100 + '%'; } }
function zu() { if (!U || !U.tafel) return; U.tafel.remove(); U.tafel = null; U.k.setAttribute('aria-expanded', 'false'); }

/* ---------- Jahreswechsel: bei null, oder beim ersten Start in der ersten Januarwoche ---------- */
function feiern(jahr) { if (lies(GEZEIGT, '') === String(jahr)) return; merke(GEZEIGT, String(jahr)); import('./jahreswechsel.js').then(m => m.jahreswechsel(jahr)).catch(() => {}); }
function nachholen() { const d = new Date(); if (d.getMonth() !== 0 || d.getDate() > 7) return; let n = 0; const warten = () => { if (uhrWahl() === 'aus') return; if (document.querySelector('.sperrbild, .tresor-ebene, #splash, #schoner, dialog[open]') || document.hidden) { if (n++ < 100) setTimeout(warten, 3000); } else feiern(d.getFullYear()); }; setTimeout(warten, 12000); }
