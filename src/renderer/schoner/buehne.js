/* Postkontor – Bildschirmschoner: die Bühne.
   Zerlegt wird das bestehende Bild: ein Foto des Fensters, aus dem Knöpfe, Mailzeilen und jeder einzelne Buchstabe ausgeschnitten sind. Dahinter liegt derselbe Grund ohne sie.
   Das Fenster selbst bleibt heil, Aufwachen heißt: Leinwand weg, fertig. Ohne Foto (oder mit „Verdeckt“) stehen an denselben Stellen nur Striche.
   Szenen sind kleine Drehbücher (Generatoren): jedes yield ist ein sechzigstel Sekunde. */
(() => {
  const F = window.schonerFiguren, { klemm, misch, zufall } = F, TAU = Math.PI * 2, DT = 1 / 60;
  const weich = (x) => { x = klemm(x); return x * x * (3 - 2 * x); }, feder = (x) => { x = klemm(x); return x === 0 || x === 1 ? x : 1 - Math.pow(2, -9 * x) * Math.cos(x * TAU * 1.6); };

  function buehneNeu(foto) {
    const c = document.createElement('canvas'); c.id = 'schoner'; c.setAttribute('aria-hidden', 'true'); const g = c.getContext('2d'); const W = innerWidth, H = innerHeight, D = Math.min(devicePixelRatio || 1, 1.75); c.width = W * D; c.height = H * D;
    const U = klemm(Math.min(W / 1500, H / 850), .55, 1.6), BODEN = H - 16 * U;
    const w = { W, H, U, BODEN, c, g, t: 0, sicht: 0, beben: 0, laeufer: [], teile: [], tafeln: [], knoepfe: [], zeilen: [], ordner: [], extra: new Set(), wach: false };

    /* ---------- Schere: hebt vom Grund ab, was darauf liegt. grund = Bild ohne die Dinge, tinte = nur die Dinge, durchsichtig ---------- */
    const leinen = (bild) => { const q = document.createElement('canvas'); q.width = foto.width; q.height = foto.height; if (bild) q.getContext('2d').drawImage(bild, 0, 0); return q; };
    const fk = foto ? foto.width / W : 1, grund = foto && leinen(foto), tinte = foto && leinen(), gg = foto && grund.getContext('2d', { willReadFrequently: true }), tg = foto && tinte.getContext('2d', { willReadFrequently: true }); let ohne = null; w.foto = !!foto;
    function ausschneiden(r) {
      const x = Math.max(2, Math.round(r.x * fk)), y = Math.max(0, Math.round(r.y * fk)), b = Math.min(foto.width - 3, Math.round((r.x + r.w) * fk)) - x, h = Math.min(foto.height, Math.round((r.y + r.h) * fk)) - y; if (b < 3 || h < 3) return 0;
      const A = gg.getImageData(x - 2, y, b + 4, h), T = tg.getImageData(x, y, b, h), a = A.data, t = T.data, br = b + 4; let menge = 0;
      for (let j = 0; j < h; j++) { const l = j * br * 4, e = l + (br - 1) * 4; for (let i = 0; i < b; i++) { const p = l + (i + 2) * 4, q = (j * b + i) * 4, u = i / b; let m = 0; const G = [0, 0, 0]; for (let k = 0; k < 3; k++) { G[k] = a[l + k] + (a[e + k] - a[l + k]) * u; m = Math.max(m, Math.abs(a[p + k] - G[k])); } const al = Math.min(1, Math.max(0, (m - 9) / 34)); if (al <= 0) continue; menge += al; for (let k = 0; k < 3; k++) { t[q + k] = Math.max(0, Math.min(255, G[k] + (a[p + k] - G[k]) / al)); a[p + k] = G[k]; } t[q + 3] = al * 255; } }
      gg.putImageData(A, x - 2, y); tg.putImageData(T, x, y); return menge / (fk * fk);
    }
    const malBild = (q, r, x, y, b = r.w, h = r.h) => g.drawImage(q, r.x * fk, r.y * fk, r.w * fk, r.h * fk, x, y, b, h);

    /* ---------- Kopie der Oberfläche ---------- */
    const kasten = (e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; };
    const ding = (r, mehr) => { const d = { x: r.x + r.w / 2, y: r.y + r.h / 2, w: r.w, h: r.h, dreh: 0, sx: 1, sy: 1, vx: 0, vy: 0, vd: 0, ...mehr }; d.heim = { x: d.x, y: d.y, dreh: 0 }; return d; };
    for (const s of ['.leiste', '.liste', '.lesen']) { const e = document.querySelector(s); if (e && e.offsetWidth) w.tafeln.push(ding(kasten(e), { kipp: 0 })); }
    for (const [s, art, text] of [['.banner-haus', 'glas', 'Start'], ['#neu', 'gold', 'E-Mail schreiben'], ['#abholen', 'gruen', 'Abholen']]) { const e = document.querySelector(s); if (e && e.offsetWidth) w.knoepfe.push(ding(kasten(e), { art, text, name: s })); }
    const st = document.querySelector('.banner-apps'); const heimE = (() => { const e = document.querySelector('#ki-chips > *, #ki-chips'); const r = e && e.offsetWidth ? kasten(e) : st ? { x: kasten(st).x + kasten(st).w - 220, y: 8, w: 200, h: 36 } : { x: W - 240, y: 8, w: 200, h: 36 }; return r; })();
    w.pille = ding(heimE, { art: 'glas', leer: true });
    if (st) [...st.children].forEach(e => { if (e.offsetWidth) { const r = kasten(e); if (e.id !== 'ki-chips' && r.w > 20) w.knoepfe.push(ding(r, { art: 'glas', leer: true })); } });
    document.querySelectorAll('.leiste button, .leiste .konto, .leiste-titel').forEach((e, i) => { const r = kasten(e); if (r.h > 14 && r.h < 70 && r.w > 30 && r.y > 60 && r.y + r.h < H - 60 && !w.ordner.some(o => Math.abs(o.heim.y - r.y - r.h / 2) < 12 && Math.abs(o.heim.x - r.x - r.w / 2) < r.w / 2)) w.ordner.push(ding(r, { i })); });
    const L = w.tafeln[1] || w.tafeln[0]; let mails = [...document.querySelectorAll('#mails .mail')].map(kasten).filter(r => r.h > 20 && r.y > 90 && r.y + r.h < H - 20).slice(0, 9);
    if (mails.length < 5 && L) mails = Array.from({ length: 8 }, (_, i) => ({ x: L.x - L.w / 2 + 14, y: 200 + i * 73, w: L.w - 28, h: 72 })).filter(r => r.y + r.h < H - 20);
    mails.forEach((r, i) => w.zeilen.push(ding(r, { i, brand: 0, neu: 1, farbe: ['#8b5cf6', '#f2c94c', '#34d399'][Math.floor(zufall(i + 2) * 3)], l1: .3 + zufall(i) * .3, l2: .45 + zufall(i + 40) * .35 })));

    w.stuecke = [];
    if (foto) {
      const heim = (d) => ({ x: d.heim.x - d.w / 2, y: d.heim.y - d.h / 2, w: d.w, h: d.h });
      /* Große Knöpfe mit ihrem Lichthof, dazu Suche, Filter, Zeichen und die kleine Landschaft */
      for (const d of w.knoepfe) if (d.art !== 'glas') { d.w += 18; d.h = Math.min(d.h + 14, d.y * 2); }
      for (const d of [...w.ordner, ...w.zeilen, ...w.knoepfe, w.pille]) { d.bild = heim(d); ausschneiden(d.bild); }
      for (const e of document.querySelectorAll('.marke, .hm-knopf, #suche, #filter button, #stand, #postweg, #unzustellbar')) if (e.offsetWidth) { const r = kasten(e); ausschneiden(r); w.stuecke.push(ding(r, { bild: r })); }
      /* Die offene Mail in Streifen und Happen, Leeres bleibt weg */
      const M = w.tafeln[2]; if (M) { const x = M.x - M.w / 2 + 12, b = M.w - 24, h = 30; for (let y = M.y - M.h / 2 + 12; y + h < M.y + M.h / 2 - 8; y += h) { if (ausschneiden({ x, y, w: b, h }) < 12) continue; const n = Math.max(3, Math.round(b / 130)); for (let i = 0; i < n; i++) { const r = { x: x + b * i / n, y, w: b / n, h }, D2 = tg.getImageData(r.x * fk, y * fk, Math.max(1, r.w * fk), h * fk).data; let v = 0; for (let k = 3; k < D2.length; k += 16) v += D2[k]; if (v > 900) w.stuecke.push(ding(r, { bild: r })); } } }
      /* Jeder Buchstabe der Mailzeilen mit seiner Stelle auf dem Foto */
      const Z = [...document.querySelectorAll('#mails .mail')].map(e => [e, kasten(e)]); let alle = []; ohne = leinen(tinte); const og = ohne.getContext('2d');
      for (const z of w.zeilen) { const e = (Z.find(([, r]) => Math.abs(r.x + r.w / 2 - z.x) < 2 && Math.abs(r.y + r.h / 2 - z.y) < 2) || [])[0]; if (!e) continue; const lauf = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), R = document.createRange(); for (let n; (n = lauf.nextNode());) { if (!n.parentElement.offsetWidth) continue; const grenze = n.parentElement.getBoundingClientRect(); for (let i = 0; i < n.length; i++) { if (!n.data[i].trim()) continue; R.setStart(n, i); R.setEnd(n, i + 1); const r = R.getBoundingClientRect(); if (r.width < 1.5 || r.right > grenze.right + 1 || r.right > z.x + z.w / 2 || r.bottom > z.y + z.h / 2 + 2) continue; alle.push({ x: r.x - .6, y: r.y, w: r.width + 1.2, h: r.height, zeile: z }); } } }
      const buendel = Math.ceil(alle.length / 460); if (buendel > 1) alle = alle.reduce((A, r) => { const v = A[A.length - 1]; if (v && v.n < buendel && v.zeile === r.zeile && Math.abs(v.y - r.y) < 2 && r.x - v.x - v.w < 3) { v.w = r.x + r.w - v.x; v.n++; } else A.push({ ...r, n: 1 }); return A; }, []);
      for (const r of alle) og.clearRect(r.x * fk, r.y * fk, r.w * fk, r.h * fk); w.buchstaben = alle; w.malBuchstabe = (k, r) => k.drawImage(tinte, r.x * fk, r.y * fk, r.w * fk, r.h * fk, -r.w / 2, -r.h / 2, r.w, r.h);
    }
    w.leuchten = true; const HOF = [5, 14].map(k => { const q = document.createElement('canvas'); q.width = Math.ceil(c.width / k); q.height = Math.ceil(c.height / k); return q; });
    const rund = (x, y, b, h, r) => { g.beginPath(); g.roundRect(x, y, b, h, r); };
    function malTafel(d) { if (foto) { if (!d.kipp) return; const r = { x: d.heim.x - d.w / 2 - 1, y: d.heim.y - d.h / 2 - 1, w: d.w + 2, h: d.h + 2 }; g.fillStyle = '#050308'; g.fillRect(r.x, r.y, r.w, r.h); g.save(); g.translate(d.x, d.y); g.translate(d.w / 2 * Math.sign(d.kipp), d.h / 2); g.rotate(d.kipp); g.translate(-d.w / 2 * Math.sign(d.kipp), -d.h / 2); malBild(grund, r, -r.w / 2, -r.h / 2); if (d.innen) d.innen(); g.restore(); return; } g.save(); g.translate(d.x, d.y); if (d.kipp) { g.translate(d.w / 2 * Math.sign(d.kipp), d.h / 2); g.rotate(d.kipp); g.translate(-d.w / 2 * Math.sign(d.kipp), -d.h / 2); } const x = -d.w / 2, y = -d.h / 2, v = g.createLinearGradient(0, y, 0, -y); v.addColorStop(0, 'rgba(92,64,160,.26)'); v.addColorStop(.18, 'rgba(26,15,52,.42)'); v.addColorStop(1, 'rgba(30,15,66,.42)'); rund(x, y, d.w, d.h, 18); g.fillStyle = 'rgba(12,7,24,.72)'; g.fill(); g.fillStyle = v; g.fill(); const k = g.createLinearGradient(x, y, -x, -y); k.addColorStop(0, 'rgba(255,255,255,.4)'); k.addColorStop(.3, 'rgba(180,150,255,.22)'); k.addColorStop(.6, 'rgba(233,201,120,.55)'); k.addColorStop(1, 'rgba(255,255,255,.25)'); g.strokeStyle = k; g.lineWidth = 1.2; g.stroke(); if (d.innen) d.innen(); g.restore(); }
    function malKnopf(d) { if (d.sx < .04) return; g.save(); g.translate(d.x, d.y); g.rotate(d.dreh); g.scale(d.sx, d.sy); if (d.bild) { malBild(tinte, d.bild, -d.w / 2, -d.h / 2); g.restore(); return; } const x = -d.w / 2, y = -d.h / 2, r = Math.min(d.h / 2, d.art === 'glas' ? 13 : 99);
      const [a, b, s, tx] = { gold: ['#ffe88a', '#d9a92c', '#4ade80', '#1d1405'], gruen: ['#7df0b0', '#1f9e58', '#f2d04c', '#04200f'], glas: ['rgba(120,96,180,.42)', 'rgba(40,26,72,.6)', 'rgba(255,255,255,.26)', '#fff'] }[d.art];
      if (d.art !== 'glas') { g.shadowColor = a; g.shadowBlur = 16; } rund(x, y, d.w, d.h, r); const v = g.createLinearGradient(0, y, 0, -y); v.addColorStop(0, a); v.addColorStop(1, b); g.fillStyle = v; g.fill(); g.shadowBlur = 0; g.strokeStyle = s; g.lineWidth = d.art === 'glas' ? 1.1 : 2.2; g.stroke(); g.save(); rund(x, y, d.w, d.h, r); g.clip(); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(x, y, d.w, d.h * .42); g.restore();
      if (d.text) { g.fillStyle = tx; g.font = `600 ${Math.min(15, d.h * .4)}px Inter, system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(d.text, 0, 1); } else if (d.leer && !d.stumm) { g.fillStyle = 'rgba(230,220,255,.4)'; rund(x + d.w * .3, -4, d.w * .45, 8, 4); g.fill(); } g.restore(); }
    const strich = (x, y, b, h, f) => { g.fillStyle = f; rund(x, y, Math.max(1, b), h, h / 2); g.fill(); };
    function malOrdner(d) { if (d.sx < .04) return; g.save(); g.translate(d.x, d.y); g.rotate(d.dreh); g.scale(d.sx, d.sy); if (d.bild) { malBild(tinte, d.bild, -d.w / 2, -d.h / 2); g.restore(); return; } strich(-d.w / 2 + 12, -7, 14, 14, 'rgba(200,180,255,.5)'); strich(-d.w / 2 + 38, -4, (d.w - 60) * (.35 + zufall(d.i) * .35), 8, 'rgba(225,214,250,.42)'); g.restore(); }
    function malZeile(d) {
      if (d.sx < .04) return; g.save(); g.translate(d.x, d.y); g.rotate(d.dreh); g.scale(d.sx, d.sy); const x = -d.w / 2, y = -d.h / 2, voll = d.h; if (d.brand > 0) { g.beginPath(); g.moveTo(x, y - 4); g.lineTo(-x, y - 4); const R = []; for (let i = 24; i >= 0; i--) { const u = i / 24, r = y + voll * (1 - d.brand * 1.25) + (zufall(i + d.i * 30) - .5) * voll * .34 + Math.sin(u * 17 + w.t * 6) * 3; R.push([x + u * d.w, r]); g.lineTo(x + u * d.w, r); } g.closePath(); const FL = new Path2D(); FL.moveTo(x, y - 4); FL.lineTo(-x, y - 4); R.forEach(q => FL.lineTo(q[0], q[1])); FL.closePath(); g.beginPath(); R.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.save(); if (d.brand < 1) { g.shadowColor = '#ff8a2a'; g.shadowBlur = 14; g.strokeStyle = '#ffb14a'; g.lineWidth = 2; g.stroke(); } g.restore(); g.clip(FL); }
      if (d.bild) { if (d.neu > 0) { const q = Math.min(1, d.neu), r = d.bild; malBild(d.leer ? ohne : tinte, { ...r, w: r.w * q }, x, y, d.w * q, d.h); } g.restore(); return; }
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

    /* ---------- Die Wesen. x, y ist die Körpermitte. gl: 0 schwebt als Lichtgeist, 1 hat Arme und Beine. Hände und Füße in eigenen Maßen, x nach vorn ---------- */
    function wesen(art, gross, sohle) { const a = { art, gross, sohle, x: 0, y: 0, nach: 1, da: false, gl: 0, glz: 0, dreh: 0, neig: 0, wirbel: 0, stauch: 0, gang: 0, vx: 0, vy: 0, _x: 0, _y: 0, dr: 0, sicht: 1, hand: null, fuss: null, wippt: 1, i: { hlx: -.98, hly: .1, hrx: .98, hry: .1, flx: -.7, fly: sohle, frx: .7, fry: sohle }, z: { bx: .3, by: 0, lid: .1, laune: .8, sorge: .5 }, g: { bx: .3, by: 0, lid: .1, laune: .8, sorge: .5 } };
      a.boden = () => BODEN - sohle * a.gross; a.gesicht = (o) => Object.assign(a.z, o); a.haende = (l, r) => { a.hand = l || r ? [l, r] : null; }; a.lokal = (x, y) => [(x - a.x) * a.nach / a.gross, (y - a.y) / a.gross]; a.schau = (x, y) => { const d = Math.hypot(x - a.x, y - a.y) || 1; a.z.bx = (x - a.x) / d * a.nach * .95; a.z.by = (y - a.y) / d * .8; }; return a; }
    const E = w.emmi = wesen('emmi', 116 * U, 1.02), K = w.fussel = wesen('fussel', 52 * U, 1.62), V = w.kranich = { da: false, x: 0, y: 0, _x: 0, _y: 0, gross: 52 * U, nach: 1, takt: 0, wild: 1, kurs: 0, roll: 0, brief: true, sicht: 1 }; w.spur = [];
    const holen = (h) => typeof h === 'function' ? h() : h;
    function malWesen(a) {
      if (!a.da || a.sicht <= .01) return; const v = klemm(Math.abs(a.vx) / (300 * U)) * a.gl, ph = a.gang, i = a.i, m = a.art === 'emmi', so = a.sohle, schwebt = (1 - a.gl) * a.wippt, hub = Math.abs(Math.sin(ph)) * .07 * v;
      const schritt = (o, x) => [x + Math.cos(ph + o) * (m ? .42 : .7) * v, so - Math.max(0, Math.sin(ph + o)) * (m ? .30 : .5) * v]; let fL = schritt(0, m ? -.62 : -.5), fR = schritt(Math.PI, m ? .62 : .5), hL = [m ? -.95 : -1.6, .15 + Math.sin(ph) * .2 * v], hR = [m ? .95 : 1.6, .15 - Math.sin(ph) * .2 * v];
      if (a.y < a.boden() - 6 * U && !a.fuss) { fL[1] -= .22; fR[1] -= .32; } if (a.fuss) { fL = holen(a.fuss[0]) || fL; fR = holen(a.fuss[1]) || fR; } if (a.hand) { hL = holen(a.hand[0]) || hL; hR = holen(a.hand[1]) || hR; }
      for (const [k, q] of [['hlx', hL[0]], ['hly', hL[1]], ['hrx', hR[0]], ['hry', hR[1]], ['flx', fL[0]], ['fly', fL[1]], ['frx', fR[0]], ['fry', fR[1]]]) i[k] += (q - i[k]) * (k[0] === 'f' ? .55 : .3);
      const s = a.gross, o = (x, y) => [x * s, y * s]; g.save(); g.globalAlpha = a.sicht; g.translate(a.x, a.y + (Math.sin(w.t * 1.3 + (m ? 0 : 2)) * 7 * U * schwebt) - hub * s); g.scale(a.nach, 1); if (a.wirbel) g.rotate(a.wirbel);
      const h = { x: 0, y: 0, gross: s, dreh: m ? a.dreh + a.neig : a.dr, stauch: a.stauch, blick: [a.g.bx, a.g.by], lid: a.g.lid, laune: a.g.laune, sorge: a.g.sorge, glieder: a.gl, fussL: o(i.flx, i.fly), fussR: o(i.frx, i.fry), handL: o(i.hlx, i.hly), handR: o(i.hrx, i.hry), ellL: i.hly < -.2 ? -1 : 1, ellR: i.hry < -.2 ? -1 : 1 };
      (m ? F.emmi : F.fussel)(g, h, w.t); g.restore();
    }
    function malKranich() { if (!V.da || V.sicht < .01) return; V.takt += DT * TAU * 1.9 * (.35 + .65 * V.wild); g.save(); g.globalAlpha = V.sicht; F.kranich(g, { x: V.x, y: V.y, gross: V.gross, schlag: .42 + Math.cos(V.takt) * .5 * V.wild, spitze: .36 + Math.cos(V.takt - .8) * .72 * V.wild, kurs: V.kurs, nach: V.nach, roll: V.roll, brief: V.brief }, w.t); g.restore(); }

    /* ---------- Drehbuch-Werkzeug ---------- */
    w.warte = function* (s) { for (let t = 0; t < s; t += DT) yield; };
    w.tween = function* (o, ziel, s, art = weich) { const a = {}; for (const k in ziel) a[k] = o[k]; for (let t = DT; t < s; t += DT) { const u = art(t / s); for (const k in ziel) o[k] = a[k] + (ziel[k] - a[k]) * u; yield; } for (const k in ziel) o[k] = ziel[k]; };
    /* gleiten: im Bogen von hier nach dort, neigt sich in die Bewegung */
    w.flieg = function* (a, x, y, s, bogen = 0) { const x0 = a.x, y0 = a.y; if (Math.abs(x - x0) > 30 * U && !a.starr) a.nach = Math.sign(x - x0); for (let t = DT; t < s; t += DT) { const u = weich(t / s); a.x = misch(x0, x, u); a.y = misch(y0, y, u) - Math.sin(u * Math.PI) * bogen; yield; } a.x = x; a.y = y; };
    w.wachsen = function* (a, s = .5) { yield* w.tween(a, { gl: 1 }, s); }; w.vergehen = function* (a, s = .6) { a.hand = a.fuss = null; yield* w.tween(a, { gl: 0 }, s); };
    w.landen = function* (a, x, s = .8) { yield* w.zugleich(w.flieg(a, x, a.boden(), s, 40 * U), w.wachsen(a, s)); a.stauch = .4; w.wolke(a === E ? 'licht' : 'gold', x, BODEN, 9, { v: 120, flach: .3, r: 6, d: .6 }); yield* w.tween(a, { stauch: 0 }, .35, feder); };
    w.geh = function* (a, x, v) { const r = Math.sign(x - a.x) || 1; a.nach = r; let q = 0; while ((x - a.x) * r > 1) { q = Math.min(v, q + v * 3 * DT, Math.max(50 * U, Math.sqrt(2 * v * 3 * Math.abs(x - a.x)))); a.x += r * Math.min(Math.abs(x - a.x), q * DT); yield; } };
    w.zugleich = function* (...L) { let n = L; while (n.length) { n = n.filter(l => !l.next().done); if (n.length) yield; } };
    w.nach = function* (s, l) { yield* w.warte(s); yield* l; };
    w.heim = function* (d, s = .5) { d.los = false; yield* w.tween(d, { x: d.heim.x, y: d.heim.y, dreh: Math.round(d.dreh / TAU) * TAU, sx: 1, sy: 1 }, s, (x) => weich(x)); d.dreh = 0; d.sx = 1.12; d.sy = .82; w.wolke('gold', d.x, d.y, 10, { v: 150, r: 5, d: .5 }); yield* w.tween(d, { sx: 1, sy: 1 }, .4, feder); };
    w.los = (gen) => { w.laeufer.push(gen); return gen; };
    /* Loser Gegenstand: fällt, rollt, prallt ab */
    const dingSchritt = (d) => { if (!d.los) return; d.vy += 1500 * U * DT; d.x += d.vx * DT; d.y += d.vy * DT; d.dreh += d.vd * DT; const cd = Math.abs(Math.cos(d.dreh)), sd = Math.abs(Math.sin(d.dreh)), hh = (d.w * sd + d.h * cd) / 2, hw = (d.w * cd + d.h * sd) / 2; if (d.y + hh > BODEN) { d.y = BODEN - hh; if (d.vy > 60 * U) { w.wolke('staub', d.x, BODEN, 4, { v: 60, flach: .3, r: 10, r2: 20, d: .4 }); d.vd = d.vx / (d.h * .9) * .8 + (Math.random() - .5) * 2; } d.vy *= -.52; if (Math.abs(d.vy) < 50 * U) { d.vy = 0; const ziel = Math.round(d.dreh / Math.PI) * Math.PI; d.dreh += (ziel - d.dreh) * .22; d.vd *= .8; } d.vx *= .985; } for (const v of [-1, 1]) { const wand = v < 0 ? 0 : W; if (!d.durch && (d.x + v * hw - wand) * v > 0) { d.x = wand - v * hw; d.vx *= -.66; d.vd *= -.7; } } };

    w.schritt = () => {
      w.t += DT; for (const l of [...w.laeufer]) if (l.next().done) w.laeufer.splice(w.laeufer.indexOf(l), 1);
      for (const a of [E, K]) { const dx = a.x - a._x, dy = a.y - a._y; a.vx = misch(a.vx, dx / DT, .25); a.vy = misch(a.vy, dy / DT, .25); a._x = a.x; a._y = a.y; a.gang += Math.abs(dx) / (a.gross * (a === E ? .42 : .7)); a.neig = misch(a.neig, klemm(a.vx * a.nach / (900 * U), -.5, .5), .1); if (a === K) a.dr = a.gl > .5 ? a.dr + (0 - a.dr % TAU) * .12 : a.dr + dx * a.nach / a.gross * .8; for (const k in a.g) a.g[k] += (a.z[k] - a.g[k]) * .16; }
      if (V.da) { const dx = V.x - V._x, dy = V.y - V._y; if (Math.abs(dx) > .4 && !V.fest) V.nach = Math.sign(dx); V.kurs = misch(V.kurs, V.fest ? 0 : klemm(Math.atan2(dy, Math.abs(dx) + 1.5), -.7, .7) * .6, .08); V._x = V.x; V._y = V.y; }
      if (K.da) { const r = K.gross, e = [K.x - K.nach * r * .7, K.y + r * .7]; if (!w.spur.length) w.spur = Array.from({ length: 46 }, () => [...e]); w.spur[0] = e; for (let i = 1; i < w.spur.length; i++) { const p = w.spur[i], q = w.spur[i - 1], d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, l = 5.5 * U; p[1] += 26 * U * DT; p[0] += Math.sin(w.t * 1.6 + i * .2) * .25; if (d > l) { p[0] += (q[0] - p[0]) * (d - l) / d; p[1] += (q[1] - p[1]) * (d - l) / d; } if (p[1] > BODEN) p[1] = BODEN; } }
      for (const d of [...w.knoepfe, ...w.ordner, ...w.extra]) dingSchritt(d); if (w.alles) for (const d of [...w.zeilen, ...w.stuecke]) dingSchritt(d); teileSchritt(); w.beben *= .9;
    };
    w.malen = () => {
      g.setTransform(D, 0, 0, D, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, W, H); const v = g.createRadialGradient(W * .3, H * .2, 0, W * .5, H * .5, Math.max(W, H)); v.addColorStop(0, '#140a2a'); v.addColorStop(.55, '#0c0718'); v.addColorStop(1, '#06030d'); g.fillStyle = v; g.fillRect(0, 0, W, H); if (foto) g.drawImage(grund, 0, 0, W, H);
      if (w.beben > .3) g.translate((Math.random() - .5) * w.beben, (Math.random() - .5) * w.beben); for (const d of w.tafeln) malTafel(d); for (const d of w.zeilen) malZeile(d); for (const d of w.ordner) if (!d.innen || !w.tafeln[0].kipp) malOrdner(d); for (const d of w.stuecke) malOrdner(d); malKnopf(w.pille); for (const d of w.knoepfe) malKnopf(d); for (const f of [...w.gast]) f(g); for (const f of w.hinten) f(g);
      if (K.da && K.sicht > .02 && w.spur.length) { g.globalAlpha = K.sicht; F.fadenspur(g, w.spur, w.t); g.globalAlpha = 1; } malKranich(); malWesen(K); malWesen(E); for (const f of w.vorn) f(g); malTeile();
      if (w.leuchten) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'lighter'; HOF.forEach((q, i) => { const k = q.getContext('2d'); k.globalCompositeOperation = 'copy'; k.filter = `blur(${i ? 4 : 2.5}px)`; k.drawImage(c, 0, 0, q.width, q.height); g.globalAlpha = foto ? .07 : i ? .20 : .26; g.drawImage(q, 0, 0, c.width, c.height); }); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    };
    w.malKnopf = malKnopf; w.malZeile = malZeile; w.malOrdner = malOrdner; w.weich = weich; w.feder = feder; w.hinten = []; w.vorn = []; w.gast = []; 
    return w;
  }
  window.schonerBuehne = { neu: buehneNeu, DT };
})();
