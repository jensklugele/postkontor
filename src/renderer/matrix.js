/* Postkontor – Matrix-Regen im ganzen Knopf der KI-Helfer. Der Regen ist die Rückmeldung:
   kein Regen = nicht verbunden · ruhiger lila Regen = verbunden und bereit · goldener, schnellerer Regen = arbeitet gerade.
   Ein gemeinsamer, ruhiger Takt (≈ 14 Bilder pro Sekunde); pausiert, wenn das Fenster verdeckt ist,
   und bleibt stehen, wenn Windows „Animationen reduzieren“ eingestellt hat. */
window.KiMatrix = (function () {
  const LILA = ['#ddd6fe', '#c4b5fd', '#a78bfa', '#8b5cf6'];
  const GOLD = ['#fff3bf', '#f7d35c', '#f2c94c', '#e0b030'];
  const ZEICHEN = 'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜ0123456789';
  const still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const GRUND = 'rgba(20,19,24,';
  const alle = new Set();
  let zuletzt = 0;
  const zufall = () => ZEICHEN[(Math.random() * ZEICHEN.length) | 0];

  function messen(s) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = s.canvas.clientWidth, h = s.canvas.clientHeight;
    if (!w || !h) return false;
    if (w === s.w && h === s.h) return true;
    s.w = w; s.h = h;
    s.canvas.width = Math.round(w * dpr); s.canvas.height = Math.round(h * dpr);
    s.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    s.schrift = Math.max(7, Math.min(11, Math.round(h / 3.4)));
    s.spalten = Math.max(4, Math.floor(w / (s.schrift * 0.95)));
    s.y = Array.from({ length: s.spalten }, () => Math.random() * -h * 1.5);
    s.tempo = Array.from({ length: s.spalten }, () => 0.25 + Math.random() * 0.45);
    s.ctx.fillStyle = GRUND + '1)'; s.ctx.fillRect(0, 0, w, h);
    return true;
  }

  function zustand(s) {
    const k = s.wirt && s.wirt.classList;
    if (!k) return 'bereit';
    if (k.contains('aktiv') || k.contains('denkt')) return 'arbeitet';
    return k.contains('bereit') ? 'bereit' : 'aus';
  }

  function malen(s) {
    if (!messen(s)) return;
    const { ctx, w, h, schrift, spalten } = s;
    const z = zustand(s);
    ctx.fillStyle = GRUND + (z === 'aus' ? '0.5)' : '0.22)'); ctx.fillRect(0, 0, w, h);
    if (z === 'aus') return;
    const f = z === 'arbeitet' ? GOLD : LILA, schnell = z === 'arbeitet' ? 1.9 : 1;
    ctx.font = `600 ${schrift}px "Segoe UI", Arial, sans-serif`; ctx.textBaseline = 'top';
    const breite = w / spalten;
    for (let i = 0; i < spalten; i++) {
      const x = i * breite + (breite - schrift * 0.7) / 2;
      ctx.globalAlpha = z === 'arbeitet' ? 0.75 : 0.5; ctx.fillStyle = '#fff'; ctx.fillText(zufall(), x, s.y[i]);
      ctx.globalAlpha = z === 'arbeitet' ? 0.6 : 0.4; ctx.fillStyle = f[i % f.length]; ctx.fillText(zufall(), x, s.y[i] - schrift);
      ctx.globalAlpha = 1;
      s.y[i] += schrift * s.tempo[i] * schnell;
      if (s.y[i] > h + schrift && Math.random() > 0.55) s.y[i] = -schrift * (1 + Math.random() * 4);
    }
  }

  function takt(t) {
    requestAnimationFrame(takt);
    if (document.hidden || t - zuletzt < 70) return;
    zuletzt = t;
    for (const s of alle) {
      if (!s.canvas.isConnected) { alle.delete(s); continue; }
      if (still) { if (!s.gemalt) s.gemalt = messen(s); continue; }
      malen(s);
    }
  }
  requestAnimationFrame(takt);

  return {
    /* canvas: die Regenfläche; wirt: der Knopf – seine Klassen bereit / aktiv / denkt steuern den Regen */
    anbringen(canvas, wirt) { alle.add({ canvas, ctx: canvas.getContext('2d'), wirt, w: 0, h: 0 }); }
  };
})();
