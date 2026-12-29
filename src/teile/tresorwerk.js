// Kontor – Tresor in gehärtetem Stahl: runde Tür mit Riegelbolzen in einer Stahlwand, davor das Drehwerk.
// Gezeichnet auf Leinwand, damit das Licht stehen bleibt, während sich das Werk dreht – so sieht gebürstetes Metall echt aus.
// Violett und Stroh sind die Anlassfarben von gehärtetem Stahl, deshalb passt Kontors Lila hier von selbst.
// Ohne Bewegung wird nichts neu gezeichnet. Das Werk dreht nur nach Anzahl der Ziffern und verrät nichts über die PIN.
const TAU = Math.PI * 2;
const RAD = 220;            // Kantenlänge des Drehwerks
const BOLZEN = 12;
const UEBER = 46;           // so weit ragen die Bolzen aus der Tür
export const ZEITEN = { werk: 1050, tuer: 1250 };
const winkel = i => i / BOLZEN * TAU + TAU / BOLZEN / 2;
const ruhig = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const weich = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const klemme = (x, a, b) => Math.max(a, Math.min(b, x));
/* Türradius: groß genug für das Tastenfeld, auf kleinen Fenstern oben und unten angeschnitten */
export const tuerRadius = h => Math.round(klemme(h * .47, 400, 480));
/* Wie weit ist Bolzen i zurückgezogen (0 = verriegelt, 1 = frei)? Sie laufen kurz nacheinander. */
export const bolzenWeg = (t, i, n = BOLZEN) => weich(klemme((t - (i / n) * .35) / .65, 0, 1));

function leinwand(c, b, h) {
  const d = Math.min(2, window.devicePixelRatio || 1);
  c.width = Math.round(b * d); c.height = Math.round(h * d); c.style.width = b + 'px'; c.style.height = h + 'px';
  const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); return g;
}
const grau = (v, a = 1) => `rgba(${Math.round(v * .97)},${Math.round(v * .95)},${Math.round(Math.min(255, v * 1.07))},${a})`;

/* Rund gebürsteter Stahl: zwei Lichtkeile, die mit dem Licht wandern, nicht mit dem Teil */
function scheibe(g, x, y, r, licht, dunkel, hell) {
  const k = g.createConicGradient(licht, x, y); const m = (dunkel + hell) / 2;
  [[0, hell], [.07, m], [.17, dunkel], [.31, dunkel * 1.25], [.42, m * .92], [.5, hell * .8], [.58, m * .9], [.7, dunkel], [.84, dunkel * 1.2], [.94, m], [1, hell]]
    .forEach(([p, v]) => k.addColorStop(p, grau(v)));
  g.fillStyle = k; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
}
/* Feine Drehriefen */
function riefen(g, x, y, innen, aussen, kraft) {
  g.lineWidth = .6;
  for (let r = innen; r < aussen; r += .9) {
    const s = Math.random(); g.strokeStyle = s > .5 ? `rgba(255,255,255,${(s - .5) * kraft})` : `rgba(0,0,0,${s * kraft * 1.5})`;
    g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke();
  }
}
/* Gefaste Kante: oben hell, unten dunkel (oder umgekehrt für eine Vertiefung) */
function fase(g, x, y, r, breite, tief = false, kraft = 1) {
  const l = g.createLinearGradient(x - r * .4, y - r, x + r * .4, y + r);
  const o = `rgba(236,230,255,${.62 * kraft})`, u = `rgba(0,0,0,${.8 * kraft})`;
  l.addColorStop(0, tief ? u : o); l.addColorStop(.5, 'rgba(120,112,140,.14)'); l.addColorStop(1, tief ? o : u);
  g.strokeStyle = l; g.lineWidth = breite; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke();
}
/* Anlassfarben: außen Stroh, dann Violett, dann Blau */
function anlassen(g, x, y, r, kraft) {
  g.save(); g.globalCompositeOperation = 'color';
  const f = g.createRadialGradient(x, y, 0, x, y, r);
  [[0, `rgba(70,84,170,${kraft * .35})`], [.45, `rgba(92,76,190,${kraft * .8})`], [.74, `rgba(134,72,200,${kraft})`], [.92, `rgba(176,104,140,${kraft * .75})`], [1, `rgba(206,160,84,${kraft * .8})`]].forEach(([p, c]) => f.addColorStop(p, c));
  g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.restore();
}

