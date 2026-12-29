/* Postkontor – Hamburger-Menü (oben und an jedem Konto) und die Sammelstelle „Nicht angekommen“ */
(async () => {
  /* app.js holt beim Start erst Daten; bis window.pk da ist, wird gewartet (im Programm später als in der Vorführung) */
  if (!window.pk) await new Promise(r => { const u = setInterval(() => { if (window.pk) { clearInterval(u); r(); } }, 30); });
  const $ = (s) => document.querySelector(s);
  const pk = window.pk;
  const { api, el, S, zustand, meldung } = pk;
  const BILD = {
    mond: 'M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z',
    haus: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z', stift: 'M4 20l1-4L16 5l3 3L8 19z', holen: 'M12 4v11M7 11l5 5 5-5M5 20h14', weg: 'M4 6h16v12H4zM4 7l8 6 8-6M9 21l6-6', labels: 'M3 12V4h8l10 10-8 8z',
    buch: 'M6 3h13v18H6zM6 3v18M10 8h5', plus: 'M12 5v14M5 12h14', ordner: 'M3 6h6l2 2h10v11H3z', platte: 'M4 5h16v14H4zM8 15h.01M12 15h6', kette: 'M9 15l6-6M8 12l-2 2a4 4 0 0 0 6 6l2-2M16 12l2-2a4 4 0 0 0-6-6l-2 2', schloss: 'M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3', stopp: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM6 6l12 12', auge: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z', zahnrad: 'M4 7h10M18 7h2M4 17h2M10 17h10M14 4v6M6 14v6'
  };

  /* ---------- Menü ---------- */
  let offen = null;
  function zu(fokus = true) { if (!offen) return; const { box, anker } = offen; offen = null; box.remove(); anker.setAttribute('aria-expanded', 'false'); if (fokus && anker.isConnected) anker.focus(); }
  /* punkte: { text, bild, tun, zahl } | { titel } | { knoten } | null (Trennlinie) */
  function menue(anker, punkte, name) {
    if (offen && offen.anker === anker) return zu();
    zu(false);
    const box = el('div', { class: 'hm-menue', role: 'menu', 'aria-label': name });
    for (const p of punkte.filter(x => x !== undefined)) {
      if (!p) { box.append(el('hr', {})); continue; }
      if (p.titel) { box.append(el('div', { class: 'hm-titel', text: p.titel })); continue; }
      if (p.knoten) { box.append(p.knoten); continue; }
      box.append(el('button', { type: 'button', role: 'menuitem', class: p.art || '', onclick: () => { zu(false); p.tun(); } }, S(BILD[p.bild]), el('span', { text: p.text }), p.zahl ? el('b', { text: String(p.zahl) }) : null));
    }
    document.body.append(box); offen = { box, anker }; anker.setAttribute('aria-expanded', 'true');
    const r = anker.getBoundingClientRect(), b = box.getBoundingClientRect();
    box.style.left = Math.max(8, Math.min(r.left, innerWidth - b.width - 8)) + 'px';
    box.style.top = Math.max(8, Math.min(r.bottom + 6, innerHeight - b.height - 8)) + 'px';
    box.querySelector('button')?.focus();
  }
  document.addEventListener('pointerdown', (e) => { if (offen && !offen.box.contains(e.target) && !offen.anker.contains(e.target)) zu(false); }, true);
  addEventListener('resize', () => zu(false));
  document.addEventListener('keydown', (e) => {
    if (!offen) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); return zu(); }
    const k = [...offen.box.querySelectorAll('button')], i = k.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); k[(i + 1) % k.length].focus(); } else if (e.key === 'ArrowUp') { e.preventDefault(); k[(i - 1 + k.length) % k.length].focus(); }
    else if (e.key === 'Tab') zu(false);
  }, true);

  /* Schriftgröße gilt fürs ganze Fenster und wird gemerkt */
  let groesse = 1; try { groesse = Number(localStorage.getItem('pk-groesse')) || 1; } catch {}
  const setzen = (g) => { groesse = Math.min(1.4, Math.max(0.8, Math.round(g * 10) / 10)); try { localStorage.setItem('pk-groesse', groesse); } catch {} if (api.schriftgroesse) api.schriftgroesse(groesse); };
  if (groesse !== 1) setzen(groesse);
  function groessenZeile() {
    const wert = el('output', { text: Math.round(groesse * 100) + ' %' });
    const k = (t, n, d) => el('button', { type: 'button', 'aria-label': n, title: n, text: t, onclick: () => { setzen(d ? groesse + d : 1); wert.textContent = Math.round(groesse * 100) + ' %'; } });
    return el('div', { class: 'hm-groesse', role: 'group', 'aria-label': 'Schriftgröße' }, el('span', { text: 'Schriftgröße' }), k('A−', 'Kleiner', -0.1), wert, k('A+', 'Größer', 0.1), k('↺', 'Normale Größe', 0));
  }
  const klick = (id) => () => $(id).click();
  $('#hm-knopf').addEventListener('click', (e) => menue(e.currentTarget, [
    { text: 'Startseite', bild: 'haus', tun: () => pk.nachHause() },
    { text: 'E-Mail schreiben', bild: 'stift', tun: klick('#neu') },
    { text: 'Jetzt abholen', bild: 'holen', tun: klick('#abholen') },
    { text: 'Nicht angekommen', bild: 'weg', art: 'rot', zahl: anzahl, tun: () => zeigen() },
    null,
    { text: 'Labels und Ordner', bild: 'labels', tun: klick('#labels-knopf') },
    { text: 'Adressbuch', bild: 'buch', tun: klick('#adressbuch-knopf') },
    { text: 'Gemerkte Spam-Absender', bild: 'stopp', tun: klick('#lk-absender') },
    null, { titel: 'Einstellungen' },
    { text: 'Aussehen …', bild: 'mond', tun: () => window.aussehenOeffnen() },
    { text: window.pkVerhext ? 'Zauber aufheben …' : 'Verhexen (Vorführung) …', bild: 'mond', tun: () => setTimeout(() => window.hexeRufen(), 50) },
    { text: 'Bildschirmschoner ansehen', bild: 'mond', tun: () => setTimeout(() => window.schoner.beginnen(true), 350) },
    { knoten: groessenZeile() },
    { text: 'Konto hinzufügen', bild: 'plus', tun: klick('#konto-neu') },
    { text: 'Datenordner öffnen', bild: 'ordner', tun: klick('#lk-oeffnen') },
    { text: 'Speicherort ändern …', bild: 'platte', tun: klick('#lk-aendern') },
    { text: 'Verbindung zu Kontor …', bild: 'kette', tun: klick('#lk-kontor') },
    { text: 'Sicherung außer Haus …', bild: 'platte', tun: klick('#lk-sicherung') },
    { text: 'Tresor-Passwort ändern …', bild: 'schloss', tun: klick('#lk-tresor') }
  ], 'Hauptmenü'));
  window.kontoMenue = (k, anker, { auf, ordner }) => menue(anker, [
    { titel: k.name },
    { text: 'Nur dieses Konto zeigen', bild: 'auge', tun: async () => { zustand.kontoId = k.id; zustand.sicht = 'eingang'; zustand.ordner = null; zustand.gewaehlt = null; await pk.kontenLaden(); await pk.listeLaden(); } },
    ordner ? { text: auf ? 'Ordner einklappen' : 'Ordner und Labels zeigen', bild: 'ordner', tun: () => { auf ? zustand.offen.delete(k.id) : zustand.offen.add(k.id); pk.kontenLaden(); } } : undefined,
    { text: 'Von hier eine Mail schreiben', bild: 'stift', tun: () => pk.schreibenOeffnen({ kontoId: k.id }) },
    null,
    { text: 'Konto bearbeiten …', bild: 'zahnrad', tun: () => pk.kontoDialog(k) }
  ], 'Menü für ' + k.name);

  /* ---------- Nicht angekommen ---------- */
  const d = $('#unz-dialog'), knopf = $('#unz-knopf'); let anzahl = 0, alte = false;
  const fehler = (x) => String((x && x.message) || x).replace(/^Error invoking remote method '[^']+': (Error: )?/, '');
  function zahlZeigen(n) { anzahl = n; knopf.classList.toggle('hat', n > 0); const z = $('#unz-zahl'); z.hidden = !n; z.textContent = String(n); knopf.setAttribute('aria-label', n ? `Nicht angekommen: ${n} offen` : 'Nicht angekommen: nichts offen'); }
  async function aktualisieren() { if (!api.unzustellbar) return; try { zahlZeigen((await api.unzustellbar({ art: 'liste' })).length); if (d.open) await liste(); } catch {} }
  window.unzAktualisieren = aktualisieren;

  async function neuSenden(x) {
    const o = await api.nachricht(x.original); if (!o) return meldung('Die ursprüngliche Mail ist nicht mehr da.', 'schlecht');
    d.close();
    const text = (o.text || pk.textAusHtml(o.html) || '').replace(/\r/g, '').split(/\n-- \n/)[0].trimEnd();   // die Signatur kommt beim Senden wieder dazu
    pk.schreibenOeffnen({ kontoId: x.konto_id, an: x.empfaenger, betreff: o.betreff || '', text, anhaengeVon: o.anhaenge && o.anhaenge.length ? o.id : null });
    $('#sw-titel').textContent = 'Noch einmal senden: Adresse prüfen';
    const an = $('#sw-form').an; an.focus(); an.select();
  }
  async function liste() {
    const L = await api.unzustellbar({ art: 'liste', erledigt: alte });
    if (!alte) zahlZeigen(L.length);
    $('#unz-alt').textContent = alte ? 'Offene zeigen' : 'Erledigte zeigen'; $('#unz-alt').setAttribute('aria-pressed', String(alte));
    $('#unz-liste').replaceChildren(...(L.length ? L.map(x => el('li', { class: 'unz' + (alte ? ' erledigt' : '') },
      el('div', { class: 'unz-kopf' }, el('b', { text: x.empfaenger || 'Empfänger nicht erkannt' }), x.anzahl > 1 ? el('i', { text: `${x.anzahl}-mal`, title: `${x.anzahl} Mails an diese Adresse kamen nicht an` }) : null,
        el('time', { datetime: new Date(x.zeit).toISOString(), text: new Date(x.zeit).toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' }) })),
      el('div', { class: 'unz-grund', text: x.grund }),
      x.betreff ? el('div', { class: 'unz-betreff' }, el('span', { class: 'punkt', style: `background:${x.farbe}` }), document.createTextNode(`${x.konto}: ${x.betreff}`)) : null,
      el('div', { class: 'unz-knoepfe' },
        x.original ? el('button', { type: 'button', class: 'knopf leise klein', text: 'Meine Mail ansehen', onclick: () => { d.close(); pk.oeffnen(x.original); } }) : null,
        x.meldung && x.meldung !== x.original ? el('button', { type: 'button', class: 'knopf leise klein', text: 'Meldung ansehen', onclick: () => { d.close(); pk.oeffnen(x.meldung); } }) : null,
        x.original && !alte ? el('button', { type: 'button', class: 'knopf klein', text: 'Noch einmal senden', onclick: () => neuSenden(x).catch(e => meldung(fehler(e), 'schlecht')) }) : null,
        el('button', { type: 'button', class: 'knopf leise klein', text: alte ? 'Wieder offen' : 'Erledigt', onclick: async () => { await api.unzustellbar({ art: 'erledigt', empfaenger: x.empfaenger, schluessel: x.schluessel, wert: !alte }); await liste(); if (alte) aktualisieren0(); } }))))
      : [el('li', { class: 'leer', text: alte ? 'Noch nichts erledigt.' : 'Alles angekommen. Keine offenen Meldungen.' })]));
    $('#unz-stand').textContent = L.length ? `${L.length} ${L.length === 1 ? 'Empfänger' : 'Empfänger'}` : '';
  }
  async function aktualisieren0() { zahlZeigen((await api.unzustellbar({ art: 'liste' })).length); }
  async function zeigen() { alte = false; $('#unz-liste').replaceChildren(); d.showModal(); try { await liste(); } catch (e) { $('#unz-stand').textContent = fehler(e); } }
  knopf.addEventListener('click', zeigen);
  $('#unz-alt').addEventListener('click', () => { alte = !alte; liste(); });
  if (api.beimNeuenMails) api.beimNeuenMails((x) => { if (x && x.fertig) aktualisieren(); });
  api.beimEnde(() => aktualisieren());
  aktualisieren();
})();
