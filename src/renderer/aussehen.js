/* Postkontor – Aussehen: Themen, Laserkanten, Glas und Zeilenhöhe. Gilt nur für diesen Rechner und wird sofort sichtbar. */
(() => {
  const KEY = 'pk-aussehen', NORMAL = { thema: 'kontor', kanten: 'ruhig', glas: 'klar', dichte: 'normal', rueck: '5', metall: 'bronze' }, W = document.documentElement;
  const WAHL = { thema: [['kontor', 'Kontor'], ['gold', 'Gold und Silber'], ['stahl', 'Stahl'], ['mitternacht', 'Mitternacht'], ['germaine', 'Germaine']], metall: [['gold', 'Gold'], ['bronze', 'Bronze'], ['silber', 'Silber']], kanten: [['aus', 'Aus'], ['ruhig', 'Ruhig'], ['kraeftig', 'Kräftig']], glas: [['klar', 'Klar'], ['matt', 'Matt']], dichte: [['normal', 'Normal'], ['eng', 'Eng']], rueck: [['0', 'Aus'], ['5', '5 Sek.'], ['10', '10 Sek.']] };
  let a = { ...NORMAL }; try { const g = JSON.parse(localStorage.getItem(KEY)) || {}; for (const k in WAHL) if (WAHL[k].some(([w]) => w === g[k])) a[k] = g[k]; } catch { /* Vorgabe */ }
  const setzen = () => { for (const k in WAHL) W.dataset[k] = a[k]; };
  setzen();

  /* Seide: ein paar hundert feine Linien, einmal gezeichnet. Danach kostet sie nichts mehr. */
  const c = document.createElement('canvas'); c.id = 'seide'; c.setAttribute('aria-hidden', 'true'); document.body.prepend(c);
  function seide() {
    const D = Math.min(devicePixelRatio || 1, 1.5), w = innerWidth, h = innerHeight, g = c.getContext('2d'), s = getComputedStyle(W), f = (n) => s.getPropertyValue(n).trim(); c.width = w * D; c.height = h * D; g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, w, h); if (a.thema === 'germaine') { klingen(g, w, h, f); return; } g.globalCompositeOperation = 'lighter';
    const band = (y0, hoehe, anzahl, farbe, staerke, p) => { for (let i = 0; i < anzahl; i++) { const u = i / anzahl, l = g.createLinearGradient(0, 0, w, 0), hell = staerke * (.35 + .65 * Math.pow(Math.sin(u * Math.PI), 2)) * (i % 9 === 4 ? 2.1 : 1); l.addColorStop(0, `rgba(${farbe},0)`); l.addColorStop(.18 + .2 * Math.sin(p), `rgba(${farbe},${hell})`); l.addColorStop(.62, `rgba(${farbe},${hell * .35})`); l.addColorStop(.86, `rgba(${farbe},${hell * .9})`); l.addColorStop(1, `rgba(${farbe},0)`); g.strokeStyle = l; g.lineWidth = .9; g.beginPath();
      for (let x = -20; x <= w + 20; x += 14) { const q = x / w, y = y0 + (u - .5) * hoehe * (.35 + .65 * Math.sin(q * 3.1 + p) ** 2) + Math.sin(q * 4.2 + p + u * 1.5) * h * .085 + Math.sin(q * 9 + p * 2 - u * 2.2) * h * .022; x < 0 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); } };
    band(h * .22, h * .42, 70, f('--ak2'), .42, .6); band(h * .62, h * .55, 84, f('--ak'), .46, 2.3); band(h * .9, h * .34, 46, f('--ak3'), .26, 4.1); if (a.thema !== 'stahl') band(h * .45, h * .10, 12, '242,201,76', .46, 1.5); else band(h * .45, h * .12, 14, '255,255,255', .34, 1.5);
  }
  /* Germaine: schwarze Wellen wie gefalteter Stahl. Jede Falte läuft oben in eine scharfe Kante aus, nur dort fällt Licht vom Metall darauf */
  function klingen(g, w, h, f) {
    for (let k = 0; k < 9; k++) {
      const weiss = k % 3 === 1, m = weiss ? '255,255,255' : f('--ak2'), hell = weiss ? '255,255,255' : f('--ak3');
      const y0 = h * (.06 + k * .125), hoch = h * (.10 + .03 * Math.sin(k * 1.7)), n = 1.25 + .22 * Math.sin(k * 2.3), ph = k * .37 + .2 * Math.sin(k), P = [];
      for (let x = -10; x <= w + 10; x += 6) { const q = x / w * n + ph, z = q - Math.floor(q), grat = z < .62 ? Math.pow(z / .62, 1.9) : Math.pow((1 - z) / .38, 1.45); P.push([x, y0 + hoch * .5 - grat * hoch - x / w * h * .07]); }
      const fl = g.createLinearGradient(0, y0 - hoch * .6, 0, y0 + hoch * 1.7); fl.addColorStop(0, '#26262b'); fl.addColorStop(.16, '#121215'); fl.addColorStop(.5, '#050506'); fl.addColorStop(1, '#000'); g.fillStyle = fl; g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.lineTo(w + 10, h + 10); g.lineTo(-10, h + 10); g.closePath(); g.fill();
      for (let i = 1; i < P.length; i++) { const steil = (P[i - 1][1] - P[i][1]) / 6, oben = Math.max(0, 1 - (P[i][1] + P[i][0] / w * h * .07 - (y0 - hoch * .5)) / (hoch * .8)), l = Math.pow(oben, 2.2) * (steil > 0 ? 1 : .45); if (l < .01) continue; g.strokeStyle = `rgba(${oben > .93 ? hell : m},${(.10 + .85 * l).toFixed(3)})`; g.lineWidth = .5 + 1.1 * l; g.beginPath(); g.moveTo(...P[i - 1]); g.lineTo(...P[i]); g.stroke(); }
      for (let t = 1; t < 7; t++) { g.strokeStyle = `rgba(${m},${.075 - t * .009})`; g.lineWidth = .7; g.beginPath(); P.forEach(([x, y], i) => { const Y = y + t * (7 + t * 1.6); i ? g.lineTo(x, Y) : g.moveTo(x, Y); }); g.stroke(); }
    }
  }
  let uhr = 0; addEventListener('resize', () => { clearTimeout(uhr); uhr = setTimeout(seide, 180); }); seide();

  const rahmen = document.querySelector('.rahmen'); for (const t of [1, 2, 3]) { const k = document.createElement('div'); k.className = 'tafel-kante'; k.dataset.t = t; k.setAttribute('aria-hidden', 'true'); rahmen.append(k); }

  /* ---------- Fenster „Aussehen“ ---------- */
  const $ = (s) => document.querySelector(s), api = () => window.pkPost || (window.pk && window.pk.api);
  const merken = () => { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch { /* ohne Speicher */ } setzen(); seide(); zeigen(); };
  let hinweis = true;
  function gruppe(box, werte, stand, tun, klasse = '') {
    const da = box.querySelector(':focus') && document.activeElement.dataset.w;
    box.replaceChildren(...werte.map(([w, t]) => { const b = document.createElement('button'), an = w === stand; b.type = 'button'; b.className = klasse; b.dataset.w = w; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(an)); b.tabIndex = an ? 0 : -1; if (klasse) b.append(document.createElement('i')); b.append(t); b.addEventListener('click', () => tun(w)); return b; }));
    box.onkeydown = (e) => { const r = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!r) return; e.preventDefault(); const i = werte.findIndex(([w]) => w === stand), n = werte[(i + r + werte.length) % werte.length][0]; box.querySelector(`[data-w="${n}"]`).focus(); tun(n); };
    if (da) { const b = box.querySelector(`[data-w="${stand}"]`); if (b) b.focus(); }
  }
  function zeigen() {
    gruppe($('#as-themen'), WAHL.thema, a.thema, (w) => { a.thema = w; merken(); }, 'thema');
    for (const k of ['kanten', 'glas', 'dichte', 'rueck']) gruppe($('#as-' + k), WAHL[k], a[k], (w) => { a[k] = w; merken(); });
    $('#as-metall-box').hidden = a.thema !== 'germaine'; gruppe($('#as-metall'), WAHL.metall, a.metall, (w) => { a.metall = w; merken(); });
    gruppe($('#as-hinweis'), [['an', 'Ein'], ['aus', 'Aus']], hinweis ? 'an' : 'aus', async (w) => { hinweis = w === 'an'; zeigen(); if (api().postHinweis) await api().postHinweis(hinweis); });
  }
  const schoner = () => gruppe($('#as-schoner'), [['an', 'Ein'], ['aus', 'Aus'], ['probe', 'Ansehen']], window.schoner.an() ? 'an' : 'aus', (w) => { if (w === 'probe') { $('#aussehen').close(); setTimeout(() => window.schoner.beginnen(true), 350); } else { window.schoner.setzen(w === 'an'); schoner(); } });
  const jahresuhr = () => gruppe($('#as-uhr'), [['aus', 'Aus'], ['wechsel', 'Wechselnd'], ['sekunden', 'Sekunden'], ['uhr', 'Wochen']], window.pkUhr.uhrWahl(), (w) => { window.pkUhr.uhrSetzen(w); jahresuhr(); });
  $('#as-normal').addEventListener('click', () => { a = { ...NORMAL }; merken(); });
  window.rueckholzeit = () => Number(a.rueck) || 0;
  window.aussehenOeffnen = async () => { try { if (api().postHinweis) hinweis = await api().postHinweis(); } catch { /* Vorgabe */ } zeigen(); if (window.schoner) schoner(); if (window.pkUhr) jahresuhr(); $('#aussehen').showModal(); };
})();
