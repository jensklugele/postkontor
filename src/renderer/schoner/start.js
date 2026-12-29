/* Postkontor – Bildschirmschoner: Beginn und Ende. Beginnt kurz nach dem Verschwimmen (sperre.js), endet bei der ersten Bewegung oder Taste, spätestens mit der Sperre. */
(() => {
  let w = null, lauf = 0, seit = 0, maus = null; const KEY = 'pk-schoner', an = () => { try { return localStorage.getItem(KEY) !== 'aus'; } catch { return true; } };
  function beginnen(vonHand) {
    if (w || document.hidden || document.body.classList.contains('gesperrt') || document.querySelector('dialog[open]') || document.querySelector('.postflug') || (!vonHand && (!an() || matchMedia('(prefers-reduced-motion: reduce)').matches))) return false;
    try { w = window.schonerBuehne.neu(); } catch (e) { console.warn('Bildschirmschoner:', e.message); w = null; return false; }
    w.laeufer.push(window.schonerStueck(w)); document.body.append(w.c); document.body.classList.add('schoner'); requestAnimationFrame(() => w && w.c.classList.add('da')); seit = performance.now(); maus = null; let zuletzt = seit, rest = 0, lahm = 0;
    const bild = (jetzt) => { if (!w) return; const dt = Math.min(.1, (jetzt - zuletzt) / 1000); zuletzt = jetzt; rest += dt; if (dt > .034) { if (++lahm > 40) w.leuchten = false; } else lahm = Math.max(0, lahm - 1);
      try { let n = 0; while (rest >= window.schonerBuehne.DT && n++ < 6) { w.schritt(); rest -= window.schonerBuehne.DT; } if (n > 6) rest = 0; w.malen(); } catch (e) { console.warn('Bildschirmschoner:', e.message); return enden(); } lauf = requestAnimationFrame(bild); }; lauf = requestAnimationFrame(bild); return true;
  }
  function enden() { if (!w) return; cancelAnimationFrame(lauf); w.c.remove(); w = null; document.body.classList.remove('schoner'); }
  const wecken = (e) => { if (!w) return; if (e.type === 'mousemove') { if (!maus) { maus = [e.screenX, e.screenY]; return; } if (Math.hypot(e.screenX - maus[0], e.screenY - maus[1]) < 4 || performance.now() - seit < 500) return; } else { if (performance.now() - seit < 500 && e.type !== 'keydown') return; e.preventDefault(); e.stopImmediatePropagation(); } enden(); };
  /* Der Klick, der weckt, löst sonst nichts aus: Die Leinwand liegt darüber und bleibt bis nach dem Klick stehen */
  for (const e of ['mousemove', 'keydown', 'wheel', 'touchstart']) addEventListener(e, wecken, { capture: true, passive: false }); addEventListener('mousedown', (e) => { if (!w) return; e.preventDefault(); const c = w.c.cloneNode(); c.style.opacity = 0; document.body.append(c); setTimeout(() => c.remove(), 350); wecken(e); }, true);
  addEventListener('resize', enden); document.addEventListener('visibilitychange', () => { if (document.hidden) enden(); });
  window.schoner = { beginnen, enden, laeuft: () => !!w, an, setzen: (x) => { try { localStorage.setItem(KEY, x ? 'an' : 'aus'); } catch { /* ohne Speicher */ } } };
})();
