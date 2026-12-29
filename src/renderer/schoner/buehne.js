/* Postkontor – Bildschirmschoner: die Bühne.
   Das echte Fenster wird ausgeblendet und durch eine gezeichnete Kopie ersetzt: Tafeln, Knöpfe und Mailzeilen an denselben Stellen, Mails aber nur als Striche.
   So kann nie etwas lesbar sein und nichts wirklich kaputtgehen. Aufwachen heißt: Leinwand weg, fertig.
   Szenen sind kleine Drehbücher (Generatoren): jedes yield ist ein sechzigstel Sekunde. */
(() => {
  const F = window.schonerFiguren, { klemm, misch, zufall } = F, TAU = Math.PI * 2, DT = 1 / 60;
  const weich = (x) => { x = klemm(x); return x * x * (3 - 2 * x); }, feder = (x) => { x = klemm(x); return x === 0 || x === 1 ? x : 1 - Math.pow(2, -9 * x) * Math.cos(x * TAU * 1.6); };

  function buehneNeu() {
    const c = document.createElement('canvas'); c.id = 'schoner'; c.setAttribute('aria-hidden', 'true'); const g = c.getContext('2d'); const W = innerWidth, H = innerHeight, D = Math.min(devicePixelRatio || 1, 1.75); c.width = W * D; c.height = H * D;
    const U = klemm(Math.min(W / 1500, H / 850), .55, 1.6), BODEN = H - 16 * U;
    const w = { W, H, U, BODEN, c, g, t: 0, sicht: 0, beben: 0, laeufer: [], teile: [], tafeln: [], knoepfe: [], zeilen: [], ordner: [], extra: new Set(), wach: false };

    /* ---------- Kopie der Oberfläche ---------- */
    const kasten = (e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; };
    const ding = (r, mehr) => { const d = { x: r.x + r.w / 2, y: r.y + r.h / 2, w: r.w, h: r.h, dreh: 0, sx: 1, sy: 1, vx: 0, vy: 0, vd: 0, ...mehr }; d.heim = { x: d.x, y: d.y, dreh: 0 }; return d; };
    for (const s of ['.leiste', '.liste', '.lesen']) { const e = document.querySelector(s); if (e && e.offsetWidth) w.tafeln.push(ding(kasten(e), { kipp: 0 })); }
    for (const [s, art, text] of [['.banner-haus', 'glas', 'Start'], ['#neu', 'gold', 'E-Mail schreiben'], ['#abholen', 'gruen', 'Abholen']]) { const e = document.querySelector(s); if (e && e.offsetWidth) w.knoepfe.push(ding(kasten(e), { art, text, name: s })); }
    const st = document.querySelector('.banner-apps'); const heimE = (() => { const e = document.querySelector('#kc-mistral, .kc, [data-ki], .banner-apps > button'); const r = e && e.offsetWidth ? kasten(e) : st ? { x: kasten(st).x + kasten(st).w - 220, y: 8, w: 200, h: 36 } : { x: W - 240, y: 8, w: 200, h: 36 }; return r; })();
    w.pille = ding(heimE, { art: 'glas', leer: true });
    if (st) [...st.children].forEach(e => { if (e.offsetWidth) { const r = kasten(e); if (Math.abs(r.x - heimE.x) > 4) w.knoepfe.push(ding(r, { art: 'glas', leer: true })); } });
    document.querySelectorAll('.leiste button, .leiste .konto').forEach((e, i) => { const r = kasten(e); if (r.h > 18 && r.h < 70 && r.w > 60 && r.y > 60 && r.y + r.h < H - 60 && !w.ordner.some(o => Math.abs(o.heim.y - r.y - r.h / 2) < 12 && Math.abs(o.heim.x - r.x - r.w / 2) < r.w / 2)) w.ordner.push(ding(r, { i })); });
    const L = w.tafeln[1] || w.tafeln[0]; let mails = [...document.querySelectorAll('#mails .mail')].map(kasten).filter(r => r.h > 20 && r.y > 90 && r.y + r.h < H - 20).slice(0, 9);
    if (mails.length < 5 && L) mails = Array.from({ length: 8 }, (_, i) => ({ x: L.x - L.w / 2 + 14, y: 200 + i * 73, w: L.w - 28, h: 72 })).filter(r => r.y + r.h < H - 20);
    mails.forEach((r, i) => w.zeilen.push(ding(r, { i, brand: 0, neu: 1, farbe: ['#8b5cf6', '#f2c94c', '#34d399'][Math.floor(zufall(i + 2) * 3)], l1: .3 + zufall(i) * .3, l2: .45 + zufall(i + 40) * .35 })));

    const rund = (x, y, b, h, r) => { g.beginPath(); g.roundRect(x, y, b, h, r); };
    function malTafel(d) { g.save(); g.translate(d.x, d.y); if (d.kipp) { g.translate(d.w / 2 * Math.sign(d.kipp), d.h / 2); g.rotate(d.kipp); g.translate(-d.w / 2 * Math.sign(d.kipp), -d.h / 2); } const x = -d.w / 2, y = -d.h / 2, v = g.createLinearGradient(0, y, 0, -y); v.addColorStop(0, 'rgba(92,64,160,.42)'); v.addColorStop(.18, 'rgba(34,20,66,.55)'); v.addColorStop(1, 'rgba(40,20,86,.5)'); rund(x, y, d.w, d.h, 18); g.fillStyle = 'rgba(12,7,24,.72)'; g.fill(); g.fillStyle = v; g.fill(); const k = g.createLinearGradient(x, y, -x, -y); k.addColorStop(0, 'rgba(255,255,255,.4)'); k.addColorStop(.3, 'rgba(180,150,255,.22)'); k.addColorStop(.6, 'rgba(233,201,120,.55)'); k.addColorStop(1, 'rgba(255,255,255,.25)'); g.strokeStyle = k; g.lineWidth = 1.2; g.stroke(); if (d.innen) d.innen(); g.restore(); }
    function malKnopf(d) { g.save(); g.translate(d.x, d.y); g.rotate(d.dreh); g.scale(d.sx, d.sy); const x = -d.w / 2, y = -d.h / 2, r = Math.min(d.h / 2, d.art === 'glas' ? 13 : 99);
      const [a, b, s, tx] = { gold: ['#ffe88a', '#d9a92c', '#4ade80', '#1d1405'], gruen: ['#7df0b0', '#1f9e58', '#f2d04c', '#04200f'], glas: ['rgba(120,96,180,.42)', 'rgba(40,26,72,.6)', 'rgba(255,255,255,.26)', '#fff'] }[d.art];
      if (d.art !== 'glas') { g.shadowColor = a; g.shadowBlur = 16; } rund(x, y, d.w, d.h, r); const v = g.createLinearGradient(0, y, 0, -y); v.addColorStop(0, a); v.addColorStop(1, b); g.fillStyle = v; g.fill(); g.shadowBlur = 0; g.strokeStyle = s; g.lineWidth = d.art === 'glas' ? 1.1 : 2.2; g.stroke(); g.save(); rund(x, y, d.w, d.h, r); g.clip(); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(x, y, d.w, d.h * .42); g.restore();
      if (d.text) { g.fillStyle = tx; g.font = `600 ${Math.min(15, d.h * .4)}px Inter, system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(d.text, 0, 1); } else if (d.leer && !d.stumm) { g.fillStyle = 'rgba(230,220,255,.4)'; rund(x + d.w * .3, -4, d.w * .45, 8, 4); g.fill(); } g.restore(); }
    const strich = (x, y, b, h, f) => { g.fillStyle = f; rund(x, y, Math.max(1, b), h, h / 2); g.fill(); };
    function malOrdner(d) { g.save(); g.translate(d.x, d.y); g.rotate(d.dreh); strich(-d.w / 2 + 12, -7, 14, 14, 'rgba(200,180,255,.5)'); strich(-d.w / 2 + 38, -4, (d.w - 60) * (.35 + zufall(d.i) * .35), 8, 'rgba(225,214,250,.42)'); g.restore(); }
    function malZeile(d) {
      g.save(); g.translate(d.x, d.y); g.rotate(d.dreh); const x = -d.w / 2, y = -d.h / 2, voll = d.h; if (d.brand > 0) { g.beginPath(); g.moveTo(x, y - 4); g.lineTo(-x, y - 4); for (let i = 24; i >= 0; i--) { const u = i / 24, r = y + voll * (1 - d.brand * 1.25) + (zufall(i + d.i * 30) - .5) * voll * .34 + Math.sin(u * 17 + w.t * 6) * 3; g.lineTo(x + u * d.w, r); } g.closePath(); g.save(); if (d.brand < 1) { g.shadowColor = '#ff8a2a'; g.shadowBlur = 14; g.strokeStyle = '#ffb14a'; g.lineWidth = 2; g.stroke(); } g.restore(); g.clip(); }
      const n = klemm(d.neu * 2), m = klemm(d.neu * 2 - 1); if (d.neu > 0) { g.fillStyle = d.farbe; g.beginPath(); g.arc(x + 14, y + voll * .3, 4.5 * Math.min(1, d.neu * 4), 0, TAU); g.fill(); strich(x + 32, y + voll * .24, d.w * d.l1 * n, 9, 'rgba(240,232,255,.62)'); strich(x + 32, y + voll * .56, d.w * d.l2 * m, 8, 'rgba(200,186,232,.38)'); strich(-x - 52 * n, y + voll * .25, 42 * n, 7, 'rgba(200,186,232,.35)'); g.strokeStyle = 'rgba(255,255,255,.09)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + 32, -y); g.lineTo(-x, -y); g.stroke(); }
      g.restore();
    }

    /* ---------- Teilchen ---------- */
    const punkt = (f) => { const q = document.createElement('canvas'); q.width = q.height = 64; const k = q.getContext('2d'), v = k.createRadialGradient(32, 32, 0, 32, 32, 32); f.forEach(([a, b]) => v.addColorStop(a, b)); k.fillStyle = v; k.fillRect(0, 0, 64, 64); return q; };
    const P = { feuer: punkt([[0, 'rgba(255,240,190,.9)'], [.25, 'rgba(255,170,60,.62)'], [.6, 'rgba(210,60,30,.22)'], [1, 'rgba(120,20,60,0)']]), rauch: punkt([[0, 'rgba(170,160,190,.2)'], [1, 'rgba(120,110,140,0)']]), staub: punkt([[0, 'rgba(230,215,190,.32)'], [1, 'rgba(200,180,160,0)']]), licht: punkt([[0, 'rgba(255,255,255,1)'], [.2, 'rgba(220,190,255,.8)'], [1, 'rgba(140,90,250,0)']]), gold: punkt([[0, 'rgba(255,255,240,1)'], [.25, 'rgba(255,214,120,.8)'], [1, 'rgba(230,160,40,0)']]) };
    w.teil = (art, x, y, o = {}) => { if (w.teile.length < 700) w.teile.push({ art, x, y, vx: 0, vy: 0, g: 0, r: 10, r2: o.r || 10, d: 1, a: 0, ...o }); };
    w.wolke = (art, x, y, n, o = {}) => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = (o.v || 80) * U * (.3 + Math.random() * .7); w.teil(art, x, y, { vx: Math.cos(a) * v, vy: Math.sin(a) * v * (o.flach || 1) - (o.hoch || 0) * U, g: (o.g || 0) * U, r: (o.r || 14) * U * (.6 + Math.random() * .8), r2: (o.r2 || o.r || 14) * U, d: (o.d || .7) * (.6 + Math.random() * .7), reib: o.reib }); } };
    function malTeile() { for (let i = w.teile.length - 1; i >= 0; i--) { const p = w.teile[i]; const u = p.a / p.d; if (u >= 1) { w.teile.splice(i, 1); continue; }
        if (p.art === 'tropfen') { g.strokeStyle = `rgba(160,220,255,${.9 * (1 - u * .5)})`; g.lineWidth = p.r * .35; g.lineCap = 'round'; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * .022, p.y - p.vy * .022); g.stroke(); continue; }
        if (p.art === 'asche') { g.save(); g.translate(p.x, p.y); g.rotate(p.a * 3 + p.r); g.fillStyle = `rgba(${u < .3 ? '255,150,60' : '150,140,165'},${.7 * (1 - u)})`; g.fillRect(-p.r / 4, -p.r / 6, p.r / 2, p.r / 3); g.restore(); continue; }
        const r = misch(p.r, p.r2, u); g.globalCompositeOperation = p.art === 'rauch' || p.art === 'staub' ? 'source-over' : 'lighter'; g.globalAlpha = p.art === 'feuer' ? (1 - u) : Math.sin(Math.min(1, u * 1.15 + .12) * Math.PI) ; g.drawImage(P[p.art], p.x - r, p.y - r, r * 2, r * 2); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; } }
    const teileSchritt = () => { for (const p of w.teile) { p.a += DT; p.vy += p.g * DT; const q = p.reib ? 1 - p.reib * DT : 1; p.vx *= q; p.vy *= q; p.x += p.vx * DT; p.y += p.vy * DT; } };

    /* ---------- Schauspieler: Haltung in eigenen Maßen, x nach vorn, Ursprung zwischen den Füßen ---------- */
    function spieler(art, gross) {
      const a = { art, gross, x: -400, y: BODEN, nach: 1, da: false, dreh: 0, stauch: 0, gang: 0, hebt: 0, tempo: 0, _x: -400, rollt: 0, dr: 0, schwerter: null, z: { lid: .22, braue: .5, brauenHoch: 0, mund: .8, offen: 0, bx: .4, by: 0, sorge: .4, hlx: 0, hly: 0, hrx: 0, hry: 0, flx: 0, fly: 0, frx: 0, fry: 0 }, i: {}, hand: null, fuss: null };
      Object.assign(a.i, a.z); a.gesicht = (o) => Object.assign(a.z, o); a.haende = (l, r) => { a.hand = l || r ? [l, r] : null; }; a.fuesse = (l, r) => { a.fuss = l || r ? [l, r] : null; };
      a.welt = (x, y) => [a.x + a.nach * x * a.gross, a.y + y * a.gross]; a.lokal = (x, y) => [(x - a.x) * a.nach / a.gross, (y - a.y) / a.gross];
      return a;
    }
    const E = w.emmi = spieler('emmi', 122 * U), K = w.fussel = spieler('fussel', 46 * U); K.z.mund = K.i.mund = .4;
    const V = w.kranich = { da: false, x: 0, y: 0, vx: 0, vy: 0, gross: 50 * U, nach: 1, takt: 0, wild: 1, kurs: 0, roll: 0, angst: 0, brief: true };
    w.faden = null; w.schere = 0;

    function malEmmi() {
      const a = E; if (!a.da) return; const s = a.gross, v = klemm(Math.abs(a.tempo) / (330 * U)), ph = a.gang, luft = a.hebt > 2 * U, i = a.i;
      const schritt = (o) => { const q = ph + o; return [Math.cos(q) * .30 * v, -Math.max(0, Math.sin(q)) * .22 * v]; }, s1 = schritt(0), s2 = schritt(Math.PI), hub = Math.abs(Math.sin(ph)) * .05 * v;
      let fL = [-.62 + s1[0], s1[1]], fR = [.54 + s2[0], s2[1]]; if (luft) { fL = [-.52, .02]; fR = [.62, -.10]; } if (a.fuss) { if (a.fuss[0]) fL = a.fuss[0]; if (a.fuss[1]) fR = a.fuss[1]; }
      i.flx += (fL[0] - i.flx) * (a.fuss || luft ? .3 : .75); i.fly += (fL[1] - i.fly) * (a.fuss || luft ? .3 : .75); i.frx += (fR[0] - i.frx) * (a.fuss || luft ? .3 : .75); i.fry += (fR[1] - i.fry) * (a.fuss || luft ? .3 : .75);
      const hy = -.55 - hub + a.stauch * .22, sw = Math.sin(ph) * .22 * v, at = Math.sin(w.t * 2.2) * .015; let hL = [-.66 + sw, hy - .02 + at], hR = [.86 - sw, hy - .05 + at]; if (a.hand) { if (a.hand[0]) hL = typeof a.hand[0] === 'function' ? a.hand[0]() : a.hand[0]; if (a.hand[1]) hR = typeof a.hand[1] === 'function' ? a.hand[1]() : a.hand[1]; }
      for (const [k, q] of [['hlx', hL[0]], ['hly', hL[1]], ['hrx', hR[0]], ['hry', hR[1]]]) i[k] += (q - i[k]) * .28;
      g.save(); g.translate(a.x, a.y); g.scale(a.nach, 1); if (!luft) { g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(0, 3, s * .75, s * .05, 0, 0, TAU); g.fill(); } if (a.wirbel) { g.translate(0, -s * .55); g.rotate(a.wirbel); g.translate(0, s * .55); }
      F.emmi(g, { x: 0, y: hy * s, gross: s, dreh: a.dreh + v * .10, stauch: a.stauch, blick: [i.bx, i.by], lid: i.lid, braue: i.braue, brauenHoch: i.brauenHoch, mund: i.mund, offen: i.offen, fussL: [i.flx * s, i.fly * s], fussR: [i.frx * s, i.fry * s], handL: [i.hlx * s, i.hly * s], handR: [i.hrx * s, i.hry * s], ellR: a.ellR || (i.hry < hy - .45 ? 1 : -1), ellL: i.hly < hy - .45 ? -1 : 1, nach: 1 }, w.t); g.restore();
    }
    function malFussel() {
      const a = K; if (!a.da) return; const r = a.gross, v = klemm(Math.abs(a.tempo) / (200 * U)), ph = a.gang, i = a.i, roll = a.rollt, luft = a.hebt > 2 * U, mitte = -1.32 + roll * .32 - Math.abs(Math.sin(ph)) * .1 * v * (1 - roll) + a.stauch * .25;
      if (w.faden) F.fadenBild(g, w.faden, 4.2 * U);
      const s1 = [Math.cos(ph) * .42 * v, -Math.max(0, Math.sin(ph)) * .3 * v], s2 = [Math.cos(ph + Math.PI) * .42 * v, -Math.max(0, Math.sin(ph + Math.PI)) * .3 * v]; let fL = [-.42 + s1[0], s1[1]], fR = [.42 + s2[0], s2[1]], hL = [-1.3, mitte + .4 + Math.sin(ph) * .2 * v], hR = [1.3, mitte + .4 - Math.sin(ph) * .2 * v];
      if (luft) { fL = [-.45, -.05]; fR = [.5, -.15]; } if (roll > .5) { const m = (w2) => [Math.cos(w2) * .8, mitte + Math.sin(w2) * .8]; fL = m(1.9); fR = m(1.2); hL = m(2.9); hR = m(.2); } if (a.hand) { if (a.hand[0]) hL = typeof a.hand[0] === 'function' ? a.hand[0]() : a.hand[0]; if (a.hand[1]) hR = typeof a.hand[1] === 'function' ? a.hand[1]() : a.hand[1]; }
      for (const [k, q] of [['hlx', hL[0]], ['hly', hL[1]], ['hrx', hR[0]], ['hry', hR[1]]]) i[k] += (q - i[k]) * .3; for (const [k, q] of [['flx', fL[0]], ['fly', fL[1]], ['frx', fR[0]], ['fry', fR[1]]]) i[k] += (q - i[k]) * .7;
      g.save(); g.translate(a.x, a.y); g.scale(a.nach, 1); if (!luft) { g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(0, 3, r * .95, r * .1, 0, 0, TAU); g.fill(); }
      const o = F.fussel(g, { x: 0, y: mitte * r, gross: r, dreh: a.dr, stauch: a.stauch, blick: [i.bx, i.by], lid: i.lid > .3 ? i.lid : 0, sorge: i.sorge, mund: i.mund, offen: i.offen, fussL: [i.flx * r, i.fly * r], fussR: [i.frx * r, i.fry * r], handL: [i.hlx * r, i.hly * r], handR: [i.hrx * r, i.hry * r] }, w.t); g.restore(); a.anker = [a.x + a.nach * o.faden[0], a.y + o.faden[1]];
    }
    function malKranich() { if (!V.da) return; V.takt += DT * TAU * 1.9 * (.4 + .6 * V.wild); F.kranich(g, { x: V.x, y: V.y, gross: V.gross, schlag: .42 + Math.cos(V.takt) * .5 * V.wild, spitze: .36 + Math.cos(V.takt - .8) * .72 * V.wild, kurs: V.kurs, nach: V.nach, roll: V.roll, angst: V.angst, brief: V.brief }, w.t); }

    /* ---------- Drehbuch-Werkzeug ---------- */
    w.warte = function* (s) { for (let t = 0; t < s; t += DT) yield; };
    w.tween = function* (o, ziel, s, art = weich) { const a = {}; for (const k in ziel) a[k] = o[k]; for (let t = DT; t < s; t += DT) { const u = art(t / s); for (const k in ziel) o[k] = a[k] + (ziel[k] - a[k]) * u; yield; } for (const k in ziel) o[k] = ziel[k]; };
    w.geh = function* (a, x, v, halt = 0) { const r = Math.sign(x - a.x) || 1; a.nach = r; let q = Math.min(Math.abs(a.tempo), v); while ((x - a.x) * r > 1) { q = Math.min(v, q + v * 3.2 * DT, Math.max(40 * U, Math.sqrt(2 * v * 3.2 * Math.max(0, Math.abs(x - a.x) - halt)))); a.x += r * Math.min(Math.abs(x - a.x), q * DT); yield; } };
    w.spring = function* (a, x, hoch, s, boden = BODEN) { const x0 = a.x, y0 = a.y; if (Math.abs(x - x0) > 4) a.nach = Math.sign(x - x0); yield* w.tween(a, { stauch: .55 }, .16); a.stauch = -.35; for (let t = DT; t < s; t += DT) { const u = t / s; a.x = misch(x0, x, u); a.y = misch(y0, boden, u) - 4 * hoch * u * (1 - u); a.hebt = Math.max(0, boden - a.y); yield; } a.x = x; a.y = boden; a.hebt = 0; w.wolke('staub', x, boden, 8, { v: 90, flach: .25, r: 12, r2: 26, d: .5 }); a.stauch = .5; yield* w.tween(a, { stauch: 0 }, .35, feder); };
    w.roll = function* (x, v) { K.rollt = 0; K.nach = Math.sign(x - K.x) || 1; yield* w.tween(K, { rollt: 1, stauch: .25 }, .16); K.stauch = 0; yield* w.geh(K, x, v); yield* w.tween(K, { rollt: 0 }, .2); };
    w.zugleich = function* (...L) { let n = L; while (n.length) { n = n.filter(l => !l.next().done); if (n.length) yield; } };
    w.heim = function* (d, s = .5) { d.los = false; yield* w.tween(d, { x: d.heim.x, y: d.heim.y, dreh: Math.round(d.dreh / TAU) * TAU, sx: 1, sy: 1 }, s, (x) => weich(x)); d.dreh = 0; d.sx = 1.12; d.sy = .82; w.wolke('gold', d.x, d.y, 10, { v: 150, r: 5, d: .5 }); yield* w.tween(d, { sx: 1, sy: 1 }, .4, feder); };
    w.los = (gen) => { w.laeufer.push(gen); return gen; };
    /* Loser Gegenstand: fällt, rollt, prallt ab */
    const dingSchritt = (d) => { if (!d.los) return; d.vy += 1500 * U * DT; d.x += d.vx * DT; d.y += d.vy * DT; d.dreh += d.vd * DT; const cd = Math.abs(Math.cos(d.dreh)), sd = Math.abs(Math.sin(d.dreh)), hh = (d.w * sd + d.h * cd) / 2, hw = (d.w * cd + d.h * sd) / 2; if (d.y + hh > BODEN) { d.y = BODEN - hh; if (d.vy > 60 * U) { w.wolke('staub', d.x, BODEN, 4, { v: 60, flach: .3, r: 10, r2: 20, d: .4 }); d.vd = d.vx / (d.h * .9) * .8 + (Math.random() - .5) * 2; } d.vy *= -.52; if (Math.abs(d.vy) < 50 * U) { d.vy = 0; const ziel = Math.round(d.dreh / Math.PI) * Math.PI; d.dreh += (ziel - d.dreh) * .22; d.vd *= .8; } d.vx *= .985; } for (const v of [-1, 1]) { const wand = v < 0 ? 0 : W; if (!d.durch && (d.x + v * hw - wand) * v > 0) { d.x = wand - v * hw; d.vx *= -.66; d.vd *= -.7; } } };

    w.schritt = () => {
      w.t += DT; for (const l of [...w.laeufer]) if (l.next().done) w.laeufer.splice(w.laeufer.indexOf(l), 1);
      for (const a of [E, K]) { const dx = a.x - a._x; a.tempo = misch(a.tempo, dx / DT, .35); a._x = a.x; if (a === E) a.gang += Math.abs(dx) / (a.gross * .30); else { a.gang += Math.abs(dx) / (a.gross * .42); if (a.rollt > .3) a.dr += dx / a.gross * a.nach; } for (const k of ['lid', 'braue', 'brauenHoch', 'mund', 'offen', 'bx', 'by', 'sorge']) a.i[k] += (a.z[k] - a.i[k]) * .18; }
      for (const d of [...w.knoepfe, ...w.ordner, ...w.extra]) dingSchritt(d); teileSchritt(); w.beben *= .9; if (K.da && K.anker) { if (!w.faden) w.faden = F.fadenNeu(30, K.x, BODEN); F.fadenZug(w.faden, K.anker, BODEN, DT, 6.5 * U); }
    };
    w.malen = () => {
      g.setTransform(D, 0, 0, D, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, W, H); const v = g.createRadialGradient(W * .3, H * .2, 0, W * .5, H * .5, Math.max(W, H)); v.addColorStop(0, '#1d0f3c'); v.addColorStop(.55, '#0c0718'); v.addColorStop(1, '#06030d'); g.fillStyle = v; g.fillRect(0, 0, W, H);
      if (w.beben > .3) g.translate((Math.random() - .5) * w.beben, (Math.random() - .5) * w.beben); for (const d of w.tafeln) malTafel(d); for (const d of w.zeilen) malZeile(d); for (const d of w.ordner) if (!d.innen) malOrdner(d); malKnopf(w.pille); for (const d of w.knoepfe) malKnopf(d); for (const f of w.hinten || []) f(g);
      malKranich(); malEmmi(); malFussel(); for (const f of w.vorn || []) f(g); malTeile();
    };
    w.malKnopf = malKnopf; w.malZeile = malZeile; w.weich = weich; w.feder = feder; w.hinten = []; w.vorn = []; w.spieler = [E, K];
    return w;
  }
  window.schonerBuehne = { neu: buehneNeu, DT };
})();
