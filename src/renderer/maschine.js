/* „Machine with Concrete“ – nach der Skulptur von Arthur Ganson: zwölf Zahnräder, jede Stufe 1 : 50.
   Hier dreht das erste Rad einmal in fünf Minuten, im Takt des Abholens. Gerechnet wird ab einem festen Startpunkt,
   darum läuft die Maschine auch weiter, wenn der Rechner aus ist: Beim Öffnen steht jedes Rad dort, wo es jetzt stünde.
   Das letzte Rad steckt im Beton. Bis es sich einmal dreht, vergehen rund 46 Billionen Jahre. */
(() => {
  const box = document.getElementById('maschine'); if (!box) return;
  const START = Date.UTC(2026, 11, 21, 0, 0, 0);       // Geburtstag von Postkontor
  const RUNDE_MS = 5 * 60 * 1000, STUFE = 50, RAEDER = 12;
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

  const B = 214, H = 32, R = 7.6, ABST = 13.4, X0 = 14;
  const svg = mk('svg', { viewBox: `0 0 ${B} ${H}`, class: 'ms-bild', 'aria-hidden': 'true' });
  svg.append(mk('line', { x1: 2, y1: 16, x2: X0 + ABST * (RAEDER - 1), y2: 16, class: 'ms-achse' }));
  svg.append(mk('circle', { cx: 4, cy: 16, r: 3, class: 'ms-motor' }));
  const beton = mk('rect', { x: X0 + ABST * (RAEDER - 1) - 1, y: 3, width: 26, height: 26, rx: 3, class: 'ms-beton' });
  const raeder = [];
  for (let i = 0; i < RAEDER; i++) {
    const g = mk('g', { transform: `translate(${X0 + ABST * i} 16)` });
    const rad = mk('g', { class: 'ms-rad' });
    const t = i / (RAEDER - 1), mix = (a, b) => Math.round(a + (b - a) * t);
    const fuellung = `rgb(${mix(221, 112)},${mix(212, 106)},${mix(255, 126)})`;   // vorne hell lila-silbern, hinten stumpf grau
    rad.append(mk('path', { d: zahnrad(R, 9), fill: fuellung }), mk('circle', { r: R * 0.5, class: 'ms-ring' }), mk('circle', { r: 1.4, class: 'ms-nabe' }), mk('line', { x1: 0, y1: -1.4, x2: 0, y2: -R * 0.5, class: 'ms-speiche' }));
    g.append(rad); svg.append(g); raeder.push(rad);
  }
  svg.append(beton);
  box.append(svg, Object.assign(document.createElement('span'), { className: 'ms-name', textContent: 'Machine with Concrete' }));

  const zahl = (x) => x.toLocaleString('de-DE', { maximumSignificantDigits: 3 });
  function stellen() {
    const runden = (Date.now() - START) / RUNDE_MS;          // Umdrehungen des ersten Rads seit dem Start
    raeder.forEach((rad, i) => {
      const u = runden / Math.pow(STUFE, i);
      const w = ((u % 1) * 360 * (i % 2 ? -1 : 1));          // benachbarte Räder drehen gegenläufig
      rad.setAttribute('transform', `rotate(${w.toFixed(i < 3 ? 2 : 6)})`);
    });
    const letztes = runden / Math.pow(STUFE, RAEDER - 1);
    const jahre = (RUNDE_MS * Math.pow(STUFE, RAEDER - 1)) / (365.25 * 864e5);
    box.title = `Machine with Concrete, nach Arthur Ganson\nZwölf Räder, jede Stufe 1 : 50. Das erste dreht einmal in 5 Minuten, im Takt des Abholens.\n` +
      `Das erste Rad hat seit dem 21.12.2026 ${zahl(Math.floor(runden))} Runden gedreht.\n` +
      `Das letzte Rad steckt im Beton: ${letztes.toExponential(2).replace('.', ',')} einer Umdrehung. Für eine ganze bräuchte es rund ${zahl(jahre / 1e12)} Billionen Jahre, gut dreitausendmal so lange, wie es das Universum gibt.`;
  }
  stellen();
  const ruhig = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  setInterval(stellen, ruhig ? 10000 : 250);
})();
