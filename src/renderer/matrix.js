/* Postkontor – kleiner Matrix-Regen in den Zeichen der KI-Helfer.
   Ein gemeinsamer, ruhiger Takt (≈ 14 Bilder pro Sekunde) für alle Zeichen; pausiert, wenn das Fenster verdeckt ist,
   und bleibt stehen, wenn Windows „Animationen reduzieren“ eingestellt hat. */
window.KiMatrix = (function () {
  const FARBEN = {
    mistral: ['#ffd800', '#ffaf00', '#ff8205', '#fa500f', '#e10500'],
    qwen: ['#ddd6fe', '#a99cff', '#7c6cff', '#615ced'],
    claude: ['#f6d5c4', '#eaa183', '#d97757', '#c2613f'],
    kontor: ['#fff1b8', '#f2c94c', '#e0b030', '#c9971b']
  };
  const ZEICHEN = 'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜ0123456789';
  const still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const alle = new Set();
  let zuletzt = 0;

  function neu(canvas, art) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const g = canvas.clientWidth || 26;
    canvas.width = Math.round(g * dpr); canvas.height = Math.round(g * dpr);
    const schrift = Math.max(5, Math.round(g / 4.2));
    const spalten = Math.max(3, Math.floor(g / (schrift * 0.82)));
    const s = { canvas, ctx: canvas.getContext('2d'), art, dpr, g, schrift, spalten,
      y: Array.from({ length: spalten }, () => Math.random() * -g), tempo: Array.from({ length: spalten }, () => 0.35 + Math.random() * 0.55) };
    s.ctx.scale(dpr, dpr);
    s.ctx.fillStyle = '#0d0c10'; s.ctx.fillRect(0, 0, g, g);
    alle.add(s);
    if (still) malen(s, true);
  }

  function malen(s, ganz) {
    const { ctx, g, schrift, spalten } = s;
    const f = FARBEN[s.art] || FARBEN.kontor;
    ctx.fillStyle = ganz ? '#0d0c10' : 'rgba(13,12,16,0.28)'; ctx.fillRect(0, 0, g, g);
    ctx.font = `600 ${schrift}px "Segoe UI", Arial, sans-serif`; ctx.textBaseline = 'top';
    const breite = g / spalten;
    for (let i = 0; i < spalten; i++) {
      const z = ZEICHEN[(Math.random() * ZEICHEN.length) | 0];
      const x = i * breite + (breite - schrift * 0.7) / 2;
      if (ganz) { for (let y = 0; y < g; y += schrift) { ctx.fillStyle = f[(i + y) % f.length]; ctx.globalAlpha = 0.5; ctx.fillText(ZEICHEN[(Math.random() * ZEICHEN.length) | 0], x, y); } ctx.globalAlpha = 1; continue; }
      ctx.fillStyle = '#fff'; ctx.globalAlpha = 0.9; ctx.fillText(z, x, s.y[i]);          // helle Spitze
      ctx.fillStyle = f[i % f.length]; ctx.globalAlpha = 0.75; ctx.fillText(ZEICHEN[(Math.random() * ZEICHEN.length) | 0], x, s.y[i] - schrift);
      ctx.globalAlpha = 1;
      s.y[i] += schrift * s.tempo[i];
      if (s.y[i] > g + schrift && Math.random() > 0.6) s.y[i] = -schrift * (1 + Math.random() * 3);
    }
  }

  function takt(t) {
    requestAnimationFrame(takt);
    if (still || document.hidden || t - zuletzt < 70) return;
    zuletzt = t;
    for (const s of alle) { if (!s.canvas.isConnected) { alle.delete(s); continue; } malen(s, false); }
  }
  requestAnimationFrame(takt);

  return { anbringen(canvas, art) { requestAnimationFrame(() => neu(canvas, art)); } };
})();
