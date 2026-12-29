/* Postkontor – der Kranich: Die geschriebene Mail liegt als Brief auf dem Schreibtisch, bekommt ihr goldenes Siegel,
   faltet sich zu einem Papierkranich und fliegt davon. Es ist ein einziges Blatt, das sich wirklich verformt, der Text faltet sich mit.
   Losfliegen darf er erst, wenn die Mail wirklich raus ist. Klappt das Senden nicht, faltet er sich wieder auf.
   Aufruf: kranich({ an, betreff, text, senden }) – senden ist das Versprechen des Versands. Klick oder Taste überspringt. */
(() => {
  const S = Math.SQRT2, V = { a: [0, 1, 2], add: (a, b) => a.map((x, i) => x + b[i]), mal: (a, k) => a.map(x => x * k), misch: (a, b, t) => a.map((x, i) => x + (b[i] - x) * t) };
  const klemm = (x) => Math.max(0, Math.min(1, x)), weich = (x) => { x = klemm(x); return x * x * x * (x * (6 * x - 15) + 10); }, phase = (t, a, b) => weich((t - a) / (b - a));

  /* ---------- Das Blatt: Mitte, vier Kantenmitten, vier Zipfel (Hals, Flügel, Schwanz, Flügel) ---------- */
  const NAMEN = ['O', 'M0', 'M1', 'M2', 'M3'], ZIPFEL = ['h', 'l', 's', 'r'];        // Hals +x, links +z, Schwanz -x, rechts -z
  for (const z of ZIPFEL) NAMEN.push(z + 'P', z + 'N', z + 'K', z + 'Q', z + 'C');   // P,Q = Rückgrat, N,K = Kanten, C = Spitze
  const IDX = Object.fromEntries(NAMEN.map((n, i) => [n, i])), RICHT = { h: [1, 0], l: [0, 1], s: [-1, 0], r: [0, -1] };
  const nachbar = { h: ['M0', 'M3'], l: ['M1', 'M0'], s: ['M2', 'M1'], r: ['M3', 'M2'] };   // M0 zwischen Hals und links usw.; N liegt an der ersten, K an der zweiten Kante
  const flach = () => {
    const p = { O: [0, 0, 0] }; ['M0', 'M1', 'M2', 'M3'].forEach((m, i) => { const w = Math.PI / 4 + i * Math.PI / 2; p[m] = [Math.cos(w) * 1, 0, Math.sin(w) * 1]; });
    for (const z of ZIPFEL) { const [x, y] = RICHT[z], C = [x * S, 0, y * S]; p[z + 'C'] = C; p[z + 'P'] = V.mal(C, .42); p[z + 'Q'] = V.mal(C, .74); p[z + 'N'] = V.misch(p[nachbar[z][0]], C, .5); p[z + 'K'] = V.misch(p[nachbar[z][1]], C, .5); }
    return p;
  };
  const FLACH = flach();
  /* Erste Falten: Die Mitte hebt sich, die Kantenmitten rücken nach innen, die Zipfel kommen nach */
  const zelt = () => { const p = { O: [0, .78, 0] }; ['M0', 'M1', 'M2', 'M3'].forEach((m, i) => { const w = Math.PI / 4 + i * Math.PI / 2; p[m] = [Math.cos(w) * .36, .12, Math.sin(w) * .36]; });
    for (const z of ZIPFEL) { const [x, y] = RICHT[z], r = (a, h, q = 0) => [x * a - y * q, h, y * a + x * q]; p[z + 'P'] = r(.42, .5); p[z + 'Q'] = r(.74, .22); p[z + 'C'] = r(1, 0); p[z + 'N'] = r(.62, .04, .17); p[z + 'K'] = r(.62, .04, -.17); } return p; };
  /* Grundform: vier schmale Zipfel, aufgerichtet */
  const grundform = () => { const p = { O: [0, .74, 0] }; ['M0', 'M1', 'M2', 'M3'].forEach((m, i) => { const w = Math.PI / 4 + i * Math.PI / 2; p[m] = [Math.cos(w) * .3, .1, Math.sin(w) * .17]; });
    for (const z of ZIPFEL) { const [x, y] = RICHT[z], steil = x ? 1 : .55, r = (a, h, q = 0) => [x * a - y * q, h, y * a + x * q]; p[z + 'P'] = r(.32, .55); p[z + 'Q'] = r(.5, .5 + .42 * steil); p[z + 'C'] = r(.62, .5 + .95 * steil); p[z + 'N'] = r(.42, .42, .06); p[z + 'K'] = r(.42, .42, -.06); } return p; };
  /* Der Kranich. schlag: Flügelwinkel, spitze: die Flügelspitze läuft etwas nach */
  function vogel(schlag, spitze) {
    const p = { O: [0, .5, 0], M0: [.3, .1, .1], M3: [.3, .1, -.1], M1: [-.3, .1, .1], M2: [-.3, .1, -.1],
      hP: [.42, .46, 0], hN: [.80, .93, .045], hK: [.80, .93, -.045], hQ: [.87, 1.13, 0], hC: [1.17, .95, 0], sP: [-.42, .46, 0], sN: [-.66, .44, -.04], sK: [-.66, .44, .04], sQ: [-.9, .88, 0], sC: [-1.26, 1.2, 0] };
    for (const [z, v] of [['l', 1], ['r', -1]]) {
      const g = (x, a, d) => { const w = schlag + (spitze - schlag) * Math.max(0, (a - .3) / 1.2); return [x, .34 + Math.sin(w) * a + d, v * (.07 + Math.cos(w) * a)]; };
      p[z + 'P'] = g(.02, .42, .05); p[z + 'Q'] = g(-.04, .98, .03); p[z + 'C'] = g(-.12, 1.5, 0);
      const vorn = g(.3, .46, -.02), hinten = g(-.32, .46, -.02); p[z + 'N'] = v > 0 ? hinten : vorn; p[z + 'K'] = v > 0 ? vorn : hinten;
    }
    return p;
  }
  const DREI = []; for (const z of ZIPFEL) { const [a, b] = nachbar[z], n = (x) => z + x; DREI.push(['O', a, n('P')], ['O', n('P'), b], [a, n('N'), n('P')], [n('P'), n('K'), b], [n('N'), n('Q'), n('P')], [n('P'), n('Q'), n('K')], [n('N'), n('C'), n('Q')], [n('Q'), n('C'), n('K')]); }
  /* Blattkoordinaten: Das Blatt liegt gedreht, damit der Hals aus der unteren rechten Ecke wird – dort sitzt das Siegel */
  const uvVon = ([x, , z]) => [.5 + (x - z) / S / 2, .5 + (x + z) / S / 2];

  /* ---------- Bilder: Briefpapier mit dem echten Betreff und Text, und das Siegel ---------- */
  function briefbild({ an, betreff, text }) {
    const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d');
    g.fillStyle = '#fbf7ee'; g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 2600; i++) { g.strokeStyle = `rgba(${i % 2 ? '120,96,60' : '255,255,255'},${.03 + Math.random() * .05})`; g.lineWidth = .8; const x = Math.random() * 1024, y = Math.random() * 1024, w = Math.random() * 6.3; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(w) * 10, y + Math.sin(w) * 10, x + Math.cos(w + .5) * 22, y + Math.sin(w + .5) * 22); g.stroke(); }
    const kurz = (t, b) => { t = String(t || '').replace(/\s+/g, ' ').trim(); while (t && g.measureText(t).width > b) t = t.slice(0, -2); return t; };
    g.fillStyle = '#4a3a78'; g.font = '600 25px "Segoe UI", system-ui, sans-serif'; g.fillText(kurz('An ' + (an || ''), 840), 92, 112);
    g.fillStyle = '#1d1730'; g.font = '600 46px "Kontor Titel", Georgia, serif'; g.fillText(kurz(betreff || 'Ohne Betreff', 840), 92, 182);
    g.strokeStyle = 'rgba(124,58,237,.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(92, 212); g.lineTo(932, 212); g.stroke();
    g.fillStyle = '#2b2540'; g.font = '27px Georgia, "Times New Roman", serif'; let y = 268;
    for (const absatz of String(text || '').replace(/\r/g, '').split('\n')) { let z = ''; for (const w of absatz.split(/\s+/)) { if (g.measureText(z + ' ' + w).width > 830) { g.fillText(z, 92, y); y += 40; z = w; if (y > 930) break; } else z = z ? z + ' ' + w : w; } if (y > 930) break; g.fillText(z, 92, y); y += z ? 40 : 26; if (y > 930) break; }
    return c;
  }
  function siegelbild() {
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), m = 256;
    g.translate(m, m); g.beginPath(); for (let i = 0; i <= 90; i++) { const w = i / 90 * Math.PI * 2, r = 226 + Math.sin(w * 5 + .6) * 9 + Math.sin(w * 9 + 2) * 6 + Math.sin(w * 3) * 7; g.lineTo(Math.cos(w) * r, Math.sin(w) * r); } g.closePath();
    let v = g.createRadialGradient(-80, -100, 20, 0, 0, 250); v.addColorStop(0, '#fff3c4'); v.addColorStop(.35, '#eec04f'); v.addColorStop(.75, '#b97a18'); v.addColorStop(1, '#6d4207'); g.fillStyle = v; g.fill();
    v = g.createLinearGradient(-150, -150, 150, 150); v.addColorStop(0, '#8d5a0d'); v.addColorStop(.5, '#dda43a'); v.addColorStop(1, '#ffe59a'); g.fillStyle = v; g.beginPath(); g.arc(0, 0, 172, 0, 7); g.fill();
    v = g.createLinearGradient(-130, -130, 130, 130); v.addColorStop(0, '#e9b94a'); v.addColorStop(1, '#b67a1a'); g.fillStyle = v; g.beginPath(); g.arc(0, 0, 164, 0, 7); g.fill();
    const praegen = (f) => { g.save(); g.translate(3, 4); g.fillStyle = '#fff0b4'; f(); g.restore(); g.save(); g.translate(-2, -2); g.fillStyle = '#5e3905'; f(); g.restore(); g.fillStyle = '#8a560d'; f(); };
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 150px "Kontor Titel", Georgia, serif'; praegen(() => g.fillText('JK', 0, 12));
    g.font = '700 30px "Segoe UI", system-ui, sans-serif'; const T = 'KONTOR'; [...T].forEach((b, i) => { const w = (i - (T.length - 1) / 2) * .27; g.save(); g.rotate(w); g.translate(0, -132); praegen(() => g.fillText(b, 0, 0)); g.restore(); });
    g.fillStyle = '#8a560d'; for (let i = 0; i < 9; i++) { const w = Math.PI / 2 + (i - 4) * .2; g.beginPath(); g.arc(Math.cos(w) * 132, Math.sin(w) * 132, 4.5, 0, 7); g.fill(); }
    return c;
  }

  /* ---------- Zeichnen (WebGL 2, ohne fremde Bausteine) ---------- */
  const VS = `#version 300 es
  in vec3 p; in vec2 t; in vec3 b; uniform mat4 M; uniform vec4 schatten; out vec3 w; out vec2 uv; out vec3 bar;
  void main(){ vec3 q = p; if (schatten.w > 0.) { q = vec3(p.x + p.y * schatten.x, schatten.z, p.z + p.y * schatten.y); } w = q; uv = t; bar = b; gl_Position = M * vec4(q, 1.); }`;
  const FS = `#version 300 es
  precision highp float; in vec3 w; in vec2 uv; in vec3 bar; uniform int art; uniform sampler2D bild; uniform vec3 auge, licht; uniform float deck, falz, glanz; out vec4 aus;
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
  float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * n(p); p = p * 2.03 + 7.; a *= .5; } return s; }
  void main(){
    vec3 v = normalize(auge - w), l = normalize(licht - w);
    if (art == 0) {                                   /* Schreibtisch: dunkles Nussholz unter einer Lampe */
      vec2 q = w.xz * vec2(.5, 2.6); float a = fbm(q * 1.4 + fbm(q * .7) * 2.2), ring = .5 + .5 * sin(a * 24.), poren = smoothstep(.62, .9, n(w.xz * vec2(9., 150.)));
      vec3 f = mix(vec3(.052,.030,.030), vec3(.150,.086,.066), a * .75 + ring * .22) * (1. - poren * .35);
      float fuge = smoothstep(.012, .0, abs(fract(w.z * .42 + .2) - .5) * 2.38 ); f *= 1. - fuge * .6;
      float e = 2.6 / (1. + .32 * dot(w.xz - vec2(-.35, -.5), w.xz - vec2(-.35, -.5))); vec3 hv = normalize(l + v);
      f = f * (.35 + e) * vec3(1.1, .98, .92) + vec3(.55,.42,.75) * pow(max(dot(hv, vec3(0,1,0)), 0.), 60.) * .16 * (.6 + ring * .4);
      float r = length(w.xz * vec2(.7, 1.)); aus = vec4(mix(vec3(.018, .011, .014), pow(f, vec3(.88)), .1 + .9 * smoothstep(5.6, .9, r)) , 1.) * deck; return;
    }
    if (art == 1) { aus = vec4(0., 0., 0., deck); return; }                    /* Schatten */
    vec3 nn = normalize(cross(dFdx(w), dFdy(w))); if (dot(nn, v) < 0.) nn = -nn;
    if (art == 3) {                                   /* Siegel */
      vec4 c = texture(bild, uv); if (c.a < .5) discard; float g = pow(max(dot(normalize(l + v), nn), 0.), 26.);
      float streif = exp(-pow((uv.x + uv.y - glanz) * 7., 2.)); aus = vec4(c.rgb * (.62 + .55 * max(dot(nn, l), 0.)) + vec3(1., .86, .5) * (g * .3 + streif * .55), 1.) * deck; return;
    }
    vec3 c = gl_FrontFacing ? texture(bild, uv).rgb : vec3(.93, .90, .97) * (.97 + .05 * n(uv * 260.));
    float d = max(dot(nn, l), 0.), durch = max(dot(-nn, l), 0.) * .28, rand = pow(1. - max(dot(nn, v), 0.), 3.);
    float kante = min(min(bar.x, bar.y), bar.z), linie = smoothstep(.022, .0, kante) * falz;
    vec3 f = c * (vec3(.27, .24, .36) + vec3(.70, .655, .58) * d + vec3(.75, .58, .5) * durch) + vec3(.55, .42, 1.) * rand * .16; f = mix(f, f * 1.18 + .03, linie);
    aus = vec4(f, 1.) * deck;
  }`;
  const mul = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) o[j * 4 + i] += a[k * 4 + i] * b[j * 4 + k]; return o; };
  const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = (a) => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); }, punkt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function kamera(auge, ziel, seite) { const f = norm(ziel.map((x, i) => x - auge[i])), s = norm(kreuz(f, [0, 1, 0])), u = kreuz(s, f), k = 1 / Math.tan(.34), n = .1, w = 40;
    return mul(new Float32Array([k / seite, 0, 0, 0, 0, k, 0, 0, 0, 0, (w + n) / (n - w), -1, 0, 0, 2 * w * n / (n - w), 0]), new Float32Array([s[0], u[0], -f[0], 0, s[1], u[1], -f[1], 0, s[2], u[2], -f[2], 0, -punkt(s, auge), -punkt(u, auge), punkt(f, auge), 1])); }

  function buehne(canvas, post) {
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true }); if (!gl) return null;
    const sh = (t, q) => { const s = gl.createShader(t); gl.shaderSource(s, q); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS)); ['p', 't', 'b'].forEach((n, i) => gl.bindAttribLocation(P, i, n)); gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(P)); gl.useProgram(P);
    const U = Object.fromEntries(['M', 'schatten', 'art', 'bild', 'auge', 'licht', 'deck', 'falz', 'glanz'].map(n => [n, gl.getUniformLocation(P, n)]));
    const bild = (c) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const e = gl.getExtension('EXT_texture_filter_anisotropic'); if (e) gl.texParameterf(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 8); return t; };
    const brief = bild(briefbild(post)), siegel = bild(siegelbild()), puffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, puffer); [[0, 3, 0], [1, 2, 12], [2, 3, 20]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 32, o); });
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const male = (d) => { gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STREAM_DRAW); gl.drawArrays(gl.TRIANGLES, 0, d.length / 8); };
    const tisch = [[-24, -24], [24, -24], [24, 24], [-24, -24], [24, 24], [-24, 24]].flatMap(([x, z]) => [x, -.004, z, 0, 0, 1, 1, 1]);
    return { gl, weg() { const e = gl.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); },
      bild({ punkte, ort, gier, neig, roll, tischdeck, blattdeck, falz, siegelda, glanz, auge, ziel }) {
        const b = Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 2)), h = Math.round(canvas.clientHeight * Math.min(devicePixelRatio, 2)); if (canvas.width !== b || canvas.height !== h) { canvas.width = b; canvas.height = h; }
        gl.viewport(0, 0, b, h); gl.clearColor(.018 * tischdeck, .011 * tischdeck, .014 * tischdeck, tischdeck); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        const cg = Math.cos(gier), sg = Math.sin(gier), cn = Math.cos(neig), sn = Math.sin(neig), cr = Math.cos(roll), sr = Math.sin(roll);
        const stell = ([x, y, z]) => { [y, z] = [y * cr - z * sr, y * sr + z * cr]; [x, y] = [x * cn - y * sn, x * sn + y * cn]; return [x * cg + z * sg + ort[0], y + ort[1], -x * sg + z * cg + ort[2]]; };
        const W = {}; for (const n of NAMEN) W[n] = stell(punkte[n]); const netz = [];
        for (const d of DREI) d.forEach((n, i) => netz.push(...W[n], ...uvVon(FLACH[n]), +(i === 0), +(i === 1), +(i === 2)));
        gl.uniformMatrix4fv(U.M, false, kamera(auge, ziel, b / h)); gl.uniform3fv(U.auge, auge); gl.uniform3f(U.licht, -2.6, 5.2, -1.4); gl.uniform1f(U.falz, falz); gl.uniform1f(U.glanz, glanz); gl.uniform4f(U.schatten, 0, 0, 0, 0);
        if (tischdeck > .002) { gl.uniform1i(U.art, 0); gl.uniform1f(U.deck, tischdeck); gl.depthMask(false); gl.disable(gl.BLEND); male(tisch); gl.enable(gl.BLEND); gl.depthMask(true);
          /* weicher Schatten: viele leicht versetzte Abdrücke, jeder deckt einen Punkt nur einmal */
          gl.uniform1i(U.art, 1); const hoch = Math.max(0, ort[1]), N = 14; gl.uniform1f(U.deck, tischdeck * .062 / (1 + hoch * .5)); for (let i = 0; i < N; i++) { const w = i * 2.4, r = Math.sqrt(i / N) * (.05 + hoch * .09); gl.uniform4f(U.schatten, .42 + Math.cos(w) * r, .26 + Math.sin(w) * r, .0004 + i * .0002, 1); male(netz); }
          gl.uniform4f(U.schatten, 0, 0, 0, 0); gl.clear(gl.DEPTH_BUFFER_BIT); }
        gl.uniform1i(U.art, 2); gl.uniform1f(U.deck, blattdeck); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, brief); male(netz);
        if (siegelda > 0) {   /* Das Siegel klebt am Ansatz des Halses, auf der Seite, die man sieht */
          const A = W.O, B = W.M0, C = W.hP, mitte = [0, 1, 2].map(i => A[i] * .28 + B[i] * .34 + C[i] * .38); let nn = norm(kreuz(C.map((x, i) => x - A[i]), B.map((x, i) => x - A[i]))); if (punkt(nn, auge.map((x, i) => x - mitte[i])) < 0) nn = nn.map(x => -x);
          const u = norm(kreuz([0, 1, 0].map((x, i) => x + (Math.abs(nn[1]) > .9 ? [0, -1, -1][i] : 0)), nn)), v = kreuz(nn, u), hoehe = (1 - siegelda) * .9, r = .165 * (1 + (1 - siegelda) * .35) * (1 - .2 * falz); gl.uniform1i(U.art, 3); gl.uniform1f(U.deck, blattdeck * klemm(siegelda * 3)); gl.bindTexture(gl.TEXTURE_2D, siegel);
          for (let s = 0; s < 6; s++) { const o = .012 + s * .005 + hoehe, e = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].flatMap(([x, y]) => [...[0, 1, 2].map(i => mitte[i] + (u[i] * x + v[i] * y) * r + nn[i] * o), (x + 1) / 2, (1 - y) / 2, 1, 1, 1]); male(e); }
        }
      } };
  }

  /* ---------- Ablauf ---------- */
  const POSE = [FLACH, zelt(), grundform()];
  function kranich({ an, betreff, text, senden }) {
    const wenig = matchMedia('(prefers-reduced-motion: reduce)').matches; if (wenig) return Promise.resolve(senden).catch(() => {});
    const c = document.createElement('canvas'); c.className = 'kranich'; c.setAttribute('aria-hidden', 'true'); document.body.append(c);
    let B; try { B = buehne(c, { an, betreff, text }); } catch (e) { console.warn('Kranich:', e.message); } if (!B) { c.remove(); return Promise.resolve(senden).catch(() => {}); }
    let ergebnis = null; Promise.resolve(senden).then(() => { ergebnis = 'gut'; }, () => { ergebnis = 'schlecht'; });
    return new Promise((fertig) => {
      const start = performance.now(); let losAb = null, zurueckAb = null, vorbei = false, schluss = false;
      const ende = () => { if (vorbei) return; vorbei = true; removeEventListener('keydown', taste, true); c.classList.add('fort'); setTimeout(() => { B.weg(); c.remove(); }, 260); Promise.resolve(senden).catch(() => {}).then(fertig); };
      const taste = (e) => { if (['Escape', 'Enter', ' '].includes(e.key)) { e.preventDefault(); e.stopPropagation(); ende(); } }; c.addEventListener('click', ende); addEventListener('keydown', taste, true);
      const bild = (jetzt) => {
        if (vorbei) return; let t = (jetzt - start) / 1000 * 1.15;
        if (ergebnis === 'schlecht' && zurueckAb == null && losAb == null && t > .3) zurueckAb = Math.min(t, 5);
        if (zurueckAb != null) { t = zurueckAb - (t - zurueckAb) * 2.2; if (t <= .9) schluss = true; }
        else if (losAb == null && ergebnis === 'gut' && t >= 5) { losAb = t; c.classList.add('fliegt'); removeEventListener('keydown', taste, true); fertig(); }   /* ab hier kann man weiterarbeiten */
        zeichnen(B, t, losAb == null ? 0 : t - losAb); if (schluss || (losAb != null && t - losAb > 3.8)) return ende(); requestAnimationFrame(bild);
      }; requestAnimationFrame(bild);
    });
  }
  function zeichnen(B, t, flug) {
    const f1 = phase(t, 1.5, 2.6), f2 = phase(t, 2.45, 3.4), f3 = phase(t, 3.25, 4.5), los = weich(flug / 1.3), f = klemm(flug / 3.8);
    const takt = t * 2.6 + flug * flug * .9, kraft = .1 + los * .42, V3 = vogel(.52 + Math.sin(takt) * kraft + los * .02, .42 + Math.sin(takt - .75) * kraft * 1.5 + los * .1), punkte = {};
    for (const n of NAMEN) { let p = V.misch(POSE[0][n], POSE[1][n], f1); p = V.misch(p, POSE[2][n], f2); p = V.misch(p, V3[n], f3); punkte[n] = p; }
    const auf = phase(t, 0, .7), schweb = phase(t, 4.2, 5) * (1 - los) * (.05 + Math.sin(t * 1.7) * .02), weg = f * f * (3 - 2 * f), hub = los * .45 + f * f * 3.1;
    const ein = weich((t - .9) / .55), blick = phase(t, 1.4, 4.6);
    B.bild({ punkte, ort: [weg * 6.6 - .08 * blick, .012 + schweb + hub - .1 * f3 * (1 - los), -weg * 11], gier: Math.PI / 4 * -1 * (1 - f3) + f3 * (-.42 + los * .5), neig: los * .3 * (1 - f * .5), roll: Math.sin(f * Math.PI) * .22,
      tischdeck: auf * (1 - phase(flug, .25, 1.5)), blattdeck: auf * (1 - phase(flug, 3, 3.8)), falz: Math.max(f1, f2, f3), siegelda: ein, glanz: (t - 1.35) * 2.2 % 6, auge: [0 + blick * .5, 4.5 - blick * 2.6, 2.7 + blick * 1.75], ziel: [0, .05 + blick * .42 + los * .2, .06 - blick * .1] });
  }
  window.kranich = kranich; window.kranichProbe = (c, post) => { const B = buehne(c, post); return (t, flug = 0) => zeichnen(B, t, flug); };
})();
