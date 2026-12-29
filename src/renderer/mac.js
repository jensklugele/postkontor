/* Postkontor – Feinheiten auf dem Mac: Cmd statt Strg in allen Hinweisen, Platz für die Ampelknöpfe, Befehle aus der Menüleiste */
(() => {
  const mac = /Mac/i.test(navigator.platform || '') || document.documentElement.dataset.system === 'mac';
  if (mac) {
    document.documentElement.classList.add('os-mac');
    const um = (t) => t.replace(/Strg(\s?\+\s?)/g, 'Cmd$1').replace(/Alt(\s?\+\s?)Pos1/g, 'Cmd$1Shift$1H');
    const einer = (e) => { for (const a of ['title', 'placeholder', 'aria-label']) { const w = e.getAttribute && e.getAttribute(a); if (w && /Strg|Pos1/.test(w)) e.setAttribute(a, um(w)); } };
    const alle = (w) => { einer(w); if (w.querySelectorAll) w.querySelectorAll('[title*="Strg"],[title*="Pos1"],[placeholder*="Strg"],[aria-label*="Strg"]').forEach(einer); };
    alle(document.documentElement);
    new MutationObserver((l) => l.forEach(m => m.type === 'attributes' ? einer(m.target) : m.addedNodes.forEach(k => k.nodeType === 1 && alle(k))))
      .observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['title', 'placeholder', 'aria-label'] });
  }
  const klick = (s) => { const k = document.querySelector(s); if (k) k.click(); };
  if (window.pkPost && window.pkPost.beimMenue) window.pkPost.beimMenue((was) => {
    if (was === 'sperren') return dispatchEvent(new KeyboardEvent('keydown', { key: 'l', metaKey: true }));   // die Sperre muss auch über einem offenen Dialog greifen
    if (document.querySelector('dialog[open]')) return;                                                      // keinen angefangenen Brief wegklicken
    if (was === 'einstellungen') klick('#hm-knopf'); else if (was === 'neu') klick('#neu'); else if (was === 'abholen') klick('#abholen'); else if (was === 'start') klick('[data-haus]');
  });
})();
