// Zeichnungen der Kontorhexe: Nachthimmel, Sturm, Wasser, Feuer, Teufel und die Hexe auf ihrem Besen. Nur Malen, kein Zustand.
// Scherenschnitt mit Lichtkante: dunkle Figuren vor glühendem Hintergrund, Kontor-Lila und Gold.
const P = d => new Path2D(d), T = Math.PI * 2, klemme = (w, a = 0, b = 1) => Math.max(a, Math.min(b, w));
let F = null;
/* Alle Figuren blicken nach rechts, Raum 200 x 150 */
const formen = () => F || (F = {
  stiel: P('M14 116 Q100 104 190 84 L191 87 Q102 109 15 121 Z'),
  reisig: P('M52 105 C38 98 20 98 -6 104 L4 109 L-10 113 L3 116 L-10 123 L4 122 L-6 131 C16 130 36 124 54 115 Z'),
  umhang: P('M106 57 C90 52 76 60 66 76 C54 92 38 92 14 82 C22 92 30 95 38 96 C32 99 26 100 20 100 C36 108 58 109 76 106 L112 101 C124 92 124 70 116 60 Z'),
  bein: P('M96 98 C112 96 124 98 130 104 C132 112 131 120 129 127 L142 129 C147 130 149 127 150 124 C151 131 147 135 141 135 L121 134 C120 126 121 117 118 112 C110 110 102 110 92 109 Z'),
  arm: P('M108 64 C120 68 130 78 143 90 L150 89 L149 95 L140 98 C126 92 114 84 104 76 Z'),
  haar: P('M97 36 C84 38 74 48 58 46 C66 52 72 52 78 51 C70 58 62 60 54 59 C68 68 86 66 98 58 C103 52 104 42 102 35 Z'),
  kopf: P('M99 34 L119 29 C122 33 122 36 122 38 C127 40 131 44 134 49 C129 49 126 48 123 48 L125 51 L121 53 C124 55 126 58 126 61 C119 63 108 62 101 56 C95 50 95 40 99 34 Z'),
  hut: P('M78 41 C88 42 116 35 134 20 C131 17 125 18 119 20 C115 8 104 -4 88 -8 C78 -10 68 -6 62 2 C70 -1 78 1 84 6 C91 13 94 22 95 29 C86 33 79 36 78 41 Z'),
  band: P('M94 24 C102 23 111 19 117 14 L119 20 C112 25 103 29 95 30 Z'),
  teufel: P('M-15 -8 C-26 -14 -28 -28 -21 -37 C-21 -27 -16 -21 -8 -20 C-3 -22 3 -22 8 -20 C16 -21 21 -27 21 -37 C28 -28 26 -14 15 -8 C16 -6 17 -3 17 0 L25 -5 C25 3 21 8 15 9 C11 18 5 23 0 29 C-5 23 -11 18 -15 9 C-21 8 -25 3 -25 -5 L-17 0 C-17 -3 -16 -6 -15 -8 Z'),
  auge: P('M-11 -5 L-2 1 C-5 4 -10 3 -11 -5 Z M11 -5 L2 1 C5 4 10 3 11 -5 Z'),
  grinsen: P('M-10 8 Q0 15 10 8 Q6 19 0 19 Q-6 19 -10 8 Z M-4 11.4 L-2.5 14.5 L-1 12 Z M4 11.4 L2.5 14.5 L1 12 Z'),
  fleder: P('M0 -2 C3 -6 5 -6 6 -3 C12 -9 20 -9 26 -3 C20 -4 17 -1 16 3 C12 0 8 1 6 5 C4 3 2 3 0 6 C-2 3 -4 3 -6 5 C-8 1 -12 0 -16 3 C-17 -1 -20 -4 -26 -3 C-20 -9 -12 -9 -6 -3 C-5 -6 -3 -6 0 -2 Z')
});
/* Die Hexe: x, y = Mitte, g = Größe (1 = 200 breit) */
export function hexe(c, x, y, g, t, { glut = 0, kipp = 0, licht = '#c4b5fd' } = {}) {
  const f = formen(), w = Math.sin(t * 2.1); c.save(); c.translate(x, y + w * 2.4 * g); c.rotate(-.06 + kipp + Math.sin(t * 1.3) * .03); c.scale(g, g); c.translate(-88, -62);
  const v = (a, b, x0, y0, x1, y1) => { const k = c.createLinearGradient(x0, y0, x1, y1); k.addColorStop(0, a); k.addColorStop(1, b); return k; };
  const teil = (p, fuell, rand = .8) => { c.fillStyle = fuell; c.fill(p); c.globalAlpha = rand; c.strokeStyle = glut > .05 ? `rgb(255,${Math.round(190 - 60 * glut)},${Math.round(120 - 80 * glut)})` : licht; c.lineWidth = 1.3; c.lineJoin = 'round'; c.stroke(p); c.globalAlpha = 1; };
  c.save(); c.translate(0, w); teil(f.reisig, v('#7a4a16', '#e0a63c', -10, 130, 50, 98), .35); c.strokeStyle = 'rgba(40,20,6,.7)'; c.lineWidth = 1; for (const [a, b] of [[106, 104], [109, 110], [111, 117], [113, 125]]) { c.beginPath(); c.moveTo(48, a); c.quadraticCurveTo(26, b - 2, 2, b + 1); c.stroke(); } c.restore();
  teil(f.stiel, v('#4a2c10', '#c98f35', 20, 120, 180, 86), .3); teil(f.haar, v('#3b1d6e', '#8b5cf6', 56, 60, 100, 36), .5);
  teil(f.bein, '#150b26', .55); teil(f.umhang, v('#0f0719', '#4c2193', 20, 105, 112, 60)); teil(f.kopf, v('#5f8f5a', '#a9cf8c', 98, 58, 130, 36), .45); teil(f.arm, v('#2a1350', '#5b2bb0', 104, 66, 146, 96), .7);
  teil(f.hut, v('#12081f', '#5b21b6', 70, 40, 112, -6)); c.fillStyle = v('#8a5a12', '#ffe08a', 94, 28, 118, 16); c.fill(f.band);
  c.fillStyle = glut > .3 ? '#ff5a2a' : '#ffe27a'; c.shadowColor = c.fillStyle; c.shadowBlur = 7 * g; c.beginPath(); c.ellipse(114, 42.5, 2.7, 1.8 * (Math.sin(t * .9) > .985 ? .1 : 1), -.2, 0, T); c.fill(); c.shadowBlur = 0; c.restore();
}
export function teufel(c, x, y, g, t, da) {
  if (da <= 0) return; const f = formen(); c.save(); c.globalAlpha = klemme(da); c.translate(x, y + (1 - klemme(da)) * 34 * g + Math.sin(t * 3 + x) * 1.6); c.rotate(Math.sin(t * 2.2 + x) * .09); c.scale(g, g);
  const k = c.createLinearGradient(0, -36, 0, 30); k.addColorStop(0, '#5a0d14'); k.addColorStop(1, '#150306'); c.fillStyle = k; c.fill(f.teufel); c.strokeStyle = '#ff6a3a'; c.lineWidth = 1.2; c.lineJoin = 'round'; c.stroke(f.teufel);
  c.shadowColor = '#ffb13a'; c.shadowBlur = 9 * g; c.fillStyle = '#ffd36b'; c.fill(f.auge); c.fill(f.grinsen, 'evenodd'); c.restore();
}
export function fledermaus(c, x, y, g, t) { c.save(); c.translate(x, y); c.scale(g, g * (.55 + .45 * Math.abs(Math.sin(t * 9 + x)))); c.fillStyle = '#0a0512'; c.strokeStyle = 'rgba(167,139,250,.6)'; c.lineWidth = .8; c.fill(formen().fleder); c.stroke(formen().fleder); c.restore(); }
/* Flammen am unteren Rand einer Fläche. hoch: 0 bis 1, rot: 0 = golden, 1 = tiefrot */
export function flammen(c, b, h, t, hoch, rot = 0, n = Math.round(b / 15)) {
  if (hoch <= .01) return; c.save(); c.globalCompositeOperation = 'lighter';
  for (let lage = 0; lage < 3; lage++) for (let i = -1; i <= n; i++) {
    const s = i * 2.399 + lage * 1.7, x = (i + .5 + .3 * Math.sin(s * 5)) * b / n + Math.sin(t * 1.9 + s) * 3, wild = .55 + .28 * Math.sin(t * (3.1 + lage) + s * 3) + .17 * Math.sin(t * 7.3 + s * 7), hh = h * hoch * wild * (1 - lage * .24), br = b / n * (1.05 - lage * .22), neig = Math.sin(t * 2.4 + s) * br * .55;
    const k = c.createLinearGradient(0, h, 0, h - hh), r = Math.round; k.addColorStop(0, `rgba(255,${r(150 - 95 * rot + lage * 30)},${r(50 - 25 * rot)},${.42 + lage * .1})`); k.addColorStop(.5, `rgba(${r(240 - 20 * rot)},${r(74 - 50 * rot)},${r(24)},.3)`); k.addColorStop(1, 'rgba(130,10,30,0)');
    c.fillStyle = k; c.beginPath(); c.moveTo(x - br * .62, h + 2); c.bezierCurveTo(x - br * .75, h - hh * .38, x - br * .12 + neig * .4, h - hh * .5, x + neig, h - hh); c.bezierCurveTo(x + br * .22 + neig * .5, h - hh * .55, x + br * .75, h - hh * .34, x + br * .62, h + 2); c.fill();
  }
  for (let i = 0; i < 12; i++) { const s = i * 7.13, p = (t * (.32 + (i % 5) * .06) + s) % 1; c.fillStyle = `rgba(255,${190 - 120 * rot | 0},90,${(1 - p) * .9 * hoch})`; c.beginPath(); c.arc((i + .5) / 12 * b + Math.sin(t * 2 + s) * 8, h - p * h * .95 * hoch, 1.1 * (1 - p) + .3, 0, T); c.fill(); }
  c.restore();
}
/* Die kleine Bühne. a: Stärken von sturm, wasser, feuer, teufel, wirbel, rot (0 bis 1) */
export function buehne(c, b, h, t, a) {
  const { sturm = 0, wasser = 0, feuer = 0, teufel: dt = 0, wirbel = 0, rot = 0 } = a, r = Math.round;
  const him = c.createLinearGradient(0, 0, 0, h); him.addColorStop(0, `rgb(${r(8 + 30 * rot)},4,${r(20 - 8 * rot)})`); him.addColorStop(1, `rgb(${r(46 + 60 * rot + 26 * feuer)},${r(18)},${r(84 - 56 * rot - 30 * feuer)})`); c.fillStyle = him; c.fillRect(0, 0, b, h);
  for (let i = 0; i < 34; i++) { const s = Math.sin(i * 127.1) * 43758.5, u = s - Math.floor(s), q = Math.sin(i * 311.7) * 9631.3, v = q - Math.floor(q); c.fillStyle = `rgba(236,230,255,${(.25 + .5 * Math.abs(Math.sin(t * .8 + i))) * (1 - .7 * sturm)})`; c.fillRect(u * b, v * h * .7, 1.1, 1.1); }
  const mx = b * .72, my = h * .36, mr = h * .25, mo = c.createRadialGradient(mx - mr * .3, my - mr * .3, mr * .1, mx, my, mr); mo.addColorStop(0, rot > .4 ? '#ffb08a' : '#fff3c9'); mo.addColorStop(1, rot > .4 ? '#b3261e' : '#d9a441');
  c.save(); c.shadowColor = rot > .4 ? '#ff4a2a' : '#e8c268'; c.shadowBlur = h * .2; c.fillStyle = mo; c.beginPath(); c.arc(mx, my, mr, 0, T); c.fill(); c.restore();
  c.fillStyle = 'rgba(120,70,20,.16)'; for (const [x, y, g] of [[-.3, .1, .2], [.25, -.25, .13], [.2, .35, .17]]) { c.beginPath(); c.arc(mx + x * mr, my + y * mr, g * mr, 0, T); c.fill(); }
  /* Wolken ziehen, bei Sturm schneller */
  for (let i = 0; i < 6; i++) { const z = ((i * .23 + t * (.012 + .05 * sturm) * (1 + i % 3 * .4)) % 1.4 - .2) * b, y = h * (.16 + (i % 4) * .13), g = c.createRadialGradient(z, y, 2, z, y, h * .3); g.addColorStop(0, `rgba(${r(50 + 50 * rot)},34,74,${.34 + .4 * sturm})`); g.addColorStop(1, 'rgba(30,16,54,0)'); c.save(); c.translate(0, y); c.scale(1.9, .5); c.translate(-z * (1 - 1 / 1.9), -y); c.fillStyle = g; c.fillRect(z - h * .3, y - h * .3, h * .6, h * .6); c.restore(); }
  if (sturm > .02) {
    c.strokeStyle = `rgba(200,190,255,${.34 * sturm})`; c.lineWidth = .9; c.beginPath(); for (let i = 0; i < 60; i++) { const s = i * 12.9898, x = ((s * 7.7 + t * 260) % (b + 60)) - 30, y = ((s * 13.3 + t * 420) % (h + 30)) - 15; c.moveTo(x, y); c.lineTo(x - 5, y - 13); } c.stroke();
    const bl = (t * .62) % 1; if (bl < .13) { const k = 1 - bl / .13, s = Math.floor(t * .62) * 5.3; c.save(); c.globalAlpha = k * sturm; c.fillStyle = 'rgba(190,170,255,.16)'; c.fillRect(0, 0, b, h); c.strokeStyle = '#efe9ff'; c.shadowColor = '#a78bfa'; c.shadowBlur = 14; c.lineWidth = 1.7; let x = b * (.18 + .5 * Math.abs(Math.sin(s))), y = 0; c.beginPath(); c.moveTo(x, y); for (let i = 1; i < 8; i++) { x += Math.sin(s + i * 4.1) * 13; y += h * .1; c.lineTo(x, y); if (i === 4) { c.lineTo(x + 15, y + h * .1); c.moveTo(x, y); } } c.stroke(); c.restore(); }
  }
  /* Blocksberg mit krummem Haus */
  c.fillStyle = '#0b0614'; c.beginPath(); c.moveTo(0, h); c.lineTo(0, h * .82); c.quadraticCurveTo(b * .16, h * .62, b * .3, h * .76); c.quadraticCurveTo(b * .55, h * .92, b * .78, h * .8); c.quadraticCurveTo(b * .92, h * .74, b, h * .84); c.lineTo(b, h); c.fill();
  c.save(); c.translate(b * .17, h * .685); c.scale(h / 200, h / 200); c.beginPath(); c.moveTo(-15, 6); c.lineTo(-19, -22); c.lineTo(-26, -20); c.lineTo(-3, -52); c.lineTo(7, -41); c.lineTo(8, -53); c.lineTo(14, -52); c.lineTo(13, -34); c.lineTo(22, -24); c.lineTo(16, -24); c.lineTo(17, 6); c.fill(); c.fillStyle = `rgba(255,190,80,${.7 + .3 * Math.sin(t * 6) * Math.sin(t * 2.3)})`; c.fillRect(-9, -17, 6, 9); c.fillRect(3, -19, 6, 9); c.restore();
  if (feuer > .01) flammen(c, b, h, t, .62 * feuer, .25 + .7 * rot);
  if (wasser > .01) for (let l = 0; l < 3; l++) { const y0 = h * (1.04 - .3 * wasser + l * .055), g = c.createLinearGradient(0, y0 - 8, 0, h); g.addColorStop(0, ['rgba(120,150,255,.5)', 'rgba(94,88,214,.6)', 'rgba(44,28,110,.85)'][l]); g.addColorStop(1, 'rgba(10,6,34,.95)'); c.fillStyle = g; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= b; x += 5) c.lineTo(x, y0 + Math.sin(x * .034 + t * (1.7 + l * .5) + l * 2) * 5.5 * wasser + Math.sin(x * .09 - t * 2.3 + l) * 1.8); c.lineTo(b, h); c.fill(); c.strokeStyle = 'rgba(214,220,255,.35)'; c.lineWidth = .8; c.stroke(); }
  if (dt > 0) for (const [i, x, g] of [[0, .2, .62], [1, .5, .8], [2, .81, .66]]) teufel(c, b * x, h * .74, g * h / 150, t, klemme(dt * 3 - i));
  if (wirbel > .01) { c.save(); c.globalCompositeOperation = 'lighter'; c.translate(b * .5, h * .5); for (let i = 0; i < 90; i++) { const s = i / 90, ra = s * b * .62 * (1.15 - wirbel * .7), w = t * 5 * (1.3 - s) + i * 2.399; c.fillStyle = `rgba(${i % 3 ? '176,140,255' : '255,214,120'},${.75 * wirbel})`; c.beginPath(); c.arc(Math.cos(w) * ra, Math.sin(w) * ra * .55, 1.7 * (1 - s) + .6, 0, T); c.fill(); } c.restore(); }
  for (let i = 0; i < 4; i++) fledermaus(c, ((i * .31 + t * (.035 + i * .008)) % 1.2 - .1) * b, h * (.14 + .1 * i) + Math.sin(t * 1.4 + i * 2) * 7, .36 + .08 * (i % 3), t);
}
