/* Postkontor – der Postflug: Aus dem kleinen Server unten links fliegt ein Papierkranich. Er flattert bis zu einem Drittel des Bildschirms,
   verwandelt sich dabei in eine Rakete aus feinen Linien, zündet und schießt los. Vor ihm reißt ein schwarzes Loch auf, schluckt ihn,
   zieht sich zu einem Punkt zusammen, und die Post ist weg. Verwandeln darf er sich erst, wenn die Mail wirklich raus ist.
   Klappt das Senden nicht, fliegt er zurück in den Server. Aufruf: postflug({ senden }) – senden ist das Versprechen des Versands. */
(() => {
  const S2 = Math.SQRT2, TAU = Math.PI * 2, klemm = (x) => Math.max(0, Math.min(1, x)), weich = (x) => { x = klemm(x); return x * x * x * (x * (6 * x - 15) + 10); };
  const ph = (t, a, b) => weich((t - a) / (b - a)), misch = (a, b, t) => a + (b - a) * t, misch3 = (a, b, t) => [misch(a[0], b[0], t), misch(a[1], b[1], t), misch(a[2], b[2], t)];
  const zufall = (n) => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };

  /* ---------- Kranich: dieselbe Faltung wie ein echter Papierkranich. +x ist vorn ---------- */
  const ZIPFEL = ['h', 'l', 's', 'r'], NB = { h: ['M0', 'M3'], l: ['M1', 'M0'], s: ['M2', 'M1'], r: ['M3', 'M2'] };
  function vogel(schlag, spitze) {
    const p = { O: [0, .5, 0], M0: [.3, .1, .1], M3: [.3, .1, -.1], M1: [-.3, .1, .1], M2: [-.3, .1, -.1],
      hP: [.42, .46, 0], hN: [.80, .93, .045], hK: [.80, .93, -.045], hQ: [.87, 1.13, 0], hC: [1.17, .95, 0], sP: [-.42, .46, 0], sN: [-.66, .44, -.04], sK: [-.66, .44, .04], sQ: [-.9, .88, 0], sC: [-1.26, 1.2, 0] };
    for (const [z, v] of [['l', 1], ['r', -1]]) {
      const g = (x, a, d) => { const w = schlag + (spitze - schlag) * Math.max(0, (a - .3) / 1.2); return [x, .34 + Math.sin(w) * a + d, v * (.07 + Math.cos(w) * a)]; };
      p[z + 'P'] = g(.02, .42, .05); p[z + 'Q'] = g(-.04, .98, .03); p[z + 'C'] = g(-.12, 1.5, 0);
      const vorn = g(.3, .46, -.02), hinten = g(-.32, .46, -.02); p[z + 'N'] = v > 0 ? hinten : vorn; p[z + 'K'] = v > 0 ? vorn : hinten;
    }
    for (const k in p) p[k][1] -= .45;                       // Körpermitte in den Ursprung
    return p;
  }
  const DREI = []; for (const z of ZIPFEL) { const [a, b] = NB[z], n = (x) => z + x; DREI.push(['O', a, n('P')], ['O', n('P'), b], [a, n('N'), n('P')], [n('P'), n('K'), b], [n('N'), n('Q'), n('P')], [n('P'), n('Q'), n('K')], [n('N'), n('C'), n('Q')], [n('Q'), n('C'), n('K')]); }
  const KANTEN = [...new Set(DREI.flatMap(([a, b, c]) => [[a, b], [b, c], [c, a]].map(k => k.sort().join('|'))))].map(k => k.split('|'));

  /* ---------- Rakete: nur Linien. Schlanker Leib, Triebwerksglocke, vier gepfeilte Flossen, zwei Seitentriebwerke, Reaktorwendel ---------- */
  const RAKETE = [];     // [Punkt A, Punkt B, Art]   Art: 0 Hülle, 1 Kante (hell), 2 Reaktor (dreht sich)
  { const seg = (a, b, art = 0) => RAKETE.push([a, b, art]), kreis = (x, r, w, y0 = 0, z0 = 0) => [x, y0 + Math.cos(w) * r, z0 + Math.sin(w) * r];
    const ring = (x, r, n, art, y0, z0) => { for (let i = 0; i < n; i++) seg(kreis(x, r, i / n * TAU, y0, z0), kreis(x, r, (i + 1) / n * TAU, y0, z0), art); };
    const PROFIL = [[2.15, 0], [1.72, .05], [1.25, .13], [.7, .215], [.1, .265], [-.45, .27], [-.85, .21], [-1.02, .13], [-1.18, .2], [-1.45, .31]];
    PROFIL.slice(1).forEach(([x, r], i) => ring(x, r, 16, [2, 5, 8].includes(i) ? 1 : 0));
    for (let k = 0; k < 8; k++) for (let i = 0; i < PROFIL.length - 1; i++) seg(kreis(PROFIL[i][0], PROFIL[i][1], k / 8 * TAU), kreis(PROFIL[i + 1][0], PROFIL[i + 1][1], k / 8 * TAU), k % 4 ? 0 : 1);
    for (let k = 0; k < 4; k++) { const w = (k + .5) / 4 * TAU, f = (x, r) => kreis(x, r, w), E = [f(.15, .265), f(-.75, .86), f(-1.3, .98), f(-1.02, .5), f(-.85, .21)];
      E.slice(1).forEach((p, i) => seg(E[i], p, 1)); for (const t of [.25, .5, .75]) seg(misch3(E[0], E[1], t), misch3(E[4], E[3], t)); }
    for (const v of [1, -1]) { const y = 0, z = v * .62; [[.35, .012], [.05, .07], [-.55, .085], [-.95, .06], [-1.12, .1]].forEach(([x, r], i, L) => { ring(x, r, 8, i === 4 ? 1 : 0, y, z); if (i) for (let k = 0; k < 4; k++) seg(kreis(L[i - 1][0], L[i - 1][1], k / 4 * TAU, y, z), kreis(x, r, k / 4 * TAU, y, z)); });
      seg([-.1, 0, v * .27], [-.2, 0, v * .55], 1); seg([-.6, 0, v * .27], [-.6, 0, v * .54], 1); }
    for (let i = 0; i < 44; i++) { const g = (j) => { const u = j / 44; return kreis(.6 - u * 1.35, .05 + .1 * Math.sin(u * Math.PI), u * TAU * 4); }; seg(g(i), g(i + 1), 2); } }
  /* Jede Raketenlinie entsteht aus einem Stück Kranichkante */
  const TEILE = Math.ceil(RAKETE.length / KANTEN.length), HERKUNFT = RAKETE.map((_, i) => { const k = i % KANTEN.length, j = Math.floor(i / KANTEN.length); return [KANTEN[k][0], KANTEN[k][1], j / TEILE, (j + 1) / TEILE]; });

  /* ---------- Schwarzes Loch: Lichtstrahlen, die von der Schwerkraft wirklich verbogen werden, dazu eine Scheibe aus feinen Fäden ---------- */
  const VS = `#version 300 es
  in vec2 p; out vec2 q; void main(){ q = p; gl_Position = vec4(p, 0., 1.); }`;
  const FS = `#version 300 es
  precision highp float; in vec2 q; uniform float zeit, glut; out vec4 aus;
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
  vec4 scheibe(vec3 p, vec3 v){
    float r = length(p.xz); if (r < 2.3 || r > 7.6) return vec4(0.);
    float w = atan(p.z, p.x), lauf = w * 2. + zeit * 9. / pow(r, 1.5) * 2.;
    float faden = .5 + .5 * sin(r * 21. + n(vec2(lauf * 1.2, r * 2.)) * 6.); faden = pow(faden, 3.);
    float wolke = n(vec2(cos(lauf), sin(lauf)) * 2.4 + r * 1.3) * .6 + n(vec2(cos(lauf), sin(lauf)) * 7. + r * 4.) * .4;
    float dichte = smoothstep(2.3, 2.75, r) * smoothstep(7.6, 3.6, r) * (.18 + faden * .82) * smoothstep(.16, .74, wolke);
    float seite = dot(normalize(vec3(-p.z, 0., p.x)), normalize(-v)); float hell = pow(clamp(1. + seite * .62, .2, 1.8), 3.);
    vec3 f = mix(vec3(1., .86, .60), vec3(.96, .42, .13), smoothstep(2.4, 4.0, r)); f = mix(f, vec3(.42, .16, .74), smoothstep(3.6, 6.4, r));
    return vec4(f * hell * 1.5, 1.) * dichte;
  }
  void main(){
    float ab = length(q); vec3 o = vec3(0., 2.35, -15.), z = normalize(-o), s = normalize(cross(vec3(.16, 1., 0.), z)), u = cross(z, s), v = normalize(z + (q.x * s + q.y * u) * .56);
    vec3 p = o, summe = vec3(0.); float deckt = 0., nah = 99.; vec3 dreh = cross(p, v); float h2 = dot(dreh, dreh); bool weg = false;
    p += v * 6.;
    for (int i = 0; i < 110; i++) {
      float r2 = dot(p, p), r = sqrt(r2); nah = min(nah, r); if (r < 1.) { weg = true; break; } if (r > 14. && dot(p, v) > 0.) break;
      float dt = clamp(r * .09, .035, .42); v += -1.5 * h2 * p / (r2 * r2 * r) * dt; vec3 neu = p + v * dt;
      if (p.y * neu.y < 0.) { vec3 k = mix(p, neu, p.y / (p.y - neu.y)); vec4 c = scheibe(k, normalize(v)); summe += c.rgb * (1. - deckt); deckt += c.a * (1. - deckt) * .85; }
      p = neu;
    }
    summe += vec3(1., .80, .52) * exp(-pow((nah - 1.52) * 9., 2.)) * (weg ? 0. : .85) + vec3(.55, .30, 1.) * exp(-abs(nah - 1.7) * 2.6) * .16;
    summe *= glut; float dunkel = smoothstep(1., .30, ab) * .93; float alpha = max(weg ? 1. : 0., max(dunkel, clamp(max(summe.r, max(summe.g, summe.b)), 0., 1.) * smoothstep(1., .82, ab)));
    float rand = smoothstep(1., .82, ab); summe = 1. - exp(-summe * 1.25); summe += (h(gl_FragCoord.xy) - .5) / 255.; aus = vec4(max(summe, 0.) * rand, alpha * rand);
  }`;
  function loch(c) {
    const gl = c.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false }); if (!gl) return null;
    const sh = (t, x) => { const s = gl.createShader(t); gl.shaderSource(s, x); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(P)); gl.useProgram(P);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const l = gl.getAttribLocation(P, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
    const uz = gl.getUniformLocation(P, 'zeit'), ug = gl.getUniformLocation(P, 'glut');
    return { bild(zeit, glut) { gl.viewport(0, 0, c.width, c.height); gl.uniform1f(uz, zeit); gl.uniform1f(ug, glut); gl.drawArrays(gl.TRIANGLES, 0, 3); }, weg() { const e = gl.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); } };
  }

  /* ---------- Zeitplan in Sekunden. Teil 1 bis zum Warteplatz, Teil 2 beginnt, sobald die Mail raus ist ---------- */
  const AN = 2.0, SCHLAG = .5, Z = { rakete: 1.5, zuend: 1.3, auf: 1.95, los: 2.15, drin: 2.62, zu: 2.78, punkt: 3.12, ende: 3.75 };

  function buehne(quelle) {
    const c = document.createElement('canvas'), l = document.createElement('canvas'); c.className = 'postflug'; l.className = 'postflug-loch'; for (const x of [c, l]) x.setAttribute('aria-hidden', 'true');
    document.body.append(c, l); const g = c.getContext('2d'), W = innerWidth, H = innerHeight, D = Math.min(devicePixelRatio || 1, 2); c.width = W * D; c.height = H * D; g.scale(D, D);
    const lg = Math.min(W * .62, H * 1.02), px = Math.round(Math.min(600, lg * Math.min(D, 1.25))); l.width = l.height = px; Object.assign(l.style, { width: lg + 'px', height: lg + 'px' });
    let L = null; try { L = loch(l); if (L) L.bild(0, 0); } catch (e) { console.warn('Postflug:', e.message); }
    const gr = Math.max(46, Math.min(W, H) * .092), A = quelle, B = [W / 3, H * .47], N = [W * .745, H * .43];
    const flug = (u) => { const m = 1 - u, p1 = [A[0] + W * .02, A[1] - H * .3], p2 = [W * .2, H * .36]; return [0, 1].map(i => m * m * m * A[i] + 3 * m * m * u * p1[i] + 3 * m * u * u * p2[i] + u * u * u * B[i]); };
    const funken = []; let vor = 0, lahm = 0;

    /* 3D-Punkt → Bildschirm: rollen, leicht von schräg vorn, dann in Flugrichtung drehen */
    const linse = (ort, gross, kurs, roll, gier, strecken = 1) => { const cr = Math.cos(roll), sr = Math.sin(roll), cg = Math.cos(gier), sg = Math.sin(gier), cn = Math.cos(.3), sn = Math.sin(.3), ck = Math.cos(kurs), sk = Math.sin(kurs);
      return ([x, y, z]) => { [y, z] = [y * cr - z * sr, y * sr + z * cr]; [x, z] = [x * cg + z * sg, -x * sg + z * cg]; [y, z] = [y * cn - z * sn, y * sn + z * cn]; const t = 1 / (1 - z * .11); x *= t * strecken; y *= -t / Math.sqrt(strecken); return [ort[0] + (x * ck - y * sk) * gross, ort[1] + (x * sk + y * ck) * gross, z]; }; };

    function kranich(pr, V, deck) {
      const f = DREI.map(d => { const [a, b, e] = d.map(n => pr(V[n])), u = V[d[1]].map((x, i) => x - V[d[0]][i]), v = V[d[2]].map((x, i) => x - V[d[0]][i]); let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const q = Math.hypot(...n) || 1; return { a, b, e, z: a[2] + b[2] + e[2], l: Math.abs(n[0] * -.35 + n[1] * .82 + n[2] * .45) / q }; }).sort((x, y) => x.z - y.z);
      for (const { a, b, e, l } of f) { const k = .3 + l * .72; g.globalAlpha = deck; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(e[0], e[1]); g.closePath(); g.fillStyle = `rgb(${Math.round(250 * k)},${Math.round(240 * k)},${Math.round(255 * Math.min(1, k + .08))})`; g.fill(); g.strokeStyle = 'rgba(206,188,255,.75)'; g.lineWidth = .7; g.lineJoin = 'round'; g.stroke(); }
      const s = pr([.2, -.2, .13]); g.fillStyle = '#eec04f'; g.beginPath(); g.arc(s[0], s[1], gr * .055 * deck, 0, TAU); g.fill(); g.globalAlpha = 1;
    }
    /* Die Linien: erst Faltkanten, dann Rakete. Sie wandern vom Heck zur Spitze und drehen sich dabei ein */
    function linien(pr, V, m, t, deck) {
      const lag = [new Path2D(), new Path2D(), new Path2D(), new Path2D()];
      RAKETE.forEach(([a, b, art], i) => { const [ka, kb, u0, u1] = HERKUNFT[i], start = (a[0] + 1.45) / 3.6 * .45 + zufall(i) * .14, u = weich((m - start) / .41), A0 = misch3(V[ka], V[kb], u0), B0 = misch3(V[ka], V[kb], u1);
        const dreh = art === 2 ? t * 9 : 0, wirbel = (1 - u) * u * 5, D3 = (p) => { const w = dreh + wirbel, cw = Math.cos(w), sw = Math.sin(w); return [p[0], p[1] * cw - p[2] * sw, p[1] * sw + p[2] * cw]; };
        const P = pr(misch3(A0, D3(a), u)), Q = pr(misch3(B0, D3(b), u)), w = lag[art === 2 ? 2 : art === 1 ? 1 : (P[2] + Q[2] < -.12 ? 3 : 0)]; w.moveTo(P[0], P[1]); w.lineTo(Q[0], Q[1]); });
      g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
      const zug = (p, f, w, a) => { g.strokeStyle = f; g.lineWidth = w; g.globalAlpha = a * deck; g.stroke(p); };
      zug(lag[3], '#7a5cf0', .6, .4); zug(lag[0], '#8b5cf6', 3, .1); zug(lag[0], '#c9b6ff', .75, .8); zug(lag[1], '#8b5cf6', 5, .16); zug(lag[1], '#f4eeff', 1.15, .95); zug(lag[2], '#ff9d2e', 4, .2 * m); zug(lag[2], '#ffd98a', 1, .9 * m); g.restore();
    }
    function strahl(pr, kraft, t) {
      if (kraft <= 0) return; g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
      for (const [y0, z0, r, lang] of [[0, 0, .27, 3.6], [0, .62, .085, 1.5], [0, -.62, .085, 1.5]]) { const x0 = r > .2 ? -1.45 : -1.12, n = r > .2 ? 30 : 9;
        const a = pr([x0, y0, z0]), b = pr([x0 - lang * kraft, y0, z0]), v = g.createLinearGradient(a[0], a[1], b[0], b[1]); v.addColorStop(0, 'rgba(255,255,255,.95)'); v.addColorStop(.12, 'rgba(190,225,255,.8)'); v.addColorStop(.4, 'rgba(139,92,246,.45)'); v.addColorStop(1, 'rgba(90,40,200,0)'); g.strokeStyle = v;
        for (let i = 0; i < n; i++) { const w = i / n * TAU + t * 5, q = Math.sqrt(zufall(i + 9)) * r, len = lang * kraft * (.45 + .55 * zufall(i * 3 + Math.floor(t * 40))), p1 = pr([x0, y0 + Math.cos(w) * q, z0 + Math.sin(w) * q]), p2 = pr([x0 - len, y0 + Math.cos(w) * q * .18, z0 + Math.sin(w) * q * .18]); g.lineWidth = .7 + zufall(i) * 1.1; g.beginPath(); g.moveTo(p1[0], p1[1]); g.lineTo(p2[0], p2[1]); g.stroke(); }
        g.lineWidth = r * gr * 1.1; g.globalAlpha = .3; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(misch(a[0], b[0], .8), misch(a[1], b[1], .8)); g.stroke(); g.globalAlpha = 1;
        if (r > .2) for (let k = 1; k < 6; k++) { const m = pr([x0 - k * .42 * kraft, 0, 0]), o = (1 - k / 6) * kraft; g.fillStyle = `rgba(235,240,255,${.55 * o})`; g.beginPath(); g.ellipse(m[0], m[1], gr * .15 * o, gr * .055 * o, 0, 0, TAU); g.fill(); } }
      g.restore();
    }

    return { ende() { if (L) L.weg(); c.remove(); l.remove(); }, c,
      /* t: Sekunden seit Beginn, s: Sekunden seit „Mail ist raus“ (null = wartet), rueck: Rückflug 0–1 */
      bild(t, s, rueck = 0) {
        g.clearRect(0, 0, W, H); const los = s == null ? 0 : s, offen = s == null ? 0 : s < Z.zu ? (() => { const x = klemm((s - Z.auf) / .34); return x <= 0 ? 0 : 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2); })() : 1 - Math.pow(klemm((s - Z.zu) / (Z.punkt - Z.zu)), 2.2);
        /* Das Licht im Raum geht aus */
        const nacht = ph(los, Z.zuend, Z.los) * (1 - ph(los, Z.punkt - .1, Z.ende)); if (nacht > .002) { const v = g.createRadialGradient(N[0], N[1], 0, N[0], N[1], Math.hypot(W, H) * .8); v.addColorStop(0, `rgba(2,1,6,${.9 * nacht})`); v.addColorStop(.45, `rgba(4,2,10,${.72 * nacht})`); v.addColorStop(1, `rgba(6,3,14,${.5 * nacht})`); g.fillStyle = v; g.fillRect(0, 0, W, H); }
        /* Server meldet sich */
        const puls = klemm(t / .9) * (rueck ? 0 : 1); if (puls > 0 && puls < 1) { g.save(); g.globalCompositeOperation = 'lighter'; for (const d of [0, .3]) { const u = klemm(puls * 1.3 - d); if (u > 0 && u < 1) { g.strokeStyle = `rgba(242,201,76,${.8 * (1 - u)})`; g.lineWidth = 1.4; g.beginPath(); g.arc(A[0], A[1], 6 + u * 46, 0, TAU); g.stroke(); } } g.restore(); }
        const m = klemm(los / Z.rakete), an = rueck ? 1 - weich(rueck) : ph(t, .15, AN), warte = t > AN && s == null ? t - AN : 0;
        const schub = klemm((los - Z.los) / (Z.drin - Z.los)), schuss = schub * schub * schub, hol = ph(los, Z.zuend + .25, Z.los) * (1 - klemm(schub * 4)), kraft = ph(los, Z.zuend, Z.zuend + .3) * (.45 + .55 * ph(los, Z.los - .25, Z.los)) + schuss * .9;
        const p0 = flug(an), p1 = flug(Math.min(1, an + .02)), beben = kraft > .3 && schub < 1 ? 1.6 : 0, ruhe = Math.sin((t - AN) * TAU / (SCHLAG * 4)) * gr * .09 * (1 - m);
        const ort = [misch(p0[0] - hol * gr * .75, N[0], schuss) + Math.sin(t * 91) * beben, misch(p0[1] + ruhe, N[1], schuss) + Math.cos(t * 77) * beben];
        if (los < Z.drin + .02) {
          const zielkurs = Math.atan2(N[1] - B[1], N[0] - B[0]), bahn = rueck ? 0 : Math.atan2(p1[1] - p0[1], Math.max(8, Math.abs(p1[0] - p0[0]) * 1.6)), kurs = misch(bahn * .5 * (1 - ph(t, AN - .5, AN)), zielkurs, m), sog = Math.pow(schub, 5);
          const gross = gr * (1 + m * .55) * (.12 + .88 * Math.min(1, an * 1.5)) * (rueck ? 1 - weich(rueck) * .85 : 1) * (1 - sog * .82), takt = t / SCHLAG * TAU, wild = 1 - ph(m, .15, .75), V = vogel(.42 + Math.cos(takt) * .5 * wild, .36 + Math.cos(takt - .8) * .72 * wild);
          const pr = linse(ort, gross, kurs, Math.sin(m * Math.PI) * .5 + ph(los, Z.zuend, Z.los) * .35, rueck ? Math.PI + .5 : -.42 * (1 - m * .35), 1 + schuss * 1.5);
          const sicht = ph(t, .15, .4) * (rueck ? 1 - ph(rueck, .75, 1) : 1), papier = (1 - ph(m, .05, .5)) * sicht;
          /* dunkler Hof, damit die feinen Linien über der Mailliste stehen */
          const hof = ph(m, 0, .35) * (1 - klemm(schub * 3)); if (hof > .01) { g.save(); g.translate(ort[0], ort[1]); g.scale(1.75, 1); const v = g.createRadialGradient(0, 0, gross * .3, 0, 0, gross * 2.1); v.addColorStop(0, `rgba(7,4,15,${.94 * hof})`); v.addColorStop(.5, `rgba(7,4,15,${.8 * hof})`); v.addColorStop(1, 'rgba(7,4,15,0)'); g.fillStyle = v; g.beginPath(); g.arc(0, 0, gross * 2.1, 0, TAU); g.fill(); g.restore(); }
          strahl(pr, kraft, t); if (papier > .003) kranich(pr, V, papier); if (m > .002) linien(pr, V, m, t, ph(m, 0, .18) * (1 - sog * .3));
          if (m > .1 && m < .95) for (let i = 0; i < 2; i++) funken.push({ x: ort[0] + (Math.random() - .5) * gr * 2, y: ort[1] + (Math.random() - .5) * gr * 1.2, vx: (Math.random() - .5) * 40, vy: (Math.random() - .5) * 40, a: t, d: .5 });
          if (kraft > .4) for (let i = 0; i < 3; i++) { const h = pr([-1.9 - Math.random(), (Math.random() - .5) * .3, (Math.random() - .5) * .3]); funken.push({ x: h[0], y: h[1], vx: -260 - Math.random() * 320, vy: (Math.random() - .5) * 90, a: t, d: .45 }); }
        }
        g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
        /* Lichtspur zwischen Start und Loch */
        const spur = ph(los, Z.los, Z.drin) * (1 - ph(los, Z.drin, Z.drin + .32)); if (spur > .01) { const v = g.createLinearGradient(p0[0], p0[1], ort[0], ort[1]); v.addColorStop(0, 'rgba(139,92,246,0)'); v.addColorStop(1, `rgba(226,214,255,${.85 * spur})`); g.strokeStyle = v; for (const w of [1.2, 6]) { g.lineWidth = w; g.globalAlpha = w > 2 ? .25 : 1; g.beginPath(); g.moveTo(p0[0], p0[1]); g.lineTo(ort[0], ort[1]); g.stroke(); } g.globalAlpha = 1; }
        for (let i = funken.length - 1; i >= 0; i--) { const f = funken[i], u = (t - f.a) / f.d; if (u >= 1 || u < 0) { funken.splice(i, 1); continue; } const x = f.x + f.vx * (t - f.a), y = f.y + f.vy * (t - f.a); g.strokeStyle = `rgba(${i % 3 ? '190,165,255' : '255,214,130'},${.8 * (1 - u)})`; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x - f.vx * .02, y - f.vy * .02); g.stroke(); }
        /* Feine Linien fallen ins Loch */
        if (offen > .02) for (let i = 0; i < 46; i++) { const u = (zufall(i) + los * (1.1 + zufall(i + 50))) % 1, k = 1 - u * u, r0 = lg * .52 * k * offen, w = i * 2.4 + u * u * 3.4, e = .045 + u * .05, pt = (r, ww) => [N[0] + Math.cos(ww) * r, N[1] + Math.sin(ww) * r * .62], a = pt(r0, w), b = pt(r0 * (1 + e), w - e * 1.8); if (r0 < lg * .13) continue; g.strokeStyle = `rgba(${i % 4 ? '150,120,240' : '255,190,120'},${.5 * u * offen})`; g.lineWidth = .8; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
        /* Zuletzt nur noch ein Punkt */
        const pu = ph(los, Z.punkt - .08, Z.punkt) * (1 - ph(los, Z.punkt + .18, Z.ende)); if (pu > .004) { const v = g.createRadialGradient(N[0], N[1], 0, N[0], N[1], 34); v.addColorStop(0, `rgba(255,255,255,${pu})`); v.addColorStop(.08, `rgba(255,232,190,${pu})`); v.addColorStop(.3, `rgba(167,139,250,${.35 * pu})`); v.addColorStop(1, 'rgba(120,80,240,0)'); g.fillStyle = v; g.fillRect(N[0] - 34, N[1] - 34, 68, 68); const q = 90 * pu * (1 - ph(los, Z.punkt, Z.punkt + .3)); g.strokeStyle = `rgba(255,240,214,${.8 * pu})`; g.lineWidth = .9; g.beginPath(); g.moveTo(N[0] - q, N[1]); g.lineTo(N[0] + q, N[1]); g.stroke(); }
        g.restore();
        const da = offen > .004; l.style.visibility = da ? 'visible' : 'hidden';
        if (da) { const schluck = Math.exp(-Math.pow((los - Z.drin - .04) * 11, 2)); l.style.transform = `translate(${N[0] - lg / 2}px, ${N[1] - lg / 2}px) scale(${Math.max(.004, offen * (1 + schluck * .07)).toFixed(4)}) rotate(${((1 - offen) * -50).toFixed(1)}deg)`; const jetzt = performance.now(); if (vor && jetzt - vor > 30 && ++lahm === 4) l.width = l.height = Math.round(px / 2); vor = jetzt;       /* schwache Grafikkarte: halbe Auflösung */
          if (L) L.bild(los * 1.6 + 3, 1 + schluck * 1.4 + (s >= Z.zu ? klemm((s - Z.zu) / .3) * 1.2 : 0)); else { const r = lg * .16 * offen; g.fillStyle = '#000'; g.beginPath(); g.arc(N[0], N[1], r, 0, TAU); g.fill(); g.strokeStyle = '#ffd08a'; g.lineWidth = 1.4; g.stroke(); } }
      } };
  }

  const serverOrt = () => { const e = document.querySelector('#postweg .pw-server'), r = e && e.getBoundingClientRect(); return r && r.width ? [r.left + r.width / 2, r.top + r.height * .35] : [innerWidth * .06, innerHeight * .92]; };

  window.postflug = function ({ senden }) {
    const still = () => Promise.resolve(senden).catch(() => {}); if (matchMedia('(prefers-reduced-motion: reduce)').matches) return still();
    let B; try { B = buehne(serverOrt()); } catch (e) { console.warn('Postflug:', e.message); return still(); }
    let ergebnis = null; Promise.resolve(senden).then(() => { ergebnis = 'gut'; }, () => { ergebnis = 'schlecht'; });
    return new Promise((fertig) => {
      const start = performance.now(); let ab = null, zurueck = null, vorbei = false;
      const ende = () => { if (vorbei) return; vorbei = true; if (senden && senden.jetzt) senden.jetzt();     /* wer klickt, hat es eilig: gleich raus damit */
        removeEventListener('keydown', taste, true); B.ende(); still().then(fertig); };
      const taste = (e) => { if (e.target && e.target.closest && e.target.closest('#rueckholen')) return; if (e.key === 'Escape' && ergebnis == null && senden && senden.zurueck) return; if (['Escape', 'Enter', ' '].includes(e.key)) { e.preventDefault(); e.stopPropagation(); ende(); } }; B.c.addEventListener('click', ende); addEventListener('keydown', taste, true);
      const lauf = (jetzt) => {
        if (vorbei) return; const t = Math.max(0, (jetzt - start) / 1000);
        if (ergebnis === 'schlecht' && ab == null && zurueck == null && t > .5) zurueck = t;
        else if (ergebnis === 'gut' && ab == null && t >= AN) { ab = AN + Math.floor((t - AN) / SCHLAG) * SCHLAG; B.c.classList.add('fliegt'); removeEventListener('keydown', taste, true); fertig(); }     /* ab hier kann man weiterarbeiten */
        try { B.bild(zurueck == null ? t : Math.min(zurueck, AN), ab == null ? null : t - ab, zurueck == null ? 0 : klemm((t - zurueck) / .9)); } catch (e) { console.warn('Postflug:', e.message); return ende(); }
        if ((ab != null && t - ab >= Z.ende) || (zurueck != null && t - zurueck >= .9)) return ende(); requestAnimationFrame(lauf);
      }; requestAnimationFrame(lauf);
    });
  };
  window.pkKranich = { vogel, DREI };     /* derselbe Kranich fliegt auch im Bildschirmschoner */
  window.postflugProbe = () => { const B = buehne(serverOrt()); return (t) => B.bild(t, t < AN ? null : t - AN); };
})();