function wandMalen(c, b, h, R) {
  const g = leinwand(c, b, h), x = b / 2, y = h / 2;
  const v = g.createLinearGradient(0, 0, b * .5, h);
  v.addColorStop(0, '#2b2834'); v.addColorStop(.45, '#17151e'); v.addColorStop(1, '#0a090f');
  g.fillStyle = v; g.fillRect(0, 0, b, h);
  for (let i = 0; i < h * 1.6; i++) {   // waagerecht gebürstet
    const s = Math.random(), l = 80 + Math.random() * 420;
    g.fillStyle = s > .5 ? `rgba(255,255,255,${(s - .5) * .055})` : `rgba(0,0,0,${s * .2})`;
    g.fillRect(Math.random() * (b + l) - l, Math.random() * h, l, .7);
  }
  const s = g.createRadialGradient(x, y, R, x, y, R + 190);
  s.addColorStop(0, 'rgba(0,0,0,.62)'); s.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = s; g.fillRect(0, 0, b, h);
  /* Zarge */
  scheibe(g, x, y, R + 62, -2.2, 24, 104); riefen(g, x, y, R + 8, R + 62, .1);
  fase(g, x, y, R + 62, 2); fase(g, x, y, R + 54, 1, true, .7);
  for (let i = 0; i < BOLZEN; i++) {    // Aufnahmen für die Bolzen
    g.save(); g.translate(x, y); g.rotate(winkel(i));
    g.fillStyle = '#050409'; g.beginPath(); g.roundRect(R, -17, UEBER + 4, 34, 5); g.fill();
    g.strokeStyle = 'rgba(210,200,235,.22)'; g.lineWidth = 1; g.stroke(); g.restore();
  }
  g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(x, y, R + 7, 0, TAU); g.fill();
  g.globalCompositeOperation = 'source-over'; fase(g, x, y, R + 8, 2, true);
}

