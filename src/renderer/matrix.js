/* Postkontor – feiner Pixel-Regen im ganzen Knopf der KI-Helfer (kleine Kästchen, ruhig wie in Kontor).
   Rückmeldung: kein Regen = nicht verbunden · ruhiger lila Regen = bereit · goldener Regen = arbeitet gerade.
   Läuft zeitbasiert (Pixel pro Sekunde), pausiert bei verdecktem Fenster, Standbild bei „Animationen reduzieren“. */
window.KiMatrix = (function () {
  const still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ABSTAND = 6, GROESSE = 1.6;
  const FARBE = { bereit: [[237, 233, 254], [167, 139, 250]], arbeitet: [[255, 243, 191], [242, 201, 76]] };
  const alle = new Set();
  let zuletzt = 0;

  const neu = (h) => ({ y: Math.random() * h, v: 5 + Math.random() * 9, l: 3 + Math.floor(Math.random() * 5) });
  function messen(s) {
    const w = s.canvas.clientWidth, h = s.canvas.clientHeight;
    if (!w || !h) return false;
    if (w === s.w && h === s.h) return true;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    s.w = w; s.h = h; s.canvas.width = Math.round(w * dpr); s.canvas.height = Math.round(h * dpr);
    s.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    s.spalten = Array.from({ length: Math.ceil(w / ABSTAND) }, () => neu(h));
    return true;
  }
  function zustand(s) {
    const k = s.wirt && s.wirt.classList;
    if (!k) return 'bereit';
    if (k.contains('aktiv') || k.contains('denkt')) return 'arbeitet';
    return k.contains('bereit') ? 'bereit' : 'aus';
  }
  function malen(s, dt) {
    if (!messen(s)) return;
    const { ctx: g, w, h } = s; g.clearRect(0, 0, w, h);
    const z = zustand(s); if (z === 'aus') return;          // nicht verbunden: kein Regen
    const [kopf, farbe] = FARBE[z], tempo = z === 'arbeitet' ? 2.2 : 1;
    s.spalten.forEach((p, i) => {
      p.y += p.v * tempo * dt;
      if (p.y - p.l * ABSTAND > h) Object.assign(p, neu(h), { y: -Math.random() * h * 0.6 });
      const x = Math.round(i * ABSTAND + ABSTAND / 2 - GROESSE / 2);
      for (let k = 0; k < p.l; k++) {
        const y = Math.round(p.y - k * ABSTAND); if (y < -2 || y > h + 2) continue;
        const a = k === 0 ? 0.85 : 0.42 * (1 - k / p.l);
        const c = k === 0 ? kopf : farbe;
        g.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${a})`;
        const q = k === 0 ? GROESSE + 0.6 : GROESSE;      // kleine Kästchen statt Punkte
        g.fillRect(x, y, q, q);
      }
    });
  }
  function takt(t) {
    requestAnimationFrame(takt);
    if (document.hidden || document.body.classList.contains('ruht') || t - zuletzt < 48) return;   // 20 Bilder je Sekunde genügen dem ruhigen Regen
    const dt = Math.min(0.06, (t - zuletzt) / 1000 || 0.016); zuletzt = t;
    for (const s of alle) {
      if (!s.canvas.isConnected) { alle.delete(s); continue; }
      malen(s, still ? 0 : dt);
    }
  }
  requestAnimationFrame(takt);
  return { anbringen(canvas, wirt) { alle.add({ canvas, ctx: canvas.getContext('2d'), wirt, w: 0, h: 0 }); } };
})();
