// Die Postkontorhexe, dieselbe wie in Kontor: Ein Klick auf das K oben links, und die Hexe erscheint. Sie verhext Postkontor für eine Vorführung (alle Daten erfunden)
// und nimmt den Zauber auf Klick wieder zurück. Der Zauber selbst steckt in kern/bruecke.js, hier ist nur die Bühne.
const VERHEXT = !!window.pkVerhext, umschalten = (an) => window.pkUmschalten(an);
import { hexe, buehne, flammen } from './hexenbild.js';
const ruhig = () => false;
const BREIT = 320, HOCH = 190;
const still = () => ruhig() || matchMedia('(prefers-reduced-motion: reduce)').matches;
const rampe = (t, a, b) => { const w = Math.max(0, Math.min(1, (t - a) / (b - a))); return w * w * (3 - 2 * w); };
const kuppe = (t, a, b, c, d) => rampe(t, a, b) * (1 - rampe(t, c, d));
/* Drehbücher: [ab Sekunde, Text]. Danach lädt Kontor neu. */
export const HIN = { dauer: 9.9, texte: [[0, 'Der Wind dreht sich über dem Blocksberg.'], [2.1, 'Das Wasser steigt.'], [4, 'Das Feuer tanzt.'], [5.8, 'Drei Teufel sortieren deine Post. Falsch, versteht sich.'], [8.3, 'Aus echt wird erfunden!']] };
export const ZURUECK = { dauer: 5.4, texte: [[0, 'Der Besen fängt Feuer.'], [1.9, 'Die Teufel sortieren alles wieder richtig.'], [3.9, 'Willkommen zurück in der Wirklichkeit.']] };
export const textBei = (buch, t) => { let r = ''; for (const [ab, x] of buch.texte) if (t >= ab) r = x; return r; };
export const staerkenBei = (zurueck, t) => (zurueck
  ? { rot: rampe(t, 0, 1), feuer: rampe(t, .1, 1.2) * (1 - rampe(t, 4.6, 5.5)), teufel: kuppe(t, 1.7, 2.8, 3.6, 4.1), wirbel: rampe(t, 3.9, 5.3) }
  : { sturm: kuppe(t, .2, 1.1, 5.4, 6.4), wasser: kuppe(t, 2, 3.3, 4.1, 5.1), feuer: kuppe(t, 4, 5, 8, 8.8), teufel: kuppe(t, 5.8, 7.2, 8, 8.5), wirbel: rampe(t, 8.2, 9.8) });

let FENSTER = null, KNOPF = null;
const flaeche = (cv, b, h) => { const d = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(b * d); cv.height = Math.round(h * d); const c = cv.getContext('2d'); c.scale(d, d); return c; };

/* Knopf genau über dem Zeichen. Verhext sitzt dort dauerhaft die Hexe, über einer kleinen Glut. */
export function hexeAnbringen() {
  const marke = document.querySelector('.banner .marke'), leiste = document.querySelector('.banner'); if (!marke || !leiste || KNOPF) return;
  const k = KNOPF = document.createElement('button'); k.type = 'button'; k.className = 'hexen-knopf'; k.setAttribute('aria-haspopup', 'dialog');
  k.title = VERHEXT ? 'Postkontor ist verhext. Klick: Zauber aufheben' : 'Hexe: Postkontor vorführen, ohne echte Mails zu zeigen'; k.setAttribute('aria-label', k.title);
  k.innerHTML = '<canvas aria-hidden="true"></canvas>'; k.onclick = () => (FENSTER ? zu() : hexeRufen()); leiste.append(k);
  const lage = () => { const z = marke.querySelector('.k3d') || marke.querySelector('.logo'); if (!z) return; const r = z.getBoundingClientRect(), l = leiste.getBoundingClientRect(); const b = z.offsetWidth, h = z.offsetHeight; if (!b) return; /* Maße ohne Verkleinerung: verhext ist das K auf ein Fünftel geschrumpft, die Mitte bleibt */ k.style.left = (r.left + r.width / 2 - l.left - b / 2 - 1) + 'px'; k.style.top = (r.top + r.height / 2 - l.top - h / 2 - 1) + 'px'; k.style.width = (b + 2) + 'px'; k.style.height = (h + 2) + 'px'; };
  lage(); addEventListener('resize', lage); new ResizeObserver(lage).observe(marke); new MutationObserver(lage).observe(marke, { childList: true });
  if (VERHEXT) {
    kopfMalen();
    const s = document.createElement('button'); s.type = 'button'; s.className = 'hexen-schild'; s.innerHTML = '<b>Verhext</b><small>Alles erfunden. Zurück zu echt</small>'; s.onclick = hexeRufen;
    marke.after(s);
  }
}
let malt = 0;
function kopfMalen() {
  document.documentElement.classList.add('hexe-da'); if (malt) return; const cv = KNOPF.querySelector('canvas'), n = 56, c = flaeche(cv, n, n), ab = performance.now(); let letzt = 0;
  const bild = z => { const t = (z - ab) / 1000; c.clearRect(0, 0, n, n); hexe(c, n * .4, n * .8, .5 * (.4 + .6 * rampe(t, 0, .6)), t); };
  if (still()) { bild(ab + 3000); return; }
  const takt = z => { malt = requestAnimationFrame(takt); if (z - letzt < 48 || document.hidden) return; letzt = z; bild(z); }; malt = requestAnimationFrame(takt);
}
const kopfWeg = () => { cancelAnimationFrame(malt); malt = 0; if (!VERHEXT) { document.documentElement.classList.remove('hexe-da'); const cv = KNOPF.querySelector('canvas'); cv.width = cv.width; } };

