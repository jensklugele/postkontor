/* Postkontor – Sichtschutz wie in Kontor.
   1 Minute keine Eingabe: die Daten verschwimmen (jede Bewegung macht sie wieder scharf).
   5 Minuten keine Eingabe (oder Strg + L): Matrix-Bildschirm mit Uhr; zurück nur mit dem Tresor-Code. */
(function () {
  const SCHLEIER_MS = Number(localStorage.getItem('pk-schleier-ms')) || 60 * 1000;
  const SPERRE_MS = Number(localStorage.getItem('pk-sperre-ms')) || 5 * 60 * 1000;
  let letzte = Date.now(), bild = null, fragt = false;
  const EREIGNISSE = ['mousemove', 'mousedown', 'keydown', 'wheel', 'touchstart'];

  function regen(c) {
    const g = c.getContext('2d'), ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const A = 16; let b = 0, h = 0, spalten = [], zuletzt = 0, lauf = 0;
    const neu = () => ({ y: -Math.random() * h, v: 18 + Math.random() * 34, l: 6 + Math.floor(Math.random() * 10) });
    function messen() {
      const dpr = Math.min(2, devicePixelRatio || 1); b = innerWidth; h = innerHeight;
      c.width = b * dpr; c.height = h * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
      spalten = Array.from({ length: Math.ceil(b / A) }, (_, i) => spalten[i] || Object.assign(neu(), { y: Math.random() * h }));
      g.fillStyle = '#07050c'; g.fillRect(0, 0, b, h);
    }
    function schritt(t) {
      const dt = Math.min(.05, (t - zuletzt) / 1000 || .016); zuletzt = t;
      g.fillStyle = 'rgba(7,5,12,.22)'; g.fillRect(0, 0, b, h);
      spalten.forEach((s, i) => {
        s.y += s.v * (ruhig ? 0 : dt);
        if (s.y - s.l * A > h) Object.assign(s, neu());
        const x = i * A + A / 2;
        for (let k = 0; k < s.l; k++) {
          const y = s.y - k * A; if (y < -A || y > h + A) continue;
          const a = k === 0 ? .9 : .45 * (1 - k / s.l);
          g.fillStyle = k === 0 ? `rgba(237,233,254,${a})` : `rgba(139,92,246,${a})`;
          const q = k === 0 ? 3 : 2.2; g.fillRect(Math.round(x - q / 2), Math.round(y), q, q);
        }
      });
      lauf = requestAnimationFrame(schritt);
    }
    messen(); addEventListener('resize', messen); lauf = requestAnimationFrame(schritt);
    return () => { cancelAnimationFrame(lauf); removeEventListener('resize', messen); };
  }

  function sperren(gleich) {
    if (bild) return; if (window.schoner) window.schoner.enden();
    document.body.classList.remove('schleier');
    document.querySelectorAll('dialog[open]').forEach(d => { if (d.id !== 'schreiben') d.close(); });
    /* Ein offenes Schreibfenster läge über der Sperre: so lange zu, beim Aufsperren steht es unverändert wieder da */
    const schreiben = document.querySelector('#schreiben'), schrieb = !!(schreiben && schreiben.open); if (schrieb) { schreiben.dataset.gesperrt = '1'; schreiben.close(); }
    bild = document.createElement('div'); bild.className = 'sperrbild';
    bild.setAttribute('role', 'dialog'); bild.setAttribute('aria-modal', 'true'); bild.setAttribute('aria-label', 'Postkontor ist gesperrt');
    const c = document.createElement('canvas'); c.className = 'sb-regen'; c.setAttribute('aria-hidden', 'true');
    const mitte = document.createElement('div'); mitte.className = 'sb-mitte';
    const zeichen = document.createElement('img'); zeichen.src = 'assets/postkontor.svg'; zeichen.alt = ''; zeichen.width = 84; zeichen.height = 84;
    const uhr = document.createElement('div'); uhr.className = 'sb-uhr';
    const tag = document.createElement('div'); tag.className = 'sb-tag';
    const text = document.createElement('p'); text.className = 'sb-text'; text.textContent = 'Postkontor ist gesperrt';
    const wink = document.createElement('p'); wink.className = 'sb-wink'; wink.textContent = 'Maus bewegen oder Taste drücken';
    mitte.append(zeichen, uhr, tag, text, wink); bild.append(c, mitte);
    const zeit = () => { const d = new Date(); uhr.textContent = d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }); tag.textContent = d.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' }); };
    zeit(); const uhrLauf = setInterval(zeit, 10000);
    document.body.append(bild); document.body.classList.add('gesperrt');
    const stopp = regen(c);
    requestAnimationFrame(() => bild && bild.classList.add('da'));
    bild._ende = () => { clearInterval(uhrLauf); stopp(); if (schrieb) { delete schreiben.dataset.gesperrt; schreiben.showModal(); } };
    if (gleich === true) setTimeout(aufmachen, 60); else setTimeout(() => wecker(true), 1200);
  }

  async function aufmachen() {
    if (fragt || !bild) return; fragt = true; wecker(false);
    const ok = window.tresorOeffnen ? await window.tresorOeffnen({ sperre: true }) : true;
    fragt = false;
    if (!ok || !bild) { if (bild) setTimeout(() => wecker(true), 400); return; }
    try { sessionStorage.removeItem('pk-nach-hexe'); } catch { /* egal */ } const alt = bild; bild = null; alt._ende(); nachholen(); alt.classList.add('weg'); letzte = Date.now();
    setTimeout(() => { alt.remove(); document.body.classList.remove('gesperrt'); }, 420);
  }
  const geweckt = () => aufmachen();
  function wecker(an) { for (const e of EREIGNISSE) an ? addEventListener(e, geweckt, { passive: true }) : removeEventListener(e, geweckt); }

  for (const e of EREIGNISSE) addEventListener(e, () => { if (bild) return; letzte = Date.now(); document.body.classList.remove('schleier'); }, { passive: true, capture: true });
  addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && (e.key === 'l' || e.key === 'L')) { e.preventDefault(); sperren(); } });
  setInterval(() => {
    if (bild) return;
    const ruhe = Date.now() - letzte;
    if (ruhe >= SPERRE_MS) sperren();
    else if (ruhe >= SCHLEIER_MS && !document.body.classList.contains('schleier') && !(window.schoner && (window.schoner.laeuft() || window.schoner.beginnen()))) document.body.classList.add('schleier');
  }, 1000);
  /* Solange gesperrt ist, darf sich kein Fenster darüberlegen (etwa nach einem fehlgeschlagenen Versand). Es kommt, sobald aufgesperrt ist */
  const zeigeFenster = HTMLDialogElement.prototype.showModal, wartet = new Set();
  HTMLDialogElement.prototype.showModal = function () { if (bild) { wartet.add(this); return; } if (!this.open) zeigeFenster.call(this); };
  const nachholen = () => { for (const d of wartet) if (!d.open) zeigeFenster.call(d); wartet.clear(); };
  window.postkontorSperren = sperren;
})();
