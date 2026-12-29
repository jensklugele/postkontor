/* Postkontor – der Kranich: Die geschriebene Mail schwebt als Brief im freien Raum, bekommt Poststempel und goldenes Siegel,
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
    const kurz = (t, b) => { t = String(t || '').replace(/\s+/g, ' ').trim(); if (g.measureText(t).width <= b) return t; while (t && g.measureText(t + ' …').width > b) t = t.slice(0, -1); return t.trim() + ' …'; };
    g.fillStyle = '#4a3a78'; g.font = '600 25px "Segoe UI", system-ui, sans-serif'; g.fillText(kurz('An ' + (an || ''), 560), 92, 112);
    g.fillStyle = '#1d1730'; for (let k = 46; k >= 32; k -= 2) { g.font = `600 ${k}px "Kontor Titel", Georgia, serif`; if (g.measureText(betreff || '').width <= 560) break; } g.fillText(kurz(betreff || 'Ohne Betreff', 560), 92, 182);
    g.strokeStyle = 'rgba(124,58,237,.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(92, 212); g.lineTo(932, 212); g.stroke();
    g.fillStyle = '#2b2540'; g.font = '27px Georgia, "Times New Roman", serif'; let y = 268;
    for (const absatz of String(text || '').replace(/\r/g, '').split('\n')) { let z = ''; for (const w of absatz.split(/\s+/)) { if (g.measureText(z + ' ' + w).width > 830) { g.fillText(z, 92, y); y += 40; z = w; if (y > 930) break; } else z = z ? z + ' ' + w : w; } if (y > 930) break; g.fillText(z, 92, y); y += z ? 40 : 26; if (y > 930) break; }
    return c;
  }
  /* Poststempel: runder Tagesstempel mit Datum und Wellen, leicht ungleichmäßig wie echte Stempelfarbe */
  const STEMPEL = { u: .775, v: .125, b: .2, h: .1 };          // Mitte und halbe Größe auf dem Blatt
  function stempelbild() {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'), F = '#4c2a94', d = new Date(), zwei = (n) => String(n).padStart(2, '0');
    g.translate(512, 256); g.rotate(-.1); g.strokeStyle = g.fillStyle = F; g.lineCap = 'round';
    g.lineWidth = 9; g.beginPath(); g.arc(-215, 0, 196, 0, 7); g.stroke(); g.lineWidth = 4; g.beginPath(); g.arc(-215, 0, 132, 0, 7); g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 40px "Segoe UI", system-ui, sans-serif';
    const bogen = (T, mitte, r, unten) => [...T].forEach((b, i) => { const w = (i - (T.length - 1) / 2) * .235 * (unten ? -1 : 1) + mitte; g.save(); g.translate(-215, 0); g.rotate(w); g.translate(0, unten ? r : -r); g.fillText(b, 0, 0); g.restore(); });
    bogen('POSTKONTOR', 0, 163); bogen('VERSCHICKT', 0, 163, true);
    g.font = '700 50px "Segoe UI", system-ui, sans-serif'; g.fillText(`${zwei(d.getDate())}.${zwei(d.getMonth() + 1)}.${zwei(d.getFullYear() % 100)}`, -215, -20); g.font = '600 38px "Segoe UI", system-ui, sans-serif'; g.fillText(`${zwei(d.getHours())}:${zwei(d.getMinutes())}`, -215, 36);
    g.lineWidth = 8; for (let i = 0; i < 5; i++) { g.beginPath(); for (let x = 0; x <= 470; x += 8) g.lineTo(6 + x, (i - 2) * 58 + Math.sin(x / 38) * 15); g.stroke(); }
    g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * .5})`; g.beginPath(); g.arc(Math.random() * 1100 - 550, Math.random() * 560 - 280, Math.random() * 3.4, 0, 7); g.fill(); }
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
  in vec3 p; in vec2 t; in vec3 b; uniform mat4 M; out vec3 w; out vec2 uv; out vec3 bar;
  void main(){ w = p; uv = t; bar = b; gl_Position = M * vec4(p, 1.); }`;
  const FS = `#version 300 es
  precision highp float; in vec3 w; in vec2 uv; in vec3 bar; uniform int art; uniform sampler2D bild, abdruck; uniform vec3 auge, licht; uniform vec4 feld; uniform float deck, falz, glanz, zeit, seite, stempel; out vec4 aus;
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
  float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * n(p); p = p * 2.03 + 7.; a *= .5; } return s; }
  void main(){
    vec3 v = normalize(auge - w), l = normalize(licht - w);
    if (art == 0) {                                   /* Freier Raum: tiefes Violett, ferner Nebel, Licht von oben links, schwebender Staub. Kein Boden, keine Wand. */
      vec2 q = vec2(w.x * seite, w.y); float a = fbm(q * 1.1 + vec2(zeit * .018, 3.) + fbm(q * .8 - zeit * .012) * 1.6);
      vec3 f = mix(vec3(.022,.014,.046), vec3(.115,.062,.225), smoothstep(.25, .85, a) * exp(-dot(q, q) * .28));
      f += vec3(.30,.19,.56) * exp(-dot(q - vec2(0., .04), q - vec2(0., .04)) * 1.5) * .42 + vec3(.55,.40,.20) * exp(-length(q - vec2(-seite * .9, 1.1)) * 1.5) * .22;
      for (int i = 0; i < 3; i++) { float k = float(i), m = 5. + k * 4.; vec2 r = q * m + vec2(zeit * (.10 + k * .05), -zeit * (.16 + k * .04)) + k * 17.3, z = floor(r), o = vec2(h(z), h(z + 4.7)) * .6 + .2;
        float an = step(.80, h(z + 9.1)), l = an * exp(-dot(fract(r) - o, fract(r) - o) * (260. - k * 60.)) * (.55 + .45 * sin(zeit * 1.1 + h(z) * 40.)); f += mix(vec3(1., .84, .52), vec3(.78, .70, 1.), h(z + 2.2)) * l * (.6 - k * .14); }
      f *= 1. - .45 * smoothstep(.7, 2.1, length(q)); f += (h(gl_FragCoord.xy) - .5) / 255.; aus = vec4(f, 1.) * deck; return;
    }
    if (art == 4) { float a = texture(bild, uv).a * deck; aus = vec4(vec3(.66, .50, 1.) * a, a); return; }      /* Stempel im Anflug */
    vec3 nn = normalize(cross(dFdx(w), dFdy(w))); if (dot(nn, v) < 0.) nn = -nn;
    if (art == 3) {                                   /* Siegel */
      vec4 c = texture(bild, uv); if (c.a < .5) discard; float g = pow(max(dot(normalize(l + v), nn), 0.), 26.);
      float streif = exp(-pow((uv.x + uv.y - glanz) * 7., 2.)); aus = vec4(c.rgb * (.62 + .55 * max(dot(nn, l), 0.)) + vec3(1., .86, .5) * (g * .3 + streif * .55), 1.) * deck; return;
    }
    vec3 c = gl_FrontFacing ? texture(bild, uv).rgb : vec3(.93, .90, .97) * (.97 + .05 * n(uv * 260.));
    vec2 su = (uv - feld.xy) / feld.zw * .5 + .5; if (gl_FrontFacing && stempel > 0. && all(greaterThan(su, vec2(0.))) && all(lessThan(su, vec2(1.)))) { vec4 s = texture(abdruck, su); c = mix(c, c * vec3(.36, .23, .66), s.a * stempel); }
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
    const U = Object.fromEntries(['M', 'art', 'bild', 'auge', 'licht', 'deck', 'falz', 'glanz', 'zeit', 'seite', 'stempel', 'abdruck', 'feld'].map(n => [n, gl.getUniformLocation(P, n)]));
    const bild = (c) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const e = gl.getExtension('EXT_texture_filter_anisotropic'); if (e) gl.texParameterf(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 8); return t; };
    const brief = bild(briefbild(post)), siegel = bild(siegelbild()), stempelT = bild(stempelbild()), puffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, puffer); [[0, 3, 0], [1, 2, 12], [2, 3, 20]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 32, o); });
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const male = (d) => { gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STREAM_DRAW); gl.drawArrays(gl.TRIANGLES, 0, d.length / 8); };
    const raum = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].flatMap(([x, y]) => [x, y, .999, 0, 0, 1, 1, 1]), EINS = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    return { gl, weg() { const e = gl.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); },
      bild({ punkte, ort, gier, neig, roll, raumdeck, blattdeck, falz, stempelda, siegelda, glanz, zeit, auge, ziel }) {
        const b = Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 2)), h = Math.round(canvas.clientHeight * Math.min(devicePixelRatio, 2)); if (canvas.width !== b || canvas.height !== h) { canvas.width = b; canvas.height = h; }
        gl.viewport(0, 0, b, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        const cg = Math.cos(gier), sg = Math.sin(gier), cn = Math.cos(neig), sn = Math.sin(neig), cr = Math.cos(roll), sr = Math.sin(roll);
        const stell = ([x, y, z]) => { [y, z] = [y * cr - z * sr, y * sr + z * cr]; [x, y] = [x * cn - y * sn, x * sn + y * cn]; return [x * cg + z * sg + ort[0], y + ort[1], -x * sg + z * cg + ort[2]]; };
        const W = {}; for (const n of NAMEN) W[n] = stell(punkte[n]); const netz = [];
        for (const d of DREI) d.forEach((n, i) => netz.push(...W[n], ...uvVon(FLACH[n]), +(i === 0), +(i === 1), +(i === 2)));
        gl.uniform3fv(U.auge, auge); gl.uniform3f(U.licht, -2.6, 5.2, -1.4); gl.uniform1f(U.falz, falz); gl.uniform1f(U.glanz, glanz); gl.uniform1f(U.zeit, zeit); gl.uniform1f(U.seite, b / h);
        gl.uniform1i(U.bild, 0); gl.uniform1i(U.abdruck, 1); gl.uniform4f(U.feld, STEMPEL.u, STEMPEL.v, STEMPEL.b, STEMPEL.h); gl.uniform1f(U.stempel, stempelda >= 1 ? 1 : 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, stempelT); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, brief);
        if (raumdeck > .002) { gl.uniformMatrix4fv(U.M, false, EINS); gl.uniform1i(U.art, 0); gl.uniform1f(U.deck, raumdeck); gl.depthMask(false); male(raum); gl.depthMask(true); }
        gl.uniformMatrix4fv(U.M, false, kamera(auge, ziel, b / h));
        gl.uniform1i(U.art, 2); gl.uniform1f(U.deck, blattdeck); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, brief); male(netz);
        if (stempelda > 0 && stempelda < 1) {   /* Der Stempel kommt von oben, klein über dem Blatt wird er zum Abdruck */
          const hoehe = (1 - stempelda) * 1.3 + .01, gr = 1 + (1 - stempelda) * .5, e = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].flatMap(([x, y]) => { const u = STEMPEL.u + x * STEMPEL.b * gr, v = STEMPEL.v + y * STEMPEL.h * gr; return [...stell([S * (u + v - 1), hoehe, S * (v - u)]), (x + 1) / 2, (y + 1) / 2, 1, 1, 1]; });
          gl.uniform1i(U.art, 4); gl.uniform1f(U.deck, blattdeck * klemm(stempelda * 1.6)); gl.bindTexture(gl.TEXTURE_2D, stempelT); gl.depthMask(false); male(e); gl.depthMask(true);
        }
        if (siegelda > 0) {   /* Das Siegel klebt am Ansatz des Halses, auf der Seite, die man sieht */
          const A = W.O, B = W.M0, C = W.hP, mitte = [0, 1, 2].map(i => A[i] * .28 + B[i] * .34 + C[i] * .38); let nn = norm(kreuz(C.map((x, i) => x - A[i]), B.map((x, i) => x - A[i]))); if (punkt(nn, auge.map((x, i) => x - mitte[i])) < 0) nn = nn.map(x => -x);
          const u = norm(kreuz([0, 1, 0].map((x, i) => x + (Math.abs(nn[1]) > .9 ? [0, -1, -1][i] : 0)), nn)), v = kreuz(nn, u), hoehe = (1 - siegelda) * .9, r = .165 * (1 + (1 - siegelda) * .35) * (1 - .2 * falz); gl.uniform1i(U.art, 3); gl.uniform1f(U.deck, blattdeck * klemm(siegelda * 3)); gl.bindTexture(gl.TEXTURE_2D, siegel);
          for (let s = 0; s < 6; s++) { const o = .012 + s * .005 + hoehe, e = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].flatMap(([x, y]) => [...[0, 1, 2].map(i => mitte[i] + (u[i] * x + v[i] * y) * r + nn[i] * o), (x + 1) / 2, (1 - y) / 2, 1, 1, 1]); male(e); }
        }
      } };
  }

  /* ---------- Ablauf ---------- */
  const SCHLAG = 560, ABFLUG = 8, FLUG = 6;      // ein Schlag in Millisekunden; zwei Takte bis zum Abheben, danach sechs Schläge Flug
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
        if (vorbei) return; let t = (jetzt - start) / SCHLAG;      /* Zeit in Schlägen */
        if (ergebnis === 'schlecht' && zurueckAb == null && losAb == null && t > .5) zurueckAb = Math.min(t, 7);
        if (zurueckAb != null) { t = zurueckAb - (t - zurueckAb) * 2.2; if (t <= 1.3) schluss = true; }
        else if (losAb == null && ergebnis === 'gut' && t >= ABFLUG) { losAb = Math.floor(t);   /* auch nach Wartezeit genau auf dem Schlag */ c.classList.add('fliegt'); removeEventListener('keydown', taste, true); fertig(); }   /* ab hier kann man weiterarbeiten */
        zeichnen(B, t, losAb == null ? 0 : t - losAb); if (schluss || (losAb != null && t - losAb > FLUG)) return ende(); requestAnimationFrame(bild);
      }; requestAnimationFrame(bild);
    });
  }
  /* Alles fällt auf den Schlag: 1 Brief ist da · 2 Poststempel · 3 Siegel · 4, 5, 6 je eine Falte · 7 Flügelschlag · 8 Abflug.
     t und flug zählen in Schlägen. Jede Bewegung endet auf dem Schlag, dazwischen ist kurz Ruhe. */
  function zeichnen(B, t, flug) {
    const f1 = phase(t, 3.2, 4), f2 = phase(t, 4.2, 5), f3 = phase(t, 5.15, 6), los = weich(flug / 2), f = klemm(flug / FLUG), ruhig = 1 - los, TAU = Math.PI * 2;
    const stoss = (ab, k = 1) => t < ab ? 0 : k * Math.exp(-(t - ab) * 3.2) * Math.sin((t - ab) * TAU), druck = stoss(2, .15) + stoss(3, .15) + stoss(4, .07) + stoss(5, .07) + stoss(6, .07);
    const wach = phase(t, 6, 7), schwung = (v) => Math.cos((t - v) * TAU) * (.06 + wach * .16 + los * .24), V3 = vogel(.5 + schwung(0), .42 + los * .08 + schwung(.13) * 1.45), punkte = {};      /* ein Flügelschlag je Schlag, oben genau auf der Eins */
    for (const n of NAMEN) { let p = V.misch(POSE[0][n], POSE[1][n], f1); p = V.misch(p, POSE[2][n], f2); p = V.misch(p, V3[n], f3); punkte[n] = p; }
    const auf = phase(t, 0, 1), weg = f * f * (3 - 2 * f), hub = los * .45 + f * f * 3.1 - Math.cos((t - .25) * TAU) * .035 * wach, w4 = Math.sin(t * TAU / 4), v4 = Math.cos(t * TAU / 4);      /* schweben: eine Welle je Takt */
    const st = klemm((t - 1.25) / .75), sg = klemm((t - 2.25) / .75), blick = phase(t, 3.2, 6), schweb = (w4 * .05 - (1 - auf) * .8 - druck) * ruhig;
    B.bild({ punkte, ort: [weg * 6.6 - .08 * blick, schweb + hub + .08 * f3 * ruhig, -weg * 11], gier: -Math.PI / 4 * (1 - f3) + f3 * (-.42 + los * .5) + v4 * .03 * ruhig, neig: los * .3 * (1 - f * .5) + (w4 * .04 + druck * .5) * ruhig, roll: Math.sin(f * Math.PI) * .22 + (v4 * .045 + (1 - auf) * .5 + druck * .5) * ruhig,
      raumdeck: phase(t, 0, .8) * (1 - phase(flug, .5, 2.5)), blattdeck: auf * (1 - phase(flug, 4.8, 6)), falz: Math.max(f1, f2, f3), stempelda: st * st, siegelda: sg * sg, glanz: ((t - 3) * .9) % 3.6, zeit: (t + flug) * .56, auge: [0 + blick * .5, 4.95 - blick * 3.05, 2.2 + blick * 2.25], ziel: [0, .05 + blick * .42 + los * .2, .04 - blick * .08] });
  }
  window.kranich = kranich; window.kranichProbe = (c, post) => { const B = buehne(c, post); return (t, flug = 0) => zeichnen(B, t, flug); };
})();
