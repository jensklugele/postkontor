/* „Lokal“ oben: der Ring dreht sich, solange Post geholt wird */
const lampe = (an) => { const l = document.getElementById('lokal-lampe'); if (l) l.classList.toggle('sync', an); };
/* Postkontor – kleine Uhr wie in Kontor (analog + digital, Datum, Kalenderwoche) */
(function () {
  const box = document.getElementById('pk-uhr'); if (!box) return;
  const NS = 'http://www.w3.org/2000/svg';
  const neu = (tag, a = {}) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(a)) e.setAttribute(k, v); return e; };
  const svg = neu('svg', { class: 'uhr', viewBox: '0 0 100 100', role: 'img', 'aria-label': 'Uhr' });
  svg.append(neu('circle', { cx: 50, cy: 50, r: 47, class: 'zb' }));
  for (let i = 0; i < 60; i++) svg.append(neu('line', { x1: 50, y1: i % 5 ? 6 : 5, x2: 50, y2: i % 5 ? 8 : 10, transform: `rotate(${i * 6} 50 50)`, class: i % 5 ? 'st' : 'sg' }));
  const zz = neu('g', { class: 'zz' });
  for (let i = 0; i < 12; i++) { const a = (i + 1) * Math.PI / 6; const t = neu('text', { x: (50 + 30.5 * Math.sin(a)).toFixed(2), y: (53.6 - 30.5 * Math.cos(a)).toFixed(2) }); t.textContent = i + 1; zz.append(t); }
  svg.append(zz);
  const h = neu('line', { x1: 50, y1: 54, x2: 50, y2: 29, class: 'zh' }), m = neu('line', { x1: 50, y1: 56, x2: 50, y2: 17, class: 'zm' });
  const s = neu('g'); s.append(neu('line', { x1: 50, y1: 60, x2: 50, y2: 12, class: 'zs' }), neu('circle', { cx: 50, cy: 12, r: 1.6, class: 'zsd' }));
  svg.append(h, m, s, neu('circle', { cx: 50, cy: 50, r: 2.8, class: 'zk' }), neu('circle', { cx: 50, cy: 50, r: 1.1, class: 'zm2' }));
  const dig = document.createElement('b'), dat = document.createElement('span');
  const text = document.createElement('div'); text.className = 'uhrt'; text.append(dig, dat);
  box.append(svg, text);
  function kw(d) { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const dn = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - dn); return Math.ceil(((t - new Date(Date.UTC(t.getUTCFullYear(), 0, 1))) / 864e5 + 1) / 7); }
  function tick() {
    const d = new Date(); const sek = d.getSeconds(), min = d.getMinutes() + sek / 60, std = (d.getHours() % 12) + min / 60;
    h.setAttribute('transform', `rotate(${std * 30} 50 50)`); m.setAttribute('transform', `rotate(${min * 6} 50 50)`); s.setAttribute('transform', `rotate(${sek * 6} 50 50)`);
    dig.textContent = d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
    dat.textContent = d.toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'short' }) + ' · KW ' + kw(d);
  }
  tick(); setInterval(tick, 1000);
})();

/* Wetter im Banner (Open-Meteo), alle 20 Minuten */
(function () {
  const box = document.getElementById('pk-wetter'); if (!box || !window.pkPost || !window.pkPost.wetter) return;
  function bild(code, tag) {
    if (code === 0) return tag ? '☀️' : '🌙'; if (code <= 2) return tag ? '🌤️' : '☁️'; if (code === 3) return '☁️';
    if (code === 45 || code === 48) return '🌫️'; if (code >= 51 && code <= 67) return '🌧️'; if (code >= 71 && code <= 77) return '❄️';
    if (code >= 80 && code <= 82) return '🌦️'; if (code >= 85 && code <= 86) return '🌨️'; if (code >= 95) return '⛈️'; return '🌡️';
  }
  function wort(code) {
    if (code === 0) return 'klar'; if (code <= 2) return 'heiter'; if (code === 3) return 'bedeckt'; if (code === 45 || code === 48) return 'Nebel';
    if (code >= 51 && code <= 57) return 'Niesel'; if (code >= 61 && code <= 67) return 'Regen'; if (code >= 71 && code <= 77) return 'Schnee';
    if (code >= 80 && code <= 82) return 'Schauer'; if (code >= 85 && code <= 86) return 'Schneeschauer'; if (code >= 95) return 'Gewitter'; return '';
  }
  async function holen() {
    const w = await window.pkPost.wetter().catch(() => null);
    if (!w) return;
    const z = document.createElement('span'); z.className = 'wz'; z.setAttribute('aria-hidden', 'true'); z.textContent = bild(w.code, w.tag);
    const t = document.createElement('b'); t.textContent = `${w.temp} °C`;
    const s = document.createElement('span'); s.textContent = `${wort(w.code)} · ${w.min}° / ${w.max}°`; t.title = w.ort;
    box.replaceChildren(z, t, s); box.title = `Wetter in ${w.ort}`; box.hidden = false;
  }
  holen(); setInterval(holen, 20 * 60000);
})();

