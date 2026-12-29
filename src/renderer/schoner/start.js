/* Postkontor – Bildschirmschoner: Beginn und Ende. Beginnt nach einer Minute Ruhe (sperre.js), endet bei der ersten Bewegung oder Taste, spätestens mit der Sperre. */
(() => {
  let w = null, startet = 0, kaputt = false, lauf = 0, seit = 0, maus = null; const KEY = 'pk-schoner', an = () => { try { return localStorage.getItem(KEY) !== 'aus'; } catch { return true; } };
  const BILD = 'pk-schoner-bild', bildArt = () => { try { return localStorage.getItem(BILD) === 'verdeckt' ? 'verdeckt' : 'echt'; } catch { return 'echt'; } };
  async function fotografieren() { if (bildArt() !== 'echt' || document.body.classList.contains('schleier')) return null; try { const u = await Promise.race([window.pkFensterbild(), new Promise(r => setTimeout(r, 1500, null))]); if (!u) return null; const b = new Image(); b.src = u; await b.decode(); return Math.abs(b.width / b.height - innerWidth / innerHeight) < .03 ? b : null; } catch { return null; } }
  function beginnen(vonHand) {
    if (w || startet || kaputt || document.hidden || document.body.classList.contains('gesperrt') || document.querySelector('dialog[open]') || document.querySelector('.postflug') || (!vonHand && (!an() || matchMedia('(prefers-reduced-motion: reduce)').matches))) return false;
    const nr = startet = vonHand ? 2 : 1; fotografieren().then((foto) => { if (startet !== nr) return; startet = 0; if (document.body.classList.contains('gesperrt') || document.querySelector('dialog[open]')) return; auftritt(foto); }); return true;
  }
  function auftritt(foto) {
    try { w = window.schonerBuehne.neu(foto); } catch (e) { console.warn('Bildschirmschoner:', e.message); w = null; kaputt = true; return; }
    if (foto) { w.c.style.transition = 'none'; w.c.style.opacity = 1; }
    w.laeufer.push(window.schonerStueck(w)); document.body.append(w.c); document.body.classList.add('schoner'); requestAnimationFrame(() => w && w.c.classList.add('da')); seit = performance.now(); maus = null; let zuletzt = seit, rest = 0, lahm = 0;
    const bild = (jetzt) => { if (!w) return; const dt = Math.min(.1, (jetzt - zuletzt) / 1000); zuletzt = jetzt; rest += dt; if (dt > .034) { if (++lahm > 40) w.leuchten = false; } else lahm = Math.max(0, lahm - 1);
      try { let n = 0; while (rest >= window.schonerBuehne.DT && n++ < 6) { w.schritt(); rest -= window.schonerBuehne.DT; } if (n > 6) rest = 0; w.malen(); } catch (e) { console.warn('Bildschirmschoner:', e.message); return enden(); } lauf = requestAnimationFrame(bild); }; lauf = requestAnimationFrame(bild);
  }
  function enden() { if (startet === 1) startet = 0; if (!w) return; cancelAnimationFrame(lauf); w.c.remove(); w = null; document.body.classList.remove('schoner'); }
  const wecken = (e) => { if (startet === 1) startet = 0; if (!w) return; if (e.type === 'mousemove') { if (!maus) { maus = [e.screenX, e.screenY]; return; } if (Math.hypot(e.screenX - maus[0], e.screenY - maus[1]) < 4 || performance.now() - seit < 500) return; } else { if (performance.now() - seit < 500 && e.type !== 'keydown') return; e.preventDefault(); e.stopImmediatePropagation(); } enden(); };
  /* Der Klick, der weckt, löst sonst nichts aus: Die Leinwand liegt darüber und bleibt bis nach dem Klick stehen */
  for (const e of ['mousemove', 'keydown', 'wheel', 'touchstart']) addEventListener(e, wecken, { capture: true, passive: false }); addEventListener('mousedown', (e) => { if (!w) return; e.preventDefault(); const c = w.c.cloneNode(); c.style.opacity = 0; document.body.append(c); setTimeout(() => c.remove(), 350); wecken(e); }, true);
  addEventListener('resize', enden); document.addEventListener('visibilitychange', () => { if (document.hidden) enden(); });
  window.schoner = { beginnen, enden, laeuft: () => !!w || !!startet, an, bildArt, bildSetzen: (x) => { try { localStorage.setItem(BILD, x); } catch { /* ohne Speicher */ } }, setzen: (x) => { try { localStorage.setItem(KEY, x ? 'an' : 'aus'); } catch { /* ohne Speicher */ } } };
})();
