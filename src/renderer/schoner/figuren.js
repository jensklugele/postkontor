/* Postkontor – Bildschirmschoner: die Wesen. Lichtgeister aus feinen Fäden, frei erfunden. Nichts ist ausgemalt, alles ist Linie und Leuchten.
   Emmi ist ein M aus fließenden Lichtfäden, Fussel ein Knäuel aus Lichtfäden. In Ruhe schweben sie, ihre Fäden wehen.
   Nur wenn sie spielen, sammeln sich Fäden zu Armen und Beinen (glieder 0 … 1) und lösen sich danach wieder auf. */
(() => {
  const TAU = Math.PI * 2, klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), misch = (a, b, t) => a + (b - a) * t, weich = (x) => { x = klemm(x); return x * x * (3 - 2 * x); };
  const zufall = (n) => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };
  const farbe = (F, u) => { u = klemm(u) * (F.length - 1); const i = Math.min(F.length - 2, Math.floor(u)), t = u - i; return F[i].map((v, k) => Math.round(misch(v, F[i + 1][k], t))); };
  const LILA = [[92, 60, 255], [150, 92, 255], [214, 130, 255], [255, 170, 236], [150, 226, 255]], GOLD = [[255, 150, 60], [255, 196, 92], [255, 232, 168], [150, 240, 220]], EIS = [[150, 130, 255], [226, 216, 255], [255, 255, 255]];

  /* Ein Faden in Stücken, damit Farbe und Helligkeit entlang der Linie wandern können */
  function faden(g, P, F, hell, dick, t, n, lauf = 1) {
    const s = 5; for (let i = 0; i < P.length - 1; i += s) { const e = Math.min(P.length - 1, i + s), u = i / P.length, q = P[i][2] == null ? 1 : P[i][2], puls = .62 + .38 * Math.sin(u * 9 - t * 2.1 * lauf + n * 1.7), a = hell * q * puls; if (a < .015) continue; const c = farbe(F, .5 + .5 * Math.sin(u * 2.6 + n * .23 + t * .25)); g.strokeStyle = `rgba(${c},${a})`; g.lineWidth = dick; g.beginPath(); g.moveTo(P[i][0], P[i][1]); for (let k = i + 1; k <= e; k++) g.lineTo(P[k][0], P[k][1]); g.stroke(); }
  }
  function funke(g, x, y, r, c, a) { r *= .62; const v = g.createRadialGradient(x, y, 0, x, y, r * 5); v.addColorStop(0, `rgba(255,255,255,${a})`); v.addColorStop(.16, `rgba(${c},${a * .75})`); v.addColorStop(1, `rgba(${c},0)`); g.fillStyle = v; g.fillRect(x - r * 5, y - r * 5, r * 10, r * 10); }
  function schein(g, x, y, r, c, a) { const v = g.createRadialGradient(x, y, 0, x, y, r); v.addColorStop(0, `rgba(${c},${a})`); v.addColorStop(.5, `rgba(${c},${a * .3})`); v.addColorStop(1, `rgba(${c},0)`); g.fillStyle = v; g.fillRect(x - r, y - r, r * 2, r * 2); }

  /* Auge: ein Mandelbogen aus wenigen Linien, darin ein Lichtpunkt. neig kippt es: + frech, - besorgt */
  function auge(g, x, y, r, bx, by, lid, neig, spiegel, F, t) {
    const auf = 1 - lid; g.save(); g.translate(x, y); g.rotate(neig * .42 * spiegel); g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(7,4,16,.72)'; g.beginPath(); g.ellipse(0, 0, r * 1.02, r * .62 * auf + r * .08, 0, 0, TAU); g.fill(); g.globalCompositeOperation = 'lighter'; schein(g, 0, 0, r * 1.7, farbe(F, .8), .12);
    for (let i = 0; i < 4; i++) { const k = 1 - i * .16, o = r * (.62 * auf) * k, u = r * (.52 * auf) * k; g.strokeStyle = `rgba(${farbe(F, .75 + i * .08)},${.95 - i * .2})`; g.lineWidth = Math.max(.6, r * (i ? .05 : .085)); g.beginPath(); g.moveTo(-r * k, r * .06); g.quadraticCurveTo(-r * .1, -o * 1.9, r * k, -r * .05); g.quadraticCurveTo(r * .05, u * 1.7, -r * k, r * .06); g.stroke(); }
    if (auf > .15) { const px = bx * r * .38, py = by * r * .24; for (const q of [.34, .24]) { g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = Math.max(.5, r * .045); g.beginPath(); g.arc(px, py, r * q * Math.min(1, auf * 1.4), 0, TAU); g.stroke(); } funke(g, px, py, r * .15, farbe(F, .9), .95); } g.restore();
  }
  /* Lichtglied: Fäden laufen von a über das Gelenk nach b. w 0 = weht frei, 1 = festes Glied */
  function gelenk(a, b, lang, seite) { const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.max(.001, Math.hypot(dx, dy)), h = Math.sqrt(Math.max(0, lang * lang / 4 - d * d / 4)); return [(a[0] + b[0]) / 2 - dy / d * h * seite, (a[1] + b[1]) / 2 + dx / d * h * seite]; }
  const kurve = (a, k, b, u) => { const c = [k[0] * 2 - (a[0] + b[0]) / 2, k[1] * 2 - (a[1] + b[1]) / 2], m = 1 - u; return [m * m * a[0] + 2 * m * u * c[0] + u * u * b[0], m * m * a[1] + 2 * m * u * c[1] + u * u * b[1]]; };

  /* ---------- Emmi ---------- */
  const M = [[-.60, .40], [-.53, .12], [-.44, -.22], [-.34, -.50], [-.23, -.56], [-.14, -.36], [-.06, -.06], [.01, .13], [.08, -.04], [.17, -.36], [.27, -.60], [.38, -.54], [.46, -.24], [.52, .10], [.60, .40]];
  const cat = (P, i, t) => { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; return [0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)); };
  const BAND = []; for (let i = 0; i < M.length - 1; i++) for (let j = 0; j < 7; j++) BAND.push(cat(M, i, j / 7)); BAND.push(M[M.length - 1]);
  /* h: x, y (Mitte), gross, dreh, stauch, blick, lid, laune (-1…1), glieder 0…1, fussL, fussR, handL, handR */
  function emmi(g, h, t) {
    const s = h.gross, st = h.stauch || 0, sx = s * (1 + st * .3), sy = s * (1 - st * .4), c = Math.cos(h.dreh || 0), n = Math.sin(h.dreh || 0), gl = weich(h.glieder || 0);
    const pt = (x, y) => { x *= sx; y *= sy; return [h.x + x * c - y * n, h.y + x * n + y * c]; }, NF = 26, A = BAND.length;
    g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'butt'; g.lineJoin = 'round'; schein(g, h.x, h.y - s * .1, s * 1.25, [112, 60, 240], .13);
    const fuss = [h.fussL || pt(-.72, 1.02), h.fussR || pt(.72, 1.02)], ende = [pt(-.60, .40), pt(.60, .40)], knie = ende.map((e, i) => gelenk(e, fuss[i], s * .72, -1));
    for (let j = 0; j < NF; j++) {
      const k = (j / (NF - 1)) * 2 - 1, P = []; const schweif = (v) => { const e = v < 0 ? 0 : 1, Q = [], lang = .55 + zufall(j + e * 40) * .75; for (let i = 1; i <= 22; i++) { const u = i / 22, frei = pt(v * (.60 - .055 * k * (1 + u * 2.4) + u * .16 * (zufall(j + 9) - .3)) + Math.sin(t * 1.5 + u * 4.2 + j * .33) * .085 * u, .40 + u * lang + Math.sin(t * .9 + j) * .02);
          const b = kurve(ende[e], knie[e], fuss[e], u), q = -v * k * s * misch(.055, .026, weich(u * 4)) * (1 - u * .35) * (1 + .5 * Math.sin(u * Math.PI)), zeh = u > .86 ? (u - .86) / .14 * s * .13 * (.4 + zufall(j)) : 0; Q.push([misch(frei[0], b[0] + q + zeh, gl), misch(frei[1], b[1] + q * .3 - Math.pow(zeh / (s * .13 + .01), 2) * s * .03, gl), (1 - u * misch(1, .35, gl)) * .9]); } return Q; };
      const vorn = schweif(-1).reverse(), hinten = schweif(1); P.push(...vorn);
      BAND.forEach(([x, y], i) => { const a = BAND[Math.max(0, i - 1)], b = BAND[Math.min(A - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], q = Math.hypot(dx, dy) || 1, u = i / (A - 1), dr = u * 7.5 + t * .55 + Math.sin(t * .4) * .6, br = .052 + .040 * Math.sin(u * Math.PI * 4 - .6) ** 2, rnd = weich(Math.min(u, 1 - u) * 7), o = misch(k * .055, k * br * (.35 + .65 * Math.abs(Math.cos(dr))), rnd), w = Math.sin(t * 1.7 + u * 8 + j * .12) * .010 * rnd, nx = misch(u < .5 ? 1 : -1, -dy / q, rnd) , ny = misch(0, dx / q, rnd); const p = pt(x + nx * (o + w), y + ny * (o + w)); P.push([p[0], p[1], .55 + .45 * Math.sin(dr) * k]); });
      P.push(...hinten); const rand = Math.abs(k) > .93; faden(g, P, LILA, rand ? .95 : .42, rand ? Math.max(.9, s * .0085) : Math.max(.55, s * .0045), t, j);
      /* Lichter wandern die Fäden entlang */
      if (j % 4 === 1) { const u = (t * .07 + zufall(j + 3)) % 1, p = P[Math.floor(u * (P.length - 1))]; funke(g, p[0], p[1], s * .012, farbe(LILA, zufall(j + 5) * .5 + .5), .95 * (p[2] == null ? 1 : klemm(p[2] + .2))); }
    }
    /* Arme: wachsen aus den Bögen, solange gespielt wird */
    if (gl > .02) for (const [v, hand] of [[-1, h.handL || pt(-.98, .10)], [1, h.handR || pt(.98, .10)]]) { const a = pt(v * .47, -.16), kn = gelenk(a, hand, s * .62, v * (h['ell' + (v < 0 ? 'L' : 'R')] || 1)); for (let j = 0; j < 8; j++) { const k = j / 7 * 2 - 1, P = []; for (let i = 0; i <= 18; i++) { const u = i / 18 * gl, b = kurve(a, kn, hand, u), q = k * s * .020 * (1 + Math.max(0, u - .82) * 11) + Math.sin(t * 3 + u * 9 + j) * s * .004; const w = Math.atan2(hand[1] - kn[1], hand[0] - kn[0]) + Math.PI / 2; P.push([b[0] + Math.cos(w) * q, b[1] + Math.sin(w) * q, .9 - Math.max(0, u - .8) * 1.6]); } faden(g, P, LILA, .62 * gl, Math.max(.6, s * .0055), t, j + 50); } funke(g, ...kurve(a, kn, hand, gl), s * .016, [214, 170, 255], .8 * gl); }
    const b = h.blick || [.3, 0], lid = Math.max(h.lid || .12, (t % 4.1) < .13 ? .95 : 0), e1 = pt(-.17, -.24), e2 = pt(.19, -.27); auge(g, e1[0], e1[1], s * .105, b[0], b[1], lid, h.laune == null ? .8 : h.laune, 1, LILA, t); auge(g, e2[0], e2[1], s * .115, b[0], b[1], lid, h.laune == null ? .8 : h.laune, -1, LILA, t);
    /* Sporen: kleine Lichter, die um sie schweben */
    for (let i = 0; i < 16; i++) { const u = (t * .09 + zufall(i + 20)) % 1, w = i * 2.4 + t * .2, r = .6 + zufall(i) * .55, p = pt(Math.cos(w) * r, .55 - u * 1.5 + Math.sin(w * 2) * .06); funke(g, p[0], p[1], s * .006, farbe(LILA, zufall(i + 31)), .8 * Math.sin(u * Math.PI)); }
    g.restore();
  }

  /* ---------- Fussel ---------- */
  const RINGE = Array.from({ length: 46 }, (_, i) => { const z = zufall(i + .5) * 2 - 1, w = zufall(i + 70) * TAU, r = Math.sqrt(1 - z * z), n = [r * Math.cos(w), r * Math.sin(w), z], a = Math.abs(n[2]) < .9 ? [0, 0, 1] : [1, 0, 0], kreuz = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], e1 = kreuz(n, a), l = Math.hypot(...e1), u1 = e1.map(x => x / l), u2 = kreuz(n, u1); return { n, u1, u2, h: (zufall(i + 200) - .5) * .9, r: .90 + zufall(i + 300) * .12 }; });
  function fussel(g, h, t) {
    const r = h.gross, st = h.stauch || 0, sx = 1 + st * .25, sy = 1 - st * .3, d = h.dreh || 0, gl = weich(h.glieder || 0), cy = Math.cos(t * .22), sy2 = Math.sin(t * .22), cd = Math.cos(d), sd = Math.sin(d);
    g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'butt'; g.lineJoin = 'round'; schein(g, h.x, h.y, r * 2.2, [255, 160, 70], .12); schein(g, h.x, h.y, r * .9, [255, 190, 110], .08);
    const dreh = ([x, y, z]) => { [x, z] = [x * cy + z * sy2, -x * sy2 + z * cy]; [x, y] = [x * cd - y * sd, x * sd + y * cd]; return [h.x + x * r * sx, h.y + y * r * sy, z]; };
    RINGE.forEach((R, j) => { const q = Math.sqrt(1 - R.h * R.h) * R.r, P = []; for (let i = 0; i <= 60; i++) { const w = i / 60 * TAU, f = 1 + .022 * Math.sin(w * 5 + t * 1.8 + j), v = [0, 1, 2].map(k => (R.u1[k] * Math.cos(w) + R.u2[k] * Math.sin(w)) * q * f + R.n[k] * R.h * .98), p = dreh(v); P.push([p[0], p[1], klemm(.24 + (p[2] + 1) * .42)]); } faden(g, P, GOLD, j % 6 ? .46 : .9, Math.max(.55, r * (j % 6 ? .011 : .018)), t, j); if (j % 5 === 0) { const p = P[Math.floor(((t * .1 + zufall(j)) % 1) * 60)]; funke(g, p[0], p[1], r * .028, farbe(GOLD, .6 + zufall(j) * .4), p[2]); } });
    /* feine Härchen aus Licht */
    for (let i = 0; i < 70; i++) { const w = i / 70 * TAU + d, l = .10 + zufall(i + 7) * .34, z = Math.sin(t * 1.4 + i * .7) * .16; const P = []; for (let k = 0; k <= 8; k++) { const u = k / 8, q = 1 + l * u, a = w + z * u * u; P.push([h.x + Math.cos(a) * r * sx * q, h.y + Math.sin(a) * r * sy * q, 1 - u * .9]); } faden(g, P, GOLD, .42, Math.max(.45, r * .008), t, i); if (i % 9 === 0) funke(g, P[8][0], P[8][1], r * .018, farbe(GOLD, .95), .8); }
    if (gl > .02) { const glied = (a, b, lang, v, n, dick) => { const kn = gelenk(a, b, lang, v), w = Math.atan2(b[1] - kn[1], b[0] - kn[0]) + Math.PI / 2; for (let j = 0; j < n; j++) { const k = j / (n - 1) * 2 - 1, P = []; for (let i = 0; i <= 14; i++) { const u = i / 14 * gl, p = kurve(a, kn, b, u), q = k * r * dick * (1 + Math.max(0, u - .8) * 9) + Math.sin(t * 3 + u * 9 + j) * r * .008; P.push([p[0] + Math.cos(w) * q, p[1] + Math.sin(w) * q, .9 - Math.max(0, u - .8) * 1.4]); } faden(g, P, GOLD, .7 * gl, Math.max(.6, r * .013), t, j + 80); } funke(g, ...kurve(a, kn, b, gl), r * .035, [255, 220, 150], .8 * gl); };
      glied([h.x - r * .42, h.y + r * .86], h.fussL || [h.x - r * .5, h.y + r * 1.62], r * .95, -1, 7, .05); glied([h.x + r * .42, h.y + r * .86], h.fussR || [h.x + r * .6, h.y + r * 1.62], r * .95, -1, 7, .05); glied([h.x - r * .94, h.y], h.handL || [h.x - r * 1.7, h.y + r * .2], r * 1.15, 1, 7, .045); glied([h.x + r * .94, h.y], h.handR || [h.x + r * 1.7, h.y + r * .2], r * 1.15, -1, 7, .045); }
    const b = h.blick || [0, 0], lid = Math.max(h.lid || .05, (t + 1.9) % 4.7 < .13 ? .95 : 0); for (const v of [-1, 1]) auge(g, h.x + (v * .34 + b[0] * .14) * r, h.y + (-.10 + b[1] * .08) * r, r * .235, b[0], b[1], lid, -(h.sorge == null ? .5 : h.sorge), v < 0 ? 1 : -1, GOLD, t);
    g.restore(); return { faden: [h.x - r * .72 * (h.nach || 1), h.y + r * .70] };
  }
  /* Der lose Faden: weht als Lichtspur hinterher. F: Punkte [x, y] vom Knäuel weg */
  function fadenspur(g, F, t) { g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'butt'; g.lineJoin = 'round'; for (let j = 0; j < 4; j++) faden(g, F.map(([x, y], i) => [x + Math.sin(i * .5 + t * 2 + j * 2) * 1.6, y + Math.cos(i * .4 + t * 1.7 + j * 2) * 1.6 , 1 - i / F.length * .8]), GOLD, .6, .9, t, j + 7); const e = F[F.length - 1]; funke(g, e[0], e[1], 2.2, [150, 240, 220], .9); g.restore(); }

  /* ---------- Papierkranich als Lichtwesen: dieselbe Faltung, nur Kanten und hauchdünnes Papier ---------- */
  function kranich(g, h, t) {
    const { vogel, DREI } = window.pkKranich, V = vogel(h.schlag, h.spitze), kn = h.nach || 1, cr = Math.cos(h.roll || 0), sr = Math.sin(h.roll || 0), gi = h.gier == null ? -.42 : h.gier, cg = Math.cos(gi), sg = Math.sin(gi), cn = Math.cos(.3), sn = Math.sin(.3), ck = Math.cos(h.kurs || 0), sk = Math.sin(h.kurs || 0), s = h.gross;
    const pr = ([x, y, z]) => { [y, z] = [y * cr - z * sr, y * sr + z * cr]; [x, z] = [x * cg + z * sg, -x * sg + z * cg]; [y, z] = [y * cn - z * sn, y * sn + z * cn]; const p = 1 / (1 - z * .11); x *= p; y *= -p; return [h.x + (x * ck - y * sk) * s * kn, h.y + (x * sk + y * ck) * s, z]; };
    g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'butt'; g.lineJoin = 'round'; schein(g, h.x, h.y, s * 1.7, [150, 120, 255], .2);
    DREI.forEach((d, j) => { const [a, b, e] = d.map(n => pr(V[n])), P = (u, v) => [a[0] + (b[0] - a[0]) * u + (e[0] - a[0]) * v, a[1] + (b[1] - a[1]) * u + (e[1] - a[1]) * v]; g.fillStyle = 'rgba(170,150,255,.045)'; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(e[0], e[1]); g.fill();
      for (let i = 1; i < 7; i++) { const u = i / 7; faden(g, [P(u, 0), P(u * .5, u * .5), P(0, u)], EIS, .15, Math.max(.4, s * .006), t, j + i); } g.strokeStyle = 'rgba(214,202,255,.5)'; g.lineWidth = Math.max(.7, s * .010); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(e[0], e[1]); g.closePath(); g.stroke(); });
    for (const z of ['hQ', 'hC', 'lC', 'rC', 'sC']) { const p = pr(V[z]); funke(g, p[0], p[1], s * .018, [200, 185, 255], .8); } const p = pr([.2, -.2, .13]); funke(g, p[0], p[1], s * .04, [255, 205, 110], 1); const a = pr([.93, .5, .06]); funke(g, a[0], a[1], s * .02, [255, 255, 255], 1);
    if (h.brief) { const q = pr([.05, -.40, 0]), b = s * .62, H = b * .6; g.translate(q[0], q[1] + s * .28); g.rotate(Math.sin(t * 3) * .1); for (let i = 0; i < 3; i++) { g.strokeStyle = `rgba(${EIS[1]},${.75 - i * .24})`; g.lineWidth = Math.max(.6, s * .010); const m = i * s * .018; g.strokeRect(-b / 2 + m, m, b - 2 * m, H - 2 * m); } g.strokeStyle = 'rgba(226,216,255,.7)'; g.beginPath(); g.moveTo(-b / 2, 0); g.lineTo(0, H * .55); g.lineTo(b / 2, 0); g.moveTo(-b * .2, 0); g.lineTo(0, -s * .2); g.lineTo(b * .2, 0); g.stroke(); funke(g, 0, H * .55, s * .045, [255, 196, 90], 1); }
    g.restore();
  }
  window.schonerFiguren = { emmi, fussel, kranich, fadenspur, klemm, misch, zufall };
})();