/* Zeitleiste über die ganze Breite des Banners: füllt sich von Weiß bis ins tiefste Lila.
   Beim Abholen schießt ein Düsenjet mit Kondensstreifen quer über das ganze Fenster und nimmt die Linie mit. */
(function () {
  const box = document.getElementById('pk-takt'), linie = document.querySelector('#takt-linie span'), bahn = document.getElementById('jet-bahn');
  if (!box || !linie || !window.pkPost || !window.pkPost.takt) return;
  const zeit = box.querySelector('.tk-zeit');
  let naechstes = 0, takt = 300000, fliegt = false;
  const W = [255, 255, 255], L = [59, 7, 100];
  const misch = (p) => `rgb(${W.map((w, i) => Math.round(w + (L[i] - w) * p)).join(',')})`;
  function zeichnen() {
    if (!naechstes) { zeit.textContent = '–:––'; return; }
    const rest = Math.max(0, naechstes - Date.now()), p = Math.min(1, 1 - rest / takt);
    if (!fliegt) {
      linie.style.width = (p * 100).toFixed(3) + '%';
      linie.style.opacity = (0.55 + p * 0.45).toFixed(3);           // je näher das Abholen, desto heller
      linie.style.filter = `drop-shadow(0 0 ${2 + p * 6}px rgba(167,139,250,${(0.3 + p * 0.5).toFixed(2)}))`;
    }
    const s = Math.ceil(rest / 1000);
    zeit.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }
  function jet() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    fliegt = true;
    bahn.classList.remove('los'); void bahn.offsetWidth; bahn.classList.add('los');
    const banner = document.querySelector('.banner'); banner.classList.remove('jet-glanz'); void banner.offsetWidth; banner.classList.add('jet-glanz');
    linie.parentElement.classList.add('weg');
    setTimeout(() => { linie.parentElement.classList.remove('weg'); linie.style.width = '0%'; fliegt = false; }, 900);
    setTimeout(() => bahn.classList.remove('los'), 1500);
  }
  window.postkontorJet = jet;
  window.pkPost.takt().then((t) => { naechstes = t.naechstes; takt = t.takt; zeichnen(); }).catch(() => {});
  window.pkPost.beimTakt((t) => { naechstes = t.naechstes; takt = t.takt; });
  window.pkPost.beimStart(() => { jet(); lampe(true); });
  setInterval(zeichnen, 250);
})();

/* Online-Anzeige im Banner: lila = Postfächer erreichbar, rot = Internet weg oder Fehler beim letzten Abholen */
(function () {
  const box = document.getElementById('st-online'); if (!box || !window.pkPost) return;
  let fehler = '';
  function zeigen() {
    const online = navigator.onLine && !fehler;
    box.classList.toggle('stoerung', !online);
    box.querySelector('b').textContent = !navigator.onLine ? 'Offline' : fehler ? 'Störung' : 'Online';
    box.title = !navigator.onLine ? 'Keine Internetverbindung' : fehler ? 'Beim letzten Abholen: ' + fehler : 'Postfächer erreichbar';
  }
  window.pkPost.beimEnde((erg) => { lampe(false); const f = (erg || []).filter(e => e && e.fehler); fehler = f.map(e => `${e.konto}: ${e.fehler}`).join(' · '); zeigen(); });
  addEventListener('online', zeigen); addEventListener('offline', zeigen); zeigen();
})();