function tuerblattMalen(c, R) {
  const M = R + UEBER, g = leinwand(c, M * 2, M * 2);
  scheibe(g, M, M, R, -2.2, 30, 128); riefen(g, M, M, R - 34, R, .12); fase(g, M, M, R - 1, 2);
  for (let i = 0; i < 36; i++) {        // versenkte Schrauben im Rand
    const w = i / 36 * TAU, x = M + Math.cos(w) * (R - 17), y = M + Math.sin(w) * (R - 17);
    g.fillStyle = '#0b0910'; g.beginPath(); g.arc(x, y, 4.6, 0, TAU); g.fill();
    scheibe(g, x, y, 3.6, -2.2, 60, 190); g.save(); g.translate(x, y); g.rotate(w * 5.3);
    g.fillStyle = 'rgba(5,4,9,.85)'; g.fillRect(-2.5, -.55, 5, 1.1); g.restore();
  }
  g.fillStyle = '#07060b'; g.beginPath(); g.arc(M, M, R - 34, 0, TAU); g.fill();
  scheibe(g, M, M, R - 38, -2.2, 22, 92); riefen(g, M, M, 4, R - 38, .1);
  anlassen(g, M, M, R - 38, .27); fase(g, M, M, R - 38.5, 1.4);
  const t = g.createRadialGradient(M, M, R * .2, M, M, R);   // Mitte abdunkeln: Schrift und Ziffern bleiben gut lesbar
  t.addColorStop(0, 'rgba(8,6,14,.58)'); t.addColorStop(.7, 'rgba(8,6,14,.3)'); t.addColorStop(1, 'rgba(8,6,14,0)');
  g.fillStyle = t; g.beginPath(); g.arc(M, M, R - 38, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(167,115,255,.75)'; g.shadowColor = '#8b5cf6'; g.shadowBlur = 9; g.lineWidth = 1;   // Laserkante in der Nut
  g.beginPath(); g.arc(M, M, R - 36, 0, TAU); g.stroke();
}

/* Jeder Bolzen ist ein eigenes kleines Teil: einmal gezeichnet, danach nur noch verschoben – das läuft flüssig */
function bolzenBauen(box) {
  box.replaceChildren(...Array.from({ length: BOLZEN }, (_, i) => {
    const w = winkel(i), c = document.createElement('canvas'), g = leinwand(c, 58, 26);
    const l = klemme(.5 - Math.sin(w + 2.2) * .36, .14, .86), q = g.createLinearGradient(0, 0, 0, 26);   // Lichtkante je nach Lage
    q.addColorStop(0, '#15131b'); q.addColorStop(l, '#d9d4e6'); q.addColorStop(klemme(l + .16, 0, .95), '#77717f'); q.addColorStop(1, '#0d0b12');
    g.fillStyle = q; g.beginPath(); g.roundRect(0, 0, 58, 26, [0, 4, 4, 0]); g.fill();
    g.fillStyle = 'rgba(206,160,84,.28)'; g.fillRect(49, 0, 2, 26); return c;
  }));
}
function bolzenStellen(box, R, t) {
  for (let i = 0; i < BOLZEN; i++) box.children[i].style.transform = `rotate(${winkel(i)}rad) translate(${(R + UEBER - 62 - (UEBER - 2) * bolzenWeg(t, i)).toFixed(1)}px, -13px)`;
}

function radMalen(g, struktur, z) {
  const m = RAD / 2, L = z.licht; g.clearRect(0, 0, RAD, RAD);
  g.save(); g.shadowColor = 'rgba(0,0,0,.75)'; g.shadowBlur = 20; g.shadowOffsetY = 9; scheibe(g, m, m, 100, L, 34, 168); g.restore();
  fase(g, m, m, 99.4, 1.6);
  g.fillStyle = '#0c0a12'; g.beginPath(); g.arc(m, m, 94, 0, TAU); g.fill(); fase(g, m, m, 94, 1.4, true);
  /* Skala wie am Zahlenschloss */
  g.save(); g.translate(m, m); g.rotate(z.skala);
  for (let i = 0; i < 100; i++) {
    const gross = i % 10 === 0, halb = i % 5 === 0;
    g.fillStyle = gross ? '#f3eeff' : halb ? 'rgba(220,212,240,.75)' : 'rgba(190,180,215,.45)';
    g.fillRect(-.5, -92, gross ? 1.4 : .9, gross ? 8 : halb ? 6 : 4);
    if (gross) { g.font = '600 7.5px ui-monospace, Menlo, Consolas, monospace'; g.textAlign = 'center'; g.fillText(String(i), .2, -76); }
    g.rotate(TAU / 100);
  }
  g.restore();
  scheibe(g, m, m, 71, L, 26, 150); g.drawImage(struktur, 0, 0, RAD, RAD); anlassen(g, m, m, 71, .46); fase(g, m, m, 70.4, 1.5);
  /* Handrad: drei Arme mit Knauf */
  const arm = w => {
    g.save(); g.translate(m, m); g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 9; g.shadowOffsetY = 6; g.rotate(w);
    const l = klemme(.5 + Math.sin(L - w) * .38, .1, .9), q = g.createLinearGradient(0, -5.5, 0, 5.5);
    q.addColorStop(0, '#2a2731'); q.addColorStop(l, '#f4f1fb'); q.addColorStop(klemme(l + .22, 0, .96), '#8d8798'); q.addColorStop(1, '#1b1922');
    g.fillStyle = q; g.beginPath(); g.roundRect(0, -4.6, 56, 9.2, 4.6); g.fill(); g.restore();
    const x = m + Math.cos(w) * 57, y = m + Math.sin(w) * 57;
    const k = g.createRadialGradient(x + Math.cos(L) * 3.6, y + Math.sin(L) * 3.6, .4, x, y, 9);
    k.addColorStop(0, '#fff'); k.addColorStop(.25, '#cdc7da'); k.addColorStop(.7, '#5d5868'); k.addColorStop(1, '#1a1820');
    g.save(); g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 7; g.shadowOffsetY = 5; g.fillStyle = k; g.beginPath(); g.arc(x, y, 9, 0, TAU); g.fill(); g.restore();
  };
  for (let i = 0; i < 3; i++) arm(z.rad - Math.PI / 2 + i / 3 * TAU);
  g.save(); g.shadowColor = 'rgba(0,0,0,.65)'; g.shadowBlur = 8; g.shadowOffsetY = 4; scheibe(g, m, m, 21, L, 52, 226); g.restore(); fase(g, m, m, 20.4, 1.2);
  g.save(); g.strokeStyle = `rgba(178,132,255,${.55 + z.glut * .45})`; g.shadowColor = '#9b6bff'; g.shadowBlur = 5 + z.glut * 20; g.lineWidth = 1.3 + z.glut; g.beginPath(); g.arc(m, m, 13.5, 0, TAU); g.stroke(); g.restore();
  scheibe(g, m, m, 9, L + .4, 40, 200); fase(g, m, m, 8.6, .9);
  g.fillStyle = '#f7c948'; g.beginPath(); g.moveTo(m - 5, 2); g.lineTo(m + 5, 2); g.lineTo(m, 12); g.closePath(); g.fill();   // Marke
}

/* Baut Wand, Tür und Drehwerk in die Sperr-Ebene. Liefert die Handgriffe für das Tastenfeld. */
export function tresorwerk(ebene) {
  const $ = s => ebene.querySelector(s); const wand = $('.tw-wand'), tuer = $('.tresor-tuer'), blatt = $('.tw-blatt'), riegel = $('.tw-riegel'), rad = $('.tresor-rad');
  const gRad = leinwand(rad, RAD, RAD); let R = 0; bolzenBauen(riegel);
  const struktur = document.createElement('canvas'); riefen(leinwand(struktur, RAD, RAD), RAD / 2, RAD / 2, 22, 70, .2);
  const z = { skala: 0, rad: 0, licht: -2.2, glut: 0 }, ziel = { skala: 0, rad: 0, licht: -2.2 };
  let lauf = 0, letzte = 0, offenSeit = 0, zu = false, warte = 0;
  function messen() {
    R = tuerRadius(window.innerHeight);
    tuer.style.width = tuer.style.height = R * 2 + 'px';
    wandMalen(wand, window.innerWidth, window.innerHeight, R); tuerblattMalen(blatt, R);
    bolzenStellen(riegel, R, 0); radMalen(gRad, struktur, z);
  }
  function bild(t) {
    lauf = 0; if (zu) return; const dt = Math.min(.05, (t - letzte) / 1000 || .016); letzte = t; let weiter = false;
    if (offenSeit) {
      const p = klemme((t - offenSeit) / ZEITEN.werk, 0, 1), e = weich(p);
      z.rad = ziel.rad + e * TAU * 1.5; z.skala = ziel.skala - e * TAU * .6; z.glut = e;
      bolzenStellen(riegel, R, klemme((p - .3) / .7, 0, 1)); weiter = p < 1;
    } else {
      for (const [k, tempo] of [['skala', 5], ['rad', 9], ['licht', 6]]) {   // Skala schwer, Handrad leicht
        const d = ziel[k] - z[k]; if (Math.abs(d) > .0006) { z[k] += d * (1 - Math.exp(-tempo * dt)); weiter = true; } else z[k] = ziel[k];
      }
    }
    radMalen(gRad, struktur, z); if (weiter) anstossen();
  }
  function anstossen() { if (!lauf && !zu) lauf = requestAnimationFrame(bild); }
  const wecken = () => { if (!lauf) { letzte = performance.now(); anstossen(); } };
  /* Das Licht folgt der Maus ein wenig, sonst liegt alles still */
  const maus = ev => { if (ruhig() || offenSeit) return; ziel.licht = -2.2 + (ev.clientX / window.innerWidth - .5) * .9; wecken(); };
  const groesse = () => { clearTimeout(warte); warte = setTimeout(() => { if (!zu && !offenSeit) messen(); }, 80); };
  window.addEventListener('mousemove', maus, { passive: true }); window.addEventListener('resize', groesse);
  messen();
  return {
    drehen(n) { ziel.skala -= n * .47; ziel.rad += n * .62; if (ruhig()) { z.skala = ziel.skala; z.rad = ziel.rad; } wecken(); },
    oeffnen() { ziel.rad = z.rad; ziel.skala = z.skala; offenSeit = performance.now(); wecken(); },
    stopp() { zu = true; cancelAnimationFrame(lauf); clearTimeout(warte); window.removeEventListener('mousemove', maus); window.removeEventListener('resize', groesse); }
  };
}
