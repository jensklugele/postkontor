/* Postkontor – Oberfläche der KI-Helfer (Mistral, läuft nur auf diesem Rechner).
   Inhalte werden nur als Text eingesetzt. Gesendet wird hier nichts: der Vorschlag ist zum Ändern und Kopieren. */
window.KiOberflaeche = function KiOberflaeche(api, el, $) {
  const REIHE = ['mistral'];
  const BILD = { mistral: 'assets/ki-mistral.svg', kontor: 'assets/ki-kontor.svg' };
  const zeichen = (k) => el('span', { class: 'ki-zeichen', 'data-k': k, 'aria-hidden': 'true' }, el('img', { src: BILD[k], alt: '' }));
  /* Matrix-Regen über den ganzen Knopf: er regnet nur, wenn der Helfer verbunden und bereit ist */
  const regen = (knopf) => { const c = el('canvas', { class: 'ki-regen', 'aria-hidden': 'true' }); knopf.prepend(c); if (window.KiMatrix) window.KiMatrix.anbringen(c, knopf); return knopf; };
  let hinweisUhr = null;
  function hinweis(inhalt, dauer = 14000) {
    const h = $('#ki-hinweis'); h.hidden = false; h.replaceChildren(...[].concat(inhalt));
    clearTimeout(hinweisUhr); if (dauer) hinweisUhr = setTimeout(() => { h.hidden = true; }, dauer);
  }
  let stand = null, laeuft = null, sortiert = null;
  /* Sortieren im Hintergrund sichtbar machen: „Mistral sortiert 12/40“ */
  if (api.beimSortierStand) api.beimSortierStand((s) => { sortiert = s && s.laeuft ? s : null; aktualisieren().catch(() => {}); });

  function info(k) { return stand.info[k]; }
  function bereit(k) { return !!(stand.laeuft && stand.modelle[k]); }

  /* Mistral aufräumen: nur von Hand. Der Knopf zeigt, wie viele Mails noch warten. */
  let aufr = { an: false, offen: 0 };
  if (api.beimAufraeumen) api.beimAufraeumen((s) => { aufr = s; aktualisieren().catch(() => {}); });
  if (api.mistralAufraeumen) setTimeout(async () => { try { aufr = await api.mistralAufraeumen(); aktualisieren(); } catch (_) {} }, 3000);
  if (api.beimHinweis) api.beimHinweis((h) => { if (h && h.text) hinweis(h.text, 12000); });
  let wecktGerade = false;
  async function schalten(an) {
    if (wecktGerade) return;
    if (an) { wecktGerade = true; aktualisieren(); hinweis('Mistral wird geweckt. Beim ersten Mal nach dem Einschalten dauert das einen Moment …', 0); }
    try { const r = await api.mistralAufraeumen(an); aufr = { ...aufr, ...r };
      hinweis(r.nichtsZuTun ? 'Mistral ist wach und passt auf. Alles ist schon gelesen, neue Post schaut sie von selbst durch.' : an ? 'Mistral ist wach und liest die neue Post. Danach passt sie weiter auf.' : 'Mistral schläft. Grafikkarte und Speicher sind frei.', 7000); }
    catch (e) { hinweis('Mistral ließ sich nicht wecken: ' + sauber(e), 20000); }
    finally { wecktGerade = false; }
    aktualisieren(); }
  async function aktualisieren() {
    const neu = await api.kiStatus();
    /* Ist die Grafikkarte gerade voll beschäftigt, antwortet Ollama manchmal zu spät: dann den letzten guten Stand behalten */
    stand = (!neu.laeuft && stand && stand.laeuft && (aufr.an || sortiert)) ? stand : neu;
    const box = $('#ki-chips'); box.replaceChildren();
    /* Ein einziger Mistral-Knopf oben rechts: wecken, Fortschritt, schlafen legen */
    const i = info('mistral') || { name: 'Mistral', herkunft: '' };
    let text, zust, titel, klick;
    if (wecktGerade) { text = 'Mistral wacht auf …'; zust = 'arbeitet'; titel = 'Das Modell wird in die Grafikkarte geladen.'; klick = () => {}; }
    else if (!stand.laeuft && stand.installiert) { text = 'Mistral wecken'; zust = 'schlaeft'; titel = 'Klicken: Postkontor startet Ollama und weckt Mistral.'; klick = () => schalten(true); }
    else if (!stand.laeuft || !bereit('mistral')) { text = stand.laeuft ? 'Mistral laden' : 'Mistral aus'; zust = 'aus'; titel = `${i.name} · ${i.herkunft}\nKlicken zum Einrichten.`; klick = () => chipKlick('mistral'); }
    else if (laeuft === 'mistral') { text = 'Mistral liest …'; zust = 'arbeitet'; titel = 'Mistral arbeitet gerade für dich.'; klick = () => {}; }
    else if (aufr.an) { text = sortiert ? `Mistral liest ${sortiert.fertig}/${sortiert.gesamt}` : 'Mistral liest'; zust = 'arbeitet'; titel = 'Klicken: Mistral schlafen legen. Grafikkarte und Speicher werden sofort frei.'; klick = () => schalten(false); }
    else if (stand.wach && !aufr.offen) { text = 'Mistral ist wach'; zust = 'wach'; titel = 'Bereit zum Lesen und Schreiben. Klicken: schlafen legen, dann sind Grafikkarte und Speicher sofort frei.'; klick = () => schalten(false); }
    else if (aufr.dienst) { text = 'Mistral passt auf'; zust = 'wach'; titel = 'Sie schläft, bis neue Post kommt, und liest sie dann durch. Klicken: Dienst beenden.'; klick = () => schalten(false); }
    else { text = 'Mistral wecken'; zust = 'schlaeft'; titel = 'Klicken: Mistral liest die neue Post, schreibt einen Satz dazu, ordnet sie ein und markiert, was wichtig ist. Alles bleibt auf diesem Rechner.'; klick = () => schalten(true); }
    box.append(el('button', { type: 'button', class: 'mistral-knopf ' + zust, title: titel, onclick: klick },
      el('img', { src: 'assets/ki-mistral.svg', alt: '' }), el('span', { text }),
      zust === 'schlaeft' && aufr.offen ? el('b', { class: 'mk-zahl', text: String(aufr.offen), title: `${aufr.offen} Mails hat Mistral noch nicht gelesen` }) : null,
      zust === 'arbeitet' && aufr.an ? el('em', { text: 'Stopp' }) : null));
    document.querySelectorAll('[data-ki]').forEach(b => b.classList.toggle('bereit', bereit(b.dataset.ki)));
    return stand;
  }

  async function chipKlick(k) {
    if (!stand.laeuft) {
      await aktualisieren();
      if (!stand.laeuft && !stand.installiert) return ollamaFehlt();
      if (!stand.laeuft) {
        hinweis('Mistral wird geweckt …', 0);
        try { await api.mistralWecken(); hinweis('Mistral ist wach.', 4000); } catch (e) { hinweis('Mistral ließ sich nicht wecken: ' + sauber(e), 20000); }
        await aktualisieren(); return;
      }
    }
    if (bereit(k)) return hinweis(`${info(k).name} ist bereit.`, 4000);
    hinweis(`${info(k).name} wird vorbereitet …`, 0);
    const ab = api.beimKiLadenStand((f) => { if (f.k === k) hinweis(`${info(k).name} wird geladen (einmalig, einige GB): ${f.prozent != null ? f.prozent + ' %' : f.text}`, 0); });
    try { await api.kiLaden(k); hinweis(`${info(k).name} ist bereit.`, 5000); }
    catch (e) { hinweis('Laden fehlgeschlagen: ' + sauber(e), 15000); }
    finally { ab && ab(); await aktualisieren(); }
  }


  function ollamaFehlt() {
    hinweis([document.createTextNode(stand.installiert ? 'Ollama ist installiert, startet aber noch. Bitte in einer halben Minute noch einmal klicken.'
      : 'Mistral braucht das kostenlose Programm Ollama. Einmal in PowerShell eingeben: '), stand.installiert ? null : el('code', { text: 'winget install Ollama.Ollama' })].filter(Boolean), 20000);
  }

  /* Laserkante in den Farben des arbeitenden Helfers: um seinen Knopf und um sein Antwortfeld */
  function aktivSetzen(ziel, feld, k) {
    ziel.querySelectorAll('[data-ki]').forEach(b => b.classList.toggle('aktiv', !!k && (b.dataset.k || b.dataset.ki) === k));
    if (feld) feld.classList.toggle('aktiv', !!k);
  }

  /* Ausweg aus jedem Feld: „Verwerfen“ oben rechts und Esc. Läuft Mistral noch, wird er angehalten. */
  function ausweg(feld) {
    const weg = () => { api.kiAbbrechen().catch(() => {}); feld.remove(); };
    const k = el('span', { class: 'ki-ausweg' },
      el('button', { type: 'button', class: 'ki-weg', title: 'Verwerfen (Esc)', 'aria-label': 'Verwerfen', onclick: weg }, el('span', { text: 'Verwerfen' })),
      el('button', { type: 'button', class: 'ki-haus', 'data-haus': '', title: 'Zur Startseite (Alt + Pos1)', 'aria-label': 'Zur Startseite', onclick: () => api.kiAbbrechen().catch(() => {}) }, hausBild()));
    feld.tabIndex = -1;
    feld.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); weg(); } });
    return k;
  }

  function hausBild() {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z'); s.append(p); return s;
  }

  function sauber(e) { return String(e && e.message || e).replace(/^Error invoking remote method '[^']+': (Error: )?/, ''); }

  /* Knöpfe unter einer geöffneten Mail */
  function leiste(mailId, ziel) {
    const box = el('div', { class: 'ki-leiste', role: 'group', 'aria-label': 'Antwort vorschlagen lassen' });
    for (const k of REIHE) {
      const i = info(k);
      box.append(regen(el('button', { type: 'button', class: 'ki-knopf' + (bereit(k) ? ' bereit' : ''), 'data-k': k, 'data-ki': k, title: i.herkunft,
        onclick: () => vorschlag(k, mailId, ziel) },
        zeichen(k), el('span', { class: 'ki-name', text: i.name }),
        el('small', { text: 'lokal' }))));
    }
    box.append(regen(el('button', { type: 'button', class: 'ki-knopf' + (bereit('mistral') ? ' bereit' : ''), 'data-k': 'kontor', 'data-ki': 'mistral', title: 'Auftrag und Kundendaten aus der Mail für Kontor herausziehen (lokal)',
      onclick: () => fuerKontor(mailId, ziel) }, zeichen('kontor'), el('span', { class: 'ki-name', text: 'Für Kontor' }), el('small', { text: 'Auftrag' }))));
    return box;
  }

  function personBild() {
    const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'person-bild');
    for (const d of ['M10 11.5a3.8 3.8 0 1 0 0-7.6 3.8 3.8 0 0 0 0 7.6z', 'M3 20c.4-3.9 3.2-6 7-6 1.7 0 3.2.4 4.4 1.2', 'M18.5 14v6M15.5 17h6']) { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); s.append(p); }
    return s;
  }
  /* Knopf unter jeder Mail */
  function kontaktKnopf(mailId, ziel) {
    return el('button', { type: 'button', class: 'sw-kontakt-knopf', title: 'Mistral liest Name, Firma und Telefon aus der Mail und legt den Absender im Adressbuch an. Läuft nur auf diesem Rechner.', onclick: () => inKontakte(mailId, ziel) },
      personBild(), el('span', { text: 'Zu Kontakten hinzufügen' }));
  }
  /* Ein Klick: Mistral liest die Signatur, der Kontakt ist sofort gespeichert und lässt sich hier noch ändern oder wieder entfernen */
  async function inKontakte(mailId, ziel) {
    if (laeuft) return;
    ziel.querySelectorAll('.ki-feld').forEach(x => x.remove());
    const denkt = el('span', { class: 'ki-denkt' }, el('i'), el('i'), el('i'));
    const wer = el('span', { class: 'wer', text: 'Mistral liest die Kontaktdaten …' });
    const feld = el('section', { class: 'ki-feld aktiv', 'data-k': 'kontakt', 'aria-live': 'polite' }, el('div', { class: 'ki-kopf' }, el('span', { class: 'ki-zeichen', 'aria-hidden': 'true' }, personBild()), wer, denkt));
    feld.querySelector('.ki-kopf').append(ausweg(feld));
    (ziel.querySelector('.ma-ki-platz') || ziel).append(feld); feld.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    laeuft = 'mistral'; aktualisieren(); aktivSetzen(ziel, feld, 'kontakt');
    try {
      const r = await api.kiKontakt(mailId); denkt.remove();
      wer.textContent = r.neu ? 'Gespeichert in deinen Kontakten' : 'Schon in deinen Kontakten, leere Felder sind ergänzt';
      const weg = feld.querySelector('.ki-weg'); weg.title = 'Schließen (Esc)'; weg.setAttribute('aria-label', 'Schließen'); weg.firstChild.textContent = 'Schließen';
      let adresse = r.kontakt.adresse;
      const raster = el('div', { class: 'kontor-raster' });
      for (const [f, name] of [['name', 'Name'], ['firma', 'Firma'], ['telefon', 'Telefon'], ['adresse', 'E-Mail'], ['notiz', 'Notiz']]) {
        const inp = el('input', { name: f, autocomplete: 'off' }); inp.value = r.kontakt[f] || ''; raster.append(el('label', { class: f === 'notiz' ? 'breit' : '' }, document.createTextNode(name), inp));
      }
      const meldung = el('span', { class: 'klein', role: 'status', text: r.hinweis || '' });
      const speichern = el('button', { type: 'button', class: 'knopf haupt', text: 'Änderungen speichern', onclick: async () => {
        const k = Object.fromEntries([...raster.querySelectorAll('input')].map(i => [i.name, i.value.trim()]));
        try { const neu = await api.kontakte({ art: 'speichern', kontakt: k }); if (typeof neu === 'string' && neu !== adresse) { await api.kontakte({ art: 'loeschen', adresse }); adresse = neu; } meldung.textContent = 'Gespeichert.'; }
        catch (x) { meldung.textContent = sauber(x); }
      } });
      feld.append(raster, el('div', { class: 'ki-aktionen' }, speichern,
        r.neu ? el('button', { type: 'button', class: 'knopf leise', text: 'Wieder entfernen', onclick: async () => { await api.kontakte({ art: 'loeschen', adresse }); feld.remove(); hinweis('Der Kontakt ist wieder entfernt.', 4000); } }) : null, meldung));
      feld.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } catch (e) { denkt.remove(); wer.textContent = 'In Kontakte'; feld.append(el('p', { class: 'ki-fehler', text: sauber(e) })); }
    finally { laeuft = null; aktualisieren(); aktivSetzen(ziel, feld, null); }
  }

  const BESCHRIFTUNG = { kunde: 'Kunde', ansprechpartner: 'Ansprechpartner', anschrift: 'Anschrift', telefon: 'Telefon', email: 'E-Mail', objekt: 'Objekt', auftrag: 'Auftrag', frist: 'Frist' };
  async function fuerKontor(mailId, ziel) {
    if (!bereit('mistral')) await chipKlick('mistral');
    const k = bereit('mistral') ? 'mistral' : null;
    if (!k) return;
    if (window.tresorOeffnen && !(await window.tresorOeffnen())) return;   // Tresor: nur mit Passwort
    ziel.querySelectorAll('.ki-feld').forEach(x => x.remove());
    const denkt = el('span', { class: 'ki-denkt' }, el('i'), el('i'), el('i'));
    const feld = el('section', { class: 'ki-feld aktiv', 'data-k': 'kontor', 'aria-live': 'polite' },
      el('div', { class: 'ki-kopf' }, zeichen('kontor'), el('span', { class: 'wer', text: `${info(k).name} sucht Auftrag und Kundendaten …` }), denkt));
    feld.querySelector('.ki-kopf').append(ausweg(feld));
    (ziel.querySelector('.ma-ki-platz') || ziel).append(feld); feld.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    laeuft = k; aktualisieren(); aktivSetzen(ziel, feld, 'kontor');
    try {
      const a = await api.kiAuftrag(k, mailId);
      denkt.remove(); feld.querySelector('.wer').textContent = 'Für Kontor: bitte prüfen und bei Bedarf ändern';
      const raster = el('div', { class: 'kontor-raster' });
      for (const [f, name] of Object.entries(BESCHRIFTUNG)) {
        const inp = f === 'auftrag' ? el('textarea', { rows: 3, name: f }) : el('input', { name: f, autocomplete: 'off' });
        inp.value = a[f] || '';
        raster.append(el('label', { class: f === 'auftrag' ? 'breit' : '' }, document.createTextNode(name), inp));
      }
      const meldung = el('span', { class: 'klein' });
      /* Kundenabgleich mit Kontor: passenden Kunden wählen oder „Neuer Kunde“ */
      const wahl = el('select', { name: 'kdnr', class: 'kd-wahl', 'aria-label': 'Kunde in Kontor' }, el('option', { value: '', text: 'Wird gesucht …' }));
      const abgleich = el('div', { class: 'kd-abgleich' }, el('span', { class: 'kd-titel', text: 'Kunde in Kontor' }), wahl);
      const werte = () => { const w = Object.fromEntries([...raster.querySelectorAll('input,textarea')].map(i => [i.name, i.value.trim()])); w.kdnr = wahl.value === 'neu' ? '' : wahl.value; w.neuerKunde = wahl.value === 'neu'; return w; };
      const suchen = async () => {
        const info = abgleich.querySelector('.kd-info');
        try {
          const r = await api.kontorKunden(werte());
          if (!r.verbunden) { wahl.replaceChildren(el('option', { value: '', text: 'Keine Verbindung zu Kontor' })); return; }
          const opt = r.kunden.map(k => el('option', { value: String(k.kdnr), text: `${k.kdnr} · ${k.name || ''}` + ((k.objekte && k.objekte.length) ? ' · ' + [].concat(k.objekte).slice(0, 2).join(', ') : '') }));
          wahl.replaceChildren(...opt, el('option', { value: 'neu', text: 'Neuer Kunde (noch nicht in Kontor)' }));
          const best = r.kunden[0];
          if (best && best.passt >= 60) { wahl.value = String(best.kdnr); info.textContent = '✓ In Kontor gefunden, bitte kurz prüfen.'; abgleich.classList.add('gefunden'); }
          else { wahl.value = 'neu'; info.textContent = r.kunden.length ? 'Kein sicherer Treffer. Bitte auswählen oder als neuen Kunden lassen.' : 'Nicht in Kontor. Geht als neuer Kunde mit allen Angaben rüber.'; abgleich.classList.add('neu'); }
        } catch (x) { wahl.replaceChildren(el('option', { value: '', text: 'Abgleich nicht möglich' })); info.textContent = sauber(x); }
      };
      const nochmal = el('button', { type: 'button', class: 'knopf leise klein', text: 'Neu suchen', onclick: () => { abgleich.classList.remove('gefunden', 'neu'); wahl.replaceChildren(el('option', { value: '', text: 'Wird gesucht …' })); suchen(); } });
      abgleich.append(nochmal, el('span', { class: 'kd-info klein' }));
      suchen();
      feld.append(raster, abgleich, el('div', { class: 'ki-aktionen' },
        el('button', { type: 'button', class: 'knopf haupt', text: 'Als Arbeitsnotiz an Kontor', onclick: async (e) => {
          e.target.disabled = true;
          try {
            const r = await api.anKontor(mailId, werte());
            meldung.textContent = r.weg === 'server' ? 'Liegt in Kontor unter Arbeitsnotizen.' + (r.nachgereicht ? ` (${r.nachgereicht} ältere nachgereicht)` : '')
              : 'Gespeichert zur Übergabe. Sobald die Verbindung zu Kontor eingerichtet ist, wird es automatisch nachgereicht.';
          } catch (x) { meldung.textContent = sauber(x); e.target.disabled = false; }
        } }),
        el('button', { type: 'button', class: 'knopf leise', text: 'Kopieren', onclick: () => navigator.clipboard.writeText(Object.entries(werte()).filter(([, v]) => v).map(([f, v]) => BESCHRIFTUNG[f] + ': ' + v).join('\n')) }),
        el('button', { type: 'button', class: 'knopf leise', text: 'Verwerfen', onclick: () => feld.remove() }),
        meldung));
    } catch (e) {
      denkt.remove(); feld.append(el('p', { class: 'ki-fehler', text: sauber(e) }));
    } finally { laeuft = null; aktualisieren(); aktivSetzen(ziel, feld, null); }
  }

  async function vorschlag(k, mailId, ziel) {
    const i = info(k);
    if (!bereit(k)) { await chipKlick(k); if (!bereit(k)) return; }
    ziel.querySelectorAll('.ki-feld').forEach(x => x.remove());
    const roh = el('div', { class: 'ki-roh' });
    const denkt = el('span', { class: 'ki-denkt', 'aria-label': 'denkt nach' }, el('i'), el('i'), el('i'));
    const feld = el('section', { class: 'ki-feld aktiv', 'data-k': k, 'aria-live': 'polite' },
      el('div', { class: 'ki-kopf' }, zeichen(k), el('span', { class: 'wer', text: `${i.name} liest die Mail …` }), denkt),
      roh);
    feld.querySelector('.ki-kopf').append(ausweg(feld));
    (ziel.querySelector('.ma-ki-platz') || ziel).append(feld); feld.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    laeuft = k; aktualisieren(); aktivSetzen(ziel, feld, k);
    const ab = api.beimKiTeil((d) => { if (d.k === k && d.id === mailId) roh.textContent += d.t; });
    try {
      const r = await api.kiVorschlag(k, mailId);
      feld.querySelector('.wer').textContent = `Vorschlag von ${i.name}`; denkt.remove(); roh.remove();
      const text = el('textarea', { class: 'ki-text', 'aria-label': 'Antwortvorschlag, frei änderbar' }); text.value = r.antwort;
      feld.append(
        r.kurz ? el('p', { class: 'ki-kurz', text: r.kurz }) : null,
        text,
        el('div', { class: 'ki-aktionen' },
          el('button', { type: 'button', class: 'knopf haupt', text: 'Als Antwort übernehmen', onclick: () => window.postkontorAntworten && window.postkontorAntworten(mailId, text.value) }),
          el('button', { type: 'button', class: 'knopf leise', text: 'Kopieren', onclick: async (e) => { await navigator.clipboard.writeText(text.value); e.target.textContent = 'Kopiert ✓'; setTimeout(() => e.target.textContent = 'Kopieren', 1800); } }),
          el('button', { type: 'button', class: 'knopf leise', text: 'Nochmal', onclick: () => vorschlag(k, mailId, ziel) }),
          el('button', { type: 'button', class: 'knopf leise', text: 'Verwerfen', onclick: () => feld.remove() }),
          el('span', { class: 'klein', text: 'Lief nur auf diesem Rechner.' })));
    } catch (e) {
      denkt.remove(); feld.querySelector('.wer').textContent = i.name;
      if (!/abort/i.test(String(e))) roh.replaceChildren(el('span', { class: 'ki-fehler', text: sauber(e) }));
    } finally { ab && ab(); laeuft = null; aktualisieren(); aktivSetzen(ziel, feld, null); }
  }

  return { aktualisieren, leiste, regen, bereit: (k) => !!stand && bereit(k), vorschlag, fuerKontor, kontaktKnopf, abbrechen: () => api.kiAbbrechen() };
};