/* Fenster mit der Bühne. Erst fragen, dann zaubern. Esc, „Abbrechen“ und ein Klick daneben führen immer hinaus. */
export function hexeRufen() {
  if (FENSTER) return; if (!KNOPF) hexeAnbringen(); kopfMalen();
  const e = document.createElement('div'); e.className = 'hexen-fenster'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-labelledby', 'hx-t'); e.setAttribute('aria-describedby', 'hx-x');
  e.innerHTML = `<canvas aria-hidden="true"></canvas><div class="hx-unten"><b id="hx-t">${VERHEXT ? 'Zauber aufheben?' : 'Postkontor verhexen?'}</b>
    <p id="hx-x" aria-live="polite">${VERHEXT ? 'Danach stehen wieder deine echten Mails da. Ist eine PIN gesetzt, fragt Postkontor sie vorher ab.' : 'Zum Vorführen: überall erfundene Absender und Mails. Deine echte Post bleibt unberührt, verschickt wird nichts.'}</p>
    <div class="hx-knoepfe"><button type="button" class="hx-los">${VERHEXT ? 'Zauber aufheben' : 'Jetzt verhexen'}</button><button type="button" class="hx-ab">Abbrechen</button></div></div>`;
  document.body.append(e); const r = KNOPF.getBoundingClientRect(); e.style.left = Math.max(8, Math.min(innerWidth - BREIT - 10, r.left)) + 'px'; e.style.top = Math.min(innerHeight - 360, r.bottom + 8) + 'px';
  const c = flaeche(e.querySelector('canvas'), BREIT, HOCH), ab = performance.now(), F = FENSTER = { e, zauber: 0, takt: 0, draussen: ev => { if (!F.zauber && !e.contains(ev.target) && !KNOPF.contains(ev.target)) zu(); }, taste: ev => { if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); zu(); } } };
  let satz = '', letzt = 0; const p = e.querySelector('#hx-x'), ti = e.querySelector('#hx-t'), buch = VERHEXT ? ZURUECK : HIN;
  const bild = z => {
    const t = (z - ab) / 1000, s = F.zauber ? (z - F.zauber) / 1000 : -1, a = s < 0 ? { sturm: 0 } : staerkenBei(VERHEXT, s), w = a.wirbel || 0;
    c.clearRect(0, 0, BREIT, HOCH); buehne(c, BREIT, HOCH, t + 4, a);
    /* Beim Zaubern kreist sie über die Bühne, im Wirbel wird sie kleiner und verschwindet */
    const kr = s < 0 ? 0 : rampe(s, 0, 1.2), ein = rampe(t, 0, .9); hexe(c, BREIT * (.46 - .7 * (1 - ein)) + Math.sin(t * .8) * 34 * kr, HOCH * .42 + Math.cos(t * 1.1) * 10 * kr, .62 * (1 - w * .92), t, { glut: a.rot || 0, kipp: w * 7 });
    if (w > .86) { c.fillStyle = `rgba(${VERHEXT ? '255,214,170' : '226,212,255'},${(w - .86) * 7})`; c.fillRect(0, 0, BREIT, HOCH); }
    if (s >= 0) { const x = textBei(buch, s); if (x !== satz) { satz = x; p.textContent = x; p.animate([{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: 380 }); } if (s >= buch.dauer) return fertig(); }
  };
  const takt = z => { if (FENSTER !== F) return; F.takt = requestAnimationFrame(takt); if (z - letzt < 30) return; letzt = z; bild(z); };
  if (still()) bild(ab + 3000); else F.takt = requestAnimationFrame(takt);
  const fertig = () => { cancelAnimationFrame(F.takt); umschalten(!VERHEXT); };
  const los = e.querySelector('.hx-los'), weg = e.querySelector('.hx-ab'); weg.onclick = zu;
  los.onclick = () => { if (F.zauber) return fertig(); if (still()) return fertig(); F.zauber = performance.now(); e.classList.add('zaubert'); ti.textContent = VERHEXT ? 'Der Zauber bricht' : 'Hex, hex …'; los.textContent = 'Überspringen'; if (VERHEXT) brennen(); };
  addEventListener('pointerdown', F.draussen, true); addEventListener('keydown', F.taste, true); los.focus({ preventScroll: true });
  requestAnimationFrame(() => e.classList.add('an'));
}
function zu() {
  const F = FENSTER; if (!F) return; FENSTER = null; cancelAnimationFrame(F.takt); removeEventListener('pointerdown', F.draussen, true); removeEventListener('keydown', F.taste, true);
  F.e.classList.remove('an'); setTimeout(() => F.e.remove(), 220); document.querySelectorAll('.hexen-brand').forEach(x => x.remove()); kopfWeg(); KNOPF.focus({ preventScroll: true });
}
/* Beim Aufheben brennt oben links alles rot, bis das K wieder da ist */
function brennen() {
  const l = document.querySelector('.banner'), q = l.getBoundingClientRect(), u = document.querySelector('.banner .marke').getBoundingClientRect(), r = { top: q.top, width: u.right - q.left + 30 }, h = Math.max(60, u.bottom - r.top), cv = document.createElement('canvas'); cv.className = 'hexen-brand'; cv.setAttribute('aria-hidden', 'true'); cv.style.width = r.width + 'px'; cv.style.height = h + 'px'; l.append(cv);
  const c = flaeche(cv, r.width, h), ab = performance.now(); let letzt = 0; const takt = z => { if (!cv.isConnected) return; requestAnimationFrame(takt); if (z - letzt < 30) return; letzt = z; const t = (z - ab) / 1000; c.clearRect(0, 0, r.width, h); flammen(c, r.width, h, t, .95 * rampe(t, 0, .9), 1); }; requestAnimationFrame(takt);
}
