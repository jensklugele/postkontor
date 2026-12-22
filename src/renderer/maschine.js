/* Googol-Maschine – nach Daniel de Bruin (2020): Zahnräder, jede Stufe 1 : 10. Beim Original sind es hundert Räder;
   damit sich das letzte einmal dreht, muss das erste ein Googol Mal herum, eine Eins mit hundert Nullen.
   Hier sind zwölf Räder zu sehen. Das erste dreht einmal in sechs Sekunden, das zweite in einer Minute, das dritte in zehn
   Minuten, danach wird es unsichtbar langsam. Gerechnet wird ab einem festen Startpunkt, darum läuft sie auch weiter,
   wenn der Rechner aus ist. */
(() => {
  const box = document.getElementById('maschine'); if (!box) return;
  const START = Date.UTC(2026, 11, 21, 0, 0, 0);       // Geburtstag von Postkontor
  const RUNDE_MS = 6000, STUFE = 10, RAEDER = 12;
  const NS = 'http://www.w3.org/2000/svg';
  const mk = (n, a = {}) => { const e = document.createElementNS(NS, n); for (const [k, v] of Object.entries(a)) e.setAttribute(k, v); return e; };

  const zahnrad = (r, zaehne) => {
    const innen = r * 0.8, d = [];
    for (let i = 0; i < zaehne; i++) {
      const a = (i / zaehne) * Math.PI * 2, b = Math.PI / zaehne;
      const pkt = (w, rr) => `${(Math.cos(w) * rr).toFixed(2)},${(Math.sin(w) * rr).toFixed(2)}`;
      d.push(`${i ? 'L' : 'M'}${pkt(a - b * 0.62, innen)} L${pkt(a - b * 0.4, r)} L${pkt(a + b * 0.4, r)} L${pkt(a + b * 0.62, innen)}`);
    }
    return d.join(' ') + ' Z';
  };

  /* Zahnrad als Ladezeichen fürs ganze Programm: window.zahnradLader() liefert ein kleines drehendes Rad */
  const ladePfad = zahnrad(10, 9);
  window.zahnradLader = () => { const s = mk('svg', { viewBox: '-11 -11 22 22', class: 'zahnrad-lader', 'aria-hidden': 'true' }); s.append(mk('path', { d: ladePfad }), mk('circle', { r: 3.2 })); return s; };
  const B = 214, H = 32, R = 7.6, ABST = 13.4, X0 = 14;
  const svg = mk('svg', { viewBox: `0 0 ${B} ${H}`, class: 'ms-bild', 'aria-hidden': 'true' });
  svg.append(mk('line', { x1: 2, y1: 16, x2: X0 + ABST * (RAEDER - 1), y2: 16, class: 'ms-achse' }));
  svg.append(mk('circle', { cx: 4, cy: 16, r: 3, class: 'ms-motor' }));
  const halter = mk('rect', { x: X0 + ABST * (RAEDER - 1) + R + 2, y: 6, width: 3, height: 20, rx: 1.5, class: 'ms-halter' });
  const raeder = [];
  for (let i = 0; i < RAEDER; i++) {
    const g = mk('g', { transform: `translate(${X0 + ABST * i} 16)` });
    const rad = mk('g', { class: 'ms-rad' });
    const t = i / (RAEDER - 1), mix = (a, b) => Math.round(a + (b - a) * t);
    const fuellung = `rgb(${mix(221, 112)},${mix(212, 106)},${mix(255, 126)})`;   // vorne hell lila-silbern, hinten stumpf grau
    rad.append(mk('path', { d: zahnrad(R, 9), fill: fuellung }), mk('circle', { r: R * 0.5, class: 'ms-ring' }), mk('circle', { r: 1.4, class: 'ms-nabe' }), mk('line', { x1: 0, y1: -1.4, x2: 0, y2: -R * 0.5, class: 'ms-speiche' }));
    g.append(rad); svg.append(g); raeder.push(rad);
  }
  svg.append(halter);
  box.append(svg, Object.assign(document.createElement('span'), { className: 'ms-name', textContent: 'Googol-Maschine' }));

  const zahl = (x) => x.toLocaleString('de-DE', { maximumSignificantDigits: 3 });
  /* Beim Abholen legt die Maschine zu: schneller, leuchtend in der Farbe des Postfachs, das gerade geholt wird */
  let extra = 0, tempo = 1, ziel = 1, letzt = performance.now();
  const p = window.post;
  if (p && p.beimStart) {
    p.beimStart(() => { ziel = 9; box.classList.add('arbeitet'); });
    p.beimFortschritt((f) => { if (f && f.farbe) box.style.setProperty('--ms-glut', f.farbe); });
    p.beimEnde(() => { ziel = 1; box.classList.remove('arbeitet'); box.classList.add('fertig'); setTimeout(() => box.classList.remove('fertig'), 1600); });
  }
  window.postkontorMaschine = { schnell: (an) => { ziel = an ? 9 : 1; box.classList.toggle('arbeitet', !!an); } };
  function stellen() {
    const jetzt = performance.now(), dt = Math.min(200, jetzt - letzt); letzt = jetzt;
    tempo += (ziel - tempo) * Math.min(1, dt / 600);           // sanft hoch- und herunterfahren
    extra += (tempo - 1) * dt / RUNDE_MS;
    const runden = (Date.now() - START) / RUNDE_MS + extra;   // Umdrehungen des ersten Rads seit dem Start
    raeder.forEach((rad, i) => {
      const u = runden / Math.pow(STUFE, i);
      const w = ((u % 1) * 360 * (i % 2 ? -1 : 1));          // benachbarte Räder drehen gegenläufig
      rad.setAttribute('transform', `rotate(${w.toFixed(i < 3 ? 2 : 6)})`);
    });
    if (Date.now() - (stellen.t || 0) < 2000) return; stellen.t = Date.now();
    box.title = `Googol-Maschine, nach Daniel de Bruin\nJede Stufe 1 : 10. Das erste Rad dreht einmal in 6 Sekunden, das zweite in einer Minute, das dritte in zehn Minuten.\n` +
      `Seit dem 21.12.2026 hat das erste Rad ${zahl(Math.floor(runden))} Runden gedreht, das zwölfte ${(runden / Math.pow(STUFE, RAEDER - 1)).toExponential(1).replace('.', ',')} einer Runde.\n` +
      `Beim Original mit hundert Rädern müsste das erste ein Googol Mal herum, eine Eins mit hundert Nullen, bis sich das letzte einmal dreht.`;
  }
  stellen();
  /* Flüssig drehen, aber sparsam: etwa 30 Bilder pro Sekunde, nur solange das Fenster sichtbar ist */
  const ruhig = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (ruhig) setInterval(stellen, 10000);
  else { let zuletzt = 0; const lauf = (t) => { if (t - zuletzt > (document.body.classList.contains('ruht') && !box.classList.contains('arbeitet') ? 1000 : 48) && !document.hidden) { zuletzt = t; stellen(); } requestAnimationFrame(lauf); }; requestAnimationFrame(lauf); }
})();
