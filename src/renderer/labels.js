/* Labels-Raum: alle Labels und Ordner auf einen Blick. Geht über die ganze Fläche auf,
   der Rest tritt zurück. Häuschen, „Schließen“ und Esc führen jederzeit zurück. */
(() => {
  const $ = (s) => document.querySelector(s);
  const raum = $('#labels-raum'); if (!raum) return;
  const FARBEN = ['#a78bfa', '#f2c94c', '#34d399', '#60a5fa', '#f472b6', '#fb923c', '#f87171', '#a3e635', '#22d3ee', '#e879f9', '#fbbf24', '#4ade80'];
  const farbe = (name) => { let h = 0; for (const c of String(name)) h = (h * 31 + c.codePointAt(0)) >>> 0; return FARBEN[h % FARBEN.length]; };
  const STANDARD = new Set(['eingang', 'entwuerfe', 'gesendet', 'archiv', 'spam', 'papierkorb']);
  let zurueck = null;

  async function zeigen() {
    const pk = window.pk; if (!pk) return;
    const { el, S, zustand, api } = pk;
    const liste = await api.ordnerliste().catch(() => []);
    const such = $('#lr-suche').value.trim().toLowerCase();
    const inhalt = $('#lr-inhalt'); inhalt.replaceChildren();
    let treffer = 0;
    for (const k of zustand.konten) {
      const alle = liste.filter(o => o.konto_id === k.id && (!such || o.name.toLowerCase().includes(such) || o.pfad.toLowerCase().includes(such)));
      const eigene = alle.filter(o => !STANDARD.has(o.art)), standard = alle.filter(o => STANDARD.has(o.art));
      if (!alle.length) continue;
      treffer += alle.length;
      const kachel = (o, klein) => {
        const f = klein ? k.farbe : farbe(o.pfad);
        const eltern = o.eltern ? o.eltern.split(/[/.]/).filter(Boolean).pop() : '';
        return el('button', { type: 'button', class: 'lr-kachel' + (klein ? ' klein' : ''), style: `--lf:${f}`, title: o.pfad,
          onclick: async () => { schliessen(false); await pk.ordnerOeffnen(k.id, o.pfad, o.name); } },
          el('span', { class: 'lr-band', 'aria-hidden': 'true' }),
          S(pk.ORDNER_BILD[o.art] || 'M3 12V4h8l10 10-8 8z'),
          el('span', { class: 'lr-name' }, eltern ? el('small', { text: eltern + ' ›' }) : null, document.createTextNode(o.name)),
          el('span', { class: 'lr-zahl' }, o.ungelesen ? el('b', { text: String(o.ungelesen) }) : null, document.createTextNode((o.anzahl ?? '') === '' ? '' : String(o.anzahl))));
      };
      inhalt.append(el('section', { class: 'lr-konto', style: `--kf:${k.farbe}` },
        el('h3', {}, el('span', { class: 'lr-punkt', 'aria-hidden': 'true' }), document.createTextNode(k.name), el('small', { text: k.adresse })),
        eigene.length ? el('div', { class: 'lr-gitter' }, ...eigene.map(o => kachel(o, false))) : el('p', { class: 'klein lr-leer', text: such ? 'Keine eigenen Labels zu dieser Suche.' : 'Hier gibt es keine eigenen Labels.' }),
        standard.length ? el('div', { class: 'lr-gitter lr-standard' }, ...standard.map(o => kachel(o, true))) : null));
    }
    if (!treffer) inhalt.append(el('p', { class: 'lr-leer gross', text: such ? 'Kein Label passt zu „' + such + '“.' : 'Noch keine Ordner. Einmal „Abholen“, dann erscheinen hier alle Labels.' }));
  }

  function oeffnen() {
    zurueck = document.activeElement;
    document.body.classList.add('labels-auf'); raum.hidden = false;
    $('#lr-suche').value = ''; zeigen(); setTimeout(() => $('#lr-suche').focus(), 30);
  }
  function schliessen(fokusZurueck = true) {
    raum.hidden = true; document.body.classList.remove('labels-auf');
    if (fokusZurueck && zurueck && zurueck.focus) zurueck.focus();
  }
  window.labelsSchliessen = () => schliessen(false);
  $('#labels-knopf').addEventListener('click', oeffnen);
  $('#lr-zu').addEventListener('click', () => schliessen());
  raum.querySelector('[data-haus]').addEventListener('click', () => schliessen(false));
  $('#lr-suche').addEventListener('input', zeigen);
  document.addEventListener('keydown', (e) => {
    if (!raum.hidden && e.key === 'Escape') { e.preventDefault(); schliessen(); }
    else if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'L' || e.key === 'l')) { e.preventDefault(); raum.hidden ? oeffnen() : schliessen(); }
  });
})();
