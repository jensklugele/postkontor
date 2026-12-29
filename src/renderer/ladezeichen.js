/* Kleines drehendes Zahnrad als Ladezeichen fürs ganze Programm: window.zahnradLader() */
(() => {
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
  const ladePfad = zahnrad(10, 9);
  window.zahnradLader = () => { const s = mk('svg', { viewBox: '-11 -11 22 22', class: 'zahnrad-lader', 'aria-hidden': 'true' }); s.append(mk('path', { d: ladePfad }), mk('circle', { r: 3.2 })); return s; };
})();
