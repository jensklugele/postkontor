// Das räumliche Kontor-Zeichen (Glas, Silber, Gold) an festen Plätzen: Startbildschirm, oben links im Menü, „Über dieses Programm“.
// Läuft in beiden Oberflächen, „Klassisch“ und „Horizont“. Eine einzige Grafikfläche malt alle Plätze.
// Grundsatz: nur Schmuck. Ohne Grafikkarte, bei Fehlern oder bis alles bereit ist, bleibt das gewohnte Bild stehen.
import { GEMEINSAM, ZEICHEN } from './bilder.js';
const ruhig = () => false;

const reduziert = () => ruhig() || matchMedia('(prefers-reduced-motion: reduce)').matches;
const weich = w => (w < .5 ? 4 * w * w * w : 1 - Math.pow(2 - 2 * w, 3) / 2);
const VOLL = Math.PI * 2, GROESSTE = 512;

/* Drehwinkel nach Sekunden. „dreh“: immer rundherum. „sanft“: schwingt, alle 14 Sekunden eine Runde. „start“: eine Runde, dann schwingen. */
export function winkel(art, s) {
  const schwung = .15 * Math.sin(s * .9);
  if (art === 'dreh') return (s / 9 % 1) * VOLL;
  if (art === 'start') return VOLL * weich(Math.min(1, s / 2.4)) + (s > 2.4 ? .15 * Math.sin((s - 2.4) * .9) : 0);
  const r = s % 14; return schwung + (r > 11 ? VOLL * weich((r - 11) / 3) : 0);
}

let G = null, kaputt = false, laeuft = false, letzt = 0;
const PLAETZE = new Set();

function bauen() {
  const cv = document.createElement('canvas'); cv.width = cv.height = GROESSTE;
  const gl = cv.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: document.documentElement.classList.contains('os-mac') ? 'low-power' : 'high-performance' });
  if (!gl) throw new Error('WebGL2 fehlt');
  cv.addEventListener('webglcontextlost', () => aufgeben('Grafik verloren'));
  const teil = (art, q) => { const x = gl.createShader(art); gl.shaderSource(x, q); gl.compileShader(x); return x; };
  const pr = gl.createProgram();
  gl.attachShader(pr, teil(gl.VERTEX_SHADER, '#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0,1);}'));
  gl.attachShader(pr, teil(gl.FRAGMENT_SHADER, GEMEINSAM + ZEICHEN));
  gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr);
  G = { cv, gl, pr, orte: {}, fertig: false, neben: gl.getExtension('KHR_parallel_shader_compile') };
}
/* Übersetzen läuft nebenher, damit der Programmstart nie darauf wartet */
function bereit() {
  if (G.fertig) return true;
  const { gl, pr, neben } = G;
  if (neben && !gl.getProgramParameter(pr, neben.COMPLETION_STATUS_KHR)) return false;
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr) || 'Bildprogramm');
  gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.clearColor(0, 0, 0, 0);
  return (G.fertig = true);
}
function aufgeben(grund) {
  if (kaputt) return; kaputt = true; console.warn('Räumliches Zeichen nicht möglich:', grund);
  for (const p of PLAETZE) { p.cv.remove(); p.bild.classList.remove('k3d-ersatz'); if (p.rahmen) p.rahmen.classList.remove('k3d-an'); }
  PLAETZE.clear(); G = null;
}
function malen(p, jetzt) {
  const { gl, orte, cv, pr } = G, u = n => orte[n] || (orte[n] = gl.getUniformLocation(pr, n));
  const n = Math.min(GROESSTE, Math.round(p.cv.clientWidth * 2)); if (n < 2) return;
  if (p.cv.width !== n || p.cv.height !== n) p.cv.width = p.cv.height = n;
  const still = reduziert(), s = (jetzt - p.ab) / 1000;
  gl.viewport(0, 0, n, n); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.uniform2f(u('res'), n, n); gl.uniform2f(u('maus'), .5, .4); gl.uniform1f(u('mode'), 0); gl.uniform1f(u('t'), 14);
  gl.uniform1f(u('glanz'), 0); gl.uniform2f(u('dreh'), still ? .15 : winkel(p.art, s), still ? -.1 : -.1 + .04 * Math.sin(s * .7));
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  p.g.clearRect(0, 0, n, n); p.g.drawImage(cv, 0, GROESSTE - n, n, n, 0, 0, n, n); p.gemalt = true;
}
const sichtbar = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.bottom > 0 && r.top < innerHeight; };
function takt(jetzt) {
  if (kaputt) { laeuft = false; return; }
  for (const p of PLAETZE) if (!p.bild.isConnected) PLAETZE.delete(p);
  if (!PLAETZE.size || document.hidden) { laeuft = false; return; }
  let weiter = !reduziert();
  if (jetzt - letzt >= 31) {
    letzt = jetzt;
    try {
      if (!bereit()) weiter = true;
      else for (const p of PLAETZE) {
        if (!p.cv.isConnected) { p.ab = jetzt; p.bild.after(p.cv); p.bild.classList.add('k3d-ersatz'); if (p.rahmen) p.rahmen.classList.add('k3d-an'); }
        /* Fenster im Hintergrund: stehen lassen, nur den Startbildschirm nicht */
        if (sichtbar(p.cv) && (!p.gemalt || p.art === 'start' || document.hasFocus())) malen(p, jetzt);
      }
    } catch (e) { aufgeben(e.message); laeuft = false; return; }
  } else weiter = true;
  if (weiter) requestAnimationFrame(takt); else laeuft = false;
}
function los() { if (!laeuft && !kaputt && PLAETZE.size) { laeuft = true; requestAnimationFrame(takt); } }
addEventListener('visibilitychange', los); addEventListener('focus', los);

/* bild: das gewohnte <img>, es bleibt als Ersatz im Dokument. art: 'dreh', 'sanft' oder 'start'. */
export function zeichenEinsetzen(bild, art, rahmen = null) {
  if (!bild || kaputt) return;
  try { if (!G) bauen(); } catch (e) { aufgeben(e.message); return; }
  const cv = document.createElement('canvas'); cv.className = 'k3d k3d-' + art; cv.setAttribute('aria-hidden', 'true');
  PLAETZE.add({ bild, art, rahmen, cv, g: cv.getContext('2d'), ab: performance.now(), gemalt: false }); los();
}
