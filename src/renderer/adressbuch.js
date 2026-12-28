/* Adressbuch: Kontakte ansehen, anlegen, ändern, löschen, aus Thunderbird übernehmen (bleibt auf dem Rechner)
   und Vorschläge beim Tippen in „An“ und „Kopie“. */
(() => {
  const $ = (s) => document.querySelector(s);
  const d = $('#adressbuch'); if (!d) return;
  const pk = () => window.pk;
  const f = $('#adb-form');
  const karte = $('#adb-karte');
  let bearbeitet = null;     // Adresse des Kontakts in der Karte (null = neu)
  let zeitgeber = null;

  const fehlerText = (x) => String((x && x.message) || x).replace(/^Error invoking remote method '[^']+': (Error: )?/, '');
  const initialen = (k) => ((k.name || k.adresse).replace(/[^\p{L}\s]/gu, ' ').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('') || '@').toUpperCase();

  async function liste() {
    const { api, el } = pk();
    const kontakte = await api.kontakte({ art: 'liste', suche: $('#adb-suche').value });
    const ul = $('#adb-liste');
    ul.replaceChildren(...(kontakte.length ? kontakte.map(k => el('li', {},
      el('button', { type: 'button', class: 'adb-eintrag' + (bearbeitet === k.adresse ? ' aktiv' : ''), onclick: () => karteZeigen(k) },
        el('span', { class: 'adb-kreis', 'aria-hidden': 'true', text: initialen(k) }),
        el('span', { class: 'adb-text' }, el('b', { text: k.name || k.adresse }), el('small', { text: [k.name ? k.adresse : '', k.firma].filter(Boolean).join(' · ') })),
        k.quelle === 'thunderbird' ? el('span', { class: 'adb-quelle', title: 'Aus Thunderbird übernommen', text: 'TB' }) : k.quelle === 'kontor' ? el('span', { class: 'adb-quelle kontor', title: 'Kommt aus Kontor und wird dort gepflegt', text: 'Kontor' }) : null)))
      : [el('li', { class: 'leer', text: $('#adb-suche').value ? 'Niemand passt zur Suche.' : 'Noch keine Kontakte. Übernimm sie aus Thunderbird oder lege einen neuen an.' })]));
    $('#adb-stand').textContent = kontakte.length ? `${kontakte.length} Kontakt${kontakte.length === 1 ? '' : 'e'}` : '';
  }

  function karteZeigen(k) {
    bearbeitet = k ? k.adresse : null;
    const ausKontor = !!k && k.quelle === 'kontor';
    $('#adb-karte-titel').textContent = ausKontor ? 'Kontakt aus Kontor' : k ? 'Kontakt bearbeiten' : 'Neuer Kontakt';
    for (const n of ['name', 'adresse', 'firma', 'telefon', 'notiz']) { f[n].value = (k && k[n]) || ''; f[n].readOnly = ausKontor; }
    $('#adb-kontor-hinweis').hidden = !ausKontor; $('#adb-speichern').hidden = ausKontor;
    $('#adb-weg').hidden = !k || ausKontor; $('#adb-schreiben').hidden = !k;
    karte.hidden = false; liste(); (ausKontor ? $('#adb-schreiben') : f.name).focus();
  }
  function karteZu() { karte.hidden = true; bearbeitet = null; liste(); }

  async function oeffnen() {
    $('#adb-suche').value = ''; karte.hidden = true; bearbeitet = null;
    await liste(); d.showModal(); $('#adb-suche').focus();
  }
  window.adressbuchOeffnen = oeffnen;

  $('#adressbuch-knopf').addEventListener('click', oeffnen);
  $('#adb-suche').addEventListener('input', () => { clearTimeout(zeitgeber); zeitgeber = setTimeout(liste, 150); });
  $('#adb-neu').addEventListener('click', () => karteZeigen(null));
  $('#adb-verwerfen').addEventListener('click', karteZu);
  $('#adb-speichern').addEventListener('click', async () => {
    const { api, meldung } = pk();
    const k = { name: f.name.value, adresse: f.adresse.value, firma: f.firma.value, telefon: f.telefon.value, notiz: f.notiz.value };
    try {
      if (bearbeitet && bearbeitet !== k.adresse.trim().toLowerCase()) await api.kontakte({ art: 'loeschen', adresse: bearbeitet });
      await api.kontakte({ art: 'speichern', kontakt: k }); meldung('Kontakt gespeichert.'); karteZu();
    } catch (x) { meldung(fehlerText(x), 'schlecht'); f.adresse.focus(); }
  });
  $('#adb-weg').addEventListener('click', async () => {
    if (!bearbeitet || !confirm(`Kontakt „${f.name.value || bearbeitet}“ aus dem Adressbuch löschen?`)) return;
    await pk().api.kontakte({ art: 'loeschen', adresse: bearbeitet }); pk().meldung('Kontakt gelöscht.'); karteZu();
  });
  $('#adb-schreiben').addEventListener('click', () => {
    const an = f.name.value.trim() ? `${f.name.value.trim().replace(/[",<>]/g, '')} <${f.adresse.value.trim()}>` : f.adresse.value.trim();
    d.close(); pk().schreibenOeffnen({ an });
  });
  $('#adb-tb').addEventListener('click', async (e) => {
    const knopf = e.currentTarget; knopf.disabled = true; $('#adb-stand').textContent = 'Lese das Adressbuch von Thunderbird …'; if (window.zahnradLader) $('#adb-stand').prepend(window.zahnradLader());
    try {
      const r = await pk().api.kontakte({ art: 'thunderbird' });
      await liste();
      $('#adb-stand').textContent = !r.gefunden ? 'Auf diesem Rechner wurde kein Thunderbird-Adressbuch gefunden.'
        : `${r.gelesen} Adressen gelesen, ${r.neu} neu übernommen. Vorhandene Kontakte bleiben, wie sie sind.`;
    } catch (x) { $('#adb-stand').textContent = 'Übernahme nicht möglich: ' + fehlerText(x); }
    finally { knopf.disabled = false; }
  });

  $('#adb-kontor').addEventListener('click', async (e) => {
    const knopf = e.currentTarget; knopf.disabled = true; $('#adb-stand').textContent = 'Hole die Kunden aus Kontor …';
    try {
      const r = await pk().api.kontakte({ art: 'kontor' }); await liste();
      $('#adb-stand').textContent = !r || !r.verbunden ? 'Kontor ist noch nicht verbunden. Unten links unter „Lokal gespeichert“ einrichten.'
        : `Auf dem Stand von Kontor: ${r.gesamt} Adressen, ${r.neu} neu, ${r.geaendert} geändert, ${r.weg} entfernt.`;
    } catch (x) { $('#adb-stand').textContent = 'Abgleich nicht möglich: ' + fehlerText(x); }
    finally { knopf.disabled = false; }
  });

  /* ---------- Vorschläge beim Tippen (An, Kopie) ---------- */
  function vorschlagFeld(input) {
    const box = document.createElement('ul'); box.className = 'vorschlaege'; box.setAttribute('role', 'listbox'); box.hidden = true;
    box.id = 'vs-' + input.name; input.setAttribute('aria-autocomplete', 'list'); input.setAttribute('aria-controls', box.id);
    input.parentElement.style.position = 'relative'; input.after(box);
    let treffer = [], aktiv = -1, t = null;
    const teil = () => { const v = input.value; const i = v.lastIndexOf(','); return { vorne: i < 0 ? '' : v.slice(0, i + 1) + ' ', wort: (i < 0 ? v : v.slice(i + 1)).trim() }; };
    const zu = () => { box.hidden = true; aktiv = -1; input.setAttribute('aria-expanded', 'false'); };
    const zeichnen = () => {
      box.replaceChildren(...treffer.map((k, i) => {
        const li = document.createElement('li'); li.setAttribute('role', 'option'); li.setAttribute('aria-selected', String(i === aktiv));
        const b = document.createElement('b'); b.textContent = k.name || k.adresse; const s = document.createElement('small'); s.textContent = k.name ? k.adresse : '';
        const art = document.createElement('i'); art.textContent = k.art === 'adressbuch' ? 'Adressbuch' : 'aus deiner Post';
        li.append(b, s, art); li.addEventListener('mousedown', (e) => { e.preventDefault(); nehmen(i); }); return li;
      }));
      box.hidden = !treffer.length; input.setAttribute('aria-expanded', String(!!treffer.length));
    };
    const nehmen = (i) => {
      const k = treffer[i]; if (!k) return; const { vorne } = teil();
      const eintrag = k.name ? `${k.name.replace(/[",<>]/g, '')} <${k.adresse}>` : k.adresse;
      input.value = vorne + eintrag + ', '; zu(); input.focus();
      input.dispatchEvent(new Event('input', { bubbles: true, cancelable: true }));
      setTimeout(zu, 0);
    };
    input.addEventListener('input', (e) => {
      if (!e.isTrusted) return;
      clearTimeout(t); const { wort } = teil();
      if (wort.length < 2 || wort.includes('<')) { treffer = []; zu(); return; }
      t = setTimeout(async () => { try { treffer = await pk().api.kontakte({ art: 'vorschlaege', text: wort }); } catch { treffer = []; } aktiv = treffer.length ? 0 : -1; zeichnen(); }, 120);
    });
    input.addEventListener('keydown', (e) => {
      if (box.hidden) return;
      if (e.key === 'ArrowDown') { e.preventDefault(); aktiv = (aktiv + 1) % treffer.length; zeichnen(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); aktiv = (aktiv - 1 + treffer.length) % treffer.length; zeichnen(); }
      else if ((e.key === 'Enter' || e.key === 'Tab') && aktiv >= 0) { e.preventDefault(); nehmen(aktiv); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); zu(); }
    });
    input.addEventListener('blur', () => setTimeout(zu, 120));
  }
  const sw = $('#sw-form'); if (sw) { vorschlagFeld(sw.an); vorschlagFeld(sw.cc); }

  /* ---------- Schreibfenster: Empfänger gleich als neuen Kontakt aufnehmen ---------- */
  const kKnopf = $('#sw-kontakt'), kFeld = $('#sw-kontakt-feld');
  if (sw && kKnopf) {
    const feld = (n) => $('#swk-' + n), stand = (t) => { feld('stand').textContent = t || ''; };
    /* „Frau Berger <b@hv.de>“, „b@hv.de“ oder nur ein Name */
    const lesen = (t) => { const m = /^"?([^"<]*?)"?\s*<([^>]+)>$/.exec(t); return m ? { name: m[1].trim(), adresse: m[2].trim() } : t.includes('@') ? { name: '', adresse: t } : { name: t, adresse: '' }; };
    const teile = (v) => v.split(/[,;]/).map(s => s.trim()).filter(Boolean);
    let quelle = '';
    const zuklappen = () => { kFeld.hidden = true; kKnopf.setAttribute('aria-expanded', 'false'); };
    kKnopf.addEventListener('click', async () => {
      if (!kFeld.hidden) return zuklappen();
      stand('');
      /* Der erste Empfänger, der noch nicht im Adressbuch steht */
      const alle = [...teile(sw.an.value), ...teile(sw.cc.value)]; let k = { name: '', adresse: '' }; quelle = '';
      const buch = new Set((await pk().api.kontakte({ art: 'liste', suche: '' })).map(x => x.adresse));
      const neu = alle.find(t => !buch.has(lesen(t).adresse.toLowerCase()));
      if (neu) { quelle = neu; k = lesen(neu); } else if (alle.length) stand('Alle Empfänger stehen schon im Adressbuch.');
      feld('name').value = k.name; feld('adresse').value = k.adresse; feld('firma').value = ''; feld('telefon').value = '';
      kFeld.hidden = false; kKnopf.setAttribute('aria-expanded', 'true'); (k.name ? (k.adresse ? feld('firma') : feld('adresse')) : feld('name')).focus();
    });
    feld('weg').addEventListener('click', () => { zuklappen(); kKnopf.focus(); });
    const speichern = async () => {
      const k = { name: feld('name').value.trim(), adresse: feld('adresse').value.trim(), firma: feld('firma').value.trim(), telefon: feld('telefon').value.trim() };
      try {
        const buch = await pk().api.kontakte({ art: 'liste', suche: k.adresse });
        const alt = buch.find(x => x.adresse === k.adresse.toLowerCase());
        await pk().api.kontakte({ art: 'speichern', kontakt: alt ? { ...alt, name: k.name || alt.name, firma: k.firma || alt.firma, telefon: k.telefon || alt.telefon } : k });
        const eintrag = k.name ? `${k.name.replace(/[",<>;]/g, '')} <${k.adresse}>` : k.adresse;
        const inFeld = quelle && teile(sw.an.value).includes(quelle) ? sw.an : quelle && teile(sw.cc.value).includes(quelle) ? sw.cc : null;
        if (inFeld) inFeld.value = teile(inFeld.value).map(t => t === quelle ? eintrag : t).join(', ');
        else if (!(sw.an.value + sw.cc.value).toLowerCase().includes(k.adresse.toLowerCase())) sw.an.value = [...teile(sw.an.value), eintrag].join(', ');
        zuklappen(); pk().meldung(`${k.name || k.adresse} ist jetzt in deinen Kontakten.`); sw.betreff.focus();
      } catch (x) { stand(fehlerText(x)); feld('adresse').focus(); }
    };
    feld('speichern').addEventListener('click', speichern);
    kFeld.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); speichern(); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); zuklappen(); kKnopf.focus(); } });
    $('#schreiben').addEventListener('close', zuklappen);
  }
})();
