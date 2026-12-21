/* Postkontor – Oberfläche der KI-Helfer (Mistral, Qwen lokal; Claude nur geschwärzt auf Klick).
   Inhalte werden nur als Text eingesetzt. Gesendet wird hier nichts: der Vorschlag ist zum Ändern und Kopieren. */
window.KiOberflaeche = function KiOberflaeche(api, el, $) {
  const REIHE = ['mistral', 'qwen', 'claude'];
  const BILD = { mistral: 'assets/ki-mistral.svg', qwen: 'assets/ki-qwen.svg', claude: 'assets/ki-claude.svg', kontor: 'assets/ki-kontor.svg' };
  const zeichen = (k) => {
    const c = el('canvas', { class: 'ki-matrix' });
    const s = el('span', { class: 'ki-zeichen', 'data-k': k, 'aria-hidden': 'true' }, c, el('img', { src: BILD[k], alt: '' }));
    if (window.KiMatrix) window.KiMatrix.anbringen(c, k);
    return s;
  };
  let hinweisUhr = null;
  function hinweis(inhalt, dauer = 14000) {
    const h = $('#ki-hinweis'); h.hidden = false; h.replaceChildren(...[].concat(inhalt));
    clearTimeout(hinweisUhr); if (dauer) hinweisUhr = setTimeout(() => { h.hidden = true; }, dauer);
  }
  let stand = null, laeuft = null;

  function info(k) { return k === 'claude' ? stand.claude : stand.info[k]; }
  function bereit(k) { return k === 'claude' ? stand.claude.eingerichtet : !!(stand.laeuft && stand.modelle[k]); }

  async function aktualisieren() {
    stand = await api.kiStatus();
    const box = $('#ki-chips'); box.replaceChildren();
    for (const k of REIHE) {
      const i = info(k);
      const c = el('button', { type: 'button', 'data-k': k, class: 'ki-chip' + (bereit(k) ? ' bereit' : '') + (laeuft === k ? ' denkt' : ''), style: `--kf:${i.farbe}`,
        title: `${i.name} · ${i.herkunft}\n` + (bereit(k) ? 'Bereit.' : k === 'claude' ? 'Klicken, um einen Zugangsschlüssel einzutragen.' : 'Noch nicht geladen. Klicken zum Laden.'),
        onclick: () => chipKlick(k) }, el('span', { class: 'p', 'aria-hidden': 'true' }), zeichen(k), document.createTextNode(i.name));
      box.append(c);
    }
    return stand;
  }

  async function chipKlick(k) {
    if (k === 'claude') return claudeEinrichten();
    if (!stand.laeuft) { await aktualisieren(); if (!stand.laeuft) return ollamaFehlt(); }
    if (bereit(k)) return hinweis(`${info(k).name} ist bereit.`, 4000);
    hinweis(`${info(k).name} wird vorbereitet …`, 0);
    const ab = api.beimKiLadenStand((f) => { if (f.k === k) hinweis(`${info(k).name} wird geladen (einmalig, einige GB): ${f.prozent != null ? f.prozent + ' %' : f.text}`, 0); });
    try { await api.kiLaden(k); hinweis(`${info(k).name} ist bereit.`, 5000); }
    catch (e) { hinweis('Laden fehlgeschlagen: ' + sauber(e), 15000); }
    finally { ab && ab(); await aktualisieren(); }
  }

  async function claudeEinrichten() {
    const s = prompt('Claude-Zugangsschlüssel (beginnt mit sk-ant-). Er wird verschlüsselt auf diesem Rechner gespeichert.\nLeer lassen und OK = Claude wieder entfernen.', '');
    if (s === null) return;
    try { await api.kiClaudeSchluessel(s); } catch (e) { alert(sauber(e)); }
    await aktualisieren();
  }

  function ollamaFehlt() {
    hinweis([document.createTextNode(stand.installiert ? 'Ollama ist installiert, startet aber noch. Bitte in einer halben Minute noch einmal klicken.'
      : 'Mistral und Qwen brauchen das kostenlose Programm Ollama. Einmal in PowerShell eingeben: '), stand.installiert ? null : el('code', { text: 'winget install Ollama.Ollama' })].filter(Boolean), 20000);
  }

  /* Laserkante in den Farben des arbeitenden Helfers: um seinen Knopf und um sein Antwortfeld */
  function aktivSetzen(ziel, feld, k) {
    ziel.querySelectorAll('.ki-knopf').forEach(b => b.classList.toggle('aktiv', !!k && b.dataset.k === k));
    if (feld) feld.classList.toggle('aktiv', !!k);
  }

  function sauber(e) { return String(e && e.message || e).replace(/^Error invoking remote method '[^']+': (Error: )?/, ''); }

  /* Knöpfe unter einer geöffneten Mail */
  function leiste(mailId, ziel) {
    const box = el('div', { class: 'ki-leiste', role: 'group', 'aria-label': 'Antwort vorschlagen lassen' });
    for (const k of REIHE) {
      const i = info(k);
      box.append(el('button', { type: 'button', class: 'ki-knopf', 'data-k': k, title: i.herkunft,
        onclick: () => vorschlag(k, mailId, ziel) },
        zeichen(k), document.createTextNode(i.name + ' '),
        el('small', { text: k === 'claude' ? 'geschwärzt' : 'lokal' })));
    }
    box.append(el('button', { type: 'button', class: 'ki-knopf', 'data-k': 'kontor', title: 'Auftrag und Kundendaten aus der Mail für Kontor herausziehen (lokal)',
      onclick: () => fuerKontor(mailId, ziel) }, zeichen('kontor'), document.createTextNode('Für Kontor '), el('small', { text: 'Auftrag' })));
    return box;
  }

  const BESCHRIFTUNG = { kunde: 'Kunde', ansprechpartner: 'Ansprechpartner', anschrift: 'Anschrift', telefon: 'Telefon', email: 'E-Mail', objekt: 'Objekt', auftrag: 'Auftrag', frist: 'Frist' };
  async function fuerKontor(mailId, ziel) {
    const k = bereit('mistral') ? 'mistral' : bereit('qwen') ? 'qwen' : null;
    if (!k) { const h = $('#ki-hinweis'); h.hidden = false; h.textContent = 'Für Kontor wird Mistral oder Qwen gebraucht. Bitte erst einen der beiden laden.'; return; }
    ziel.querySelectorAll('.ki-feld').forEach(x => x.remove());
    const denkt = el('span', { class: 'ki-denkt' }, el('i'), el('i'), el('i'));
    const feld = el('section', { class: 'ki-feld aktiv', 'data-k': 'kontor', 'aria-live': 'polite' },
      el('div', { class: 'ki-kopf' }, zeichen('kontor'), el('span', { class: 'wer', text: `${info(k).name} sucht Auftrag und Kundendaten …` }), denkt));
    ziel.append(feld); feld.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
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
      const werte = () => Object.fromEntries([...raster.querySelectorAll('input,textarea')].map(i => [i.name, i.value.trim()]));
      feld.append(raster, el('div', { class: 'ki-aktionen' },
        el('button', { type: 'button', class: 'knopf haupt', text: 'Als Arbeitsnotiz an Kontor', onclick: async (e) => {
          e.target.disabled = true;
          try {
            const r = await api.anKontor(mailId, werte());
            meldung.textContent = r.weg === 'server' ? 'Liegt in Kontor unter Arbeitsnotizen.' + (r.nachgereicht ? ` (${r.nachgereicht} ältere nachgereicht)` : '')
              : 'Gespeichert zur Übergabe. Sobald die Verbindung zu Kontor eingerichtet ist, wird es automatisch nachgereicht.';
          } catch (x) { meldung.textContent = sauber(x); e.target.disabled = false; }
        } }),
        el('button', { type: 'button', class: 'knopf leise', text: 'Kopieren', onclick: () => navigator.clipboard.writeText(Object.entries(werte()).filter(([, v]) => v).map(([f, v]) => BESCHRIFTUNG[f] + ': ' + v).join('\n')) }),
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
    ziel.append(feld); feld.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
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
          el('span', { class: 'klein', text: k === 'claude' ? `Geschwärzt an Claude (${r.geschwaerzt || 0} Angaben ersetzt).` : 'Lief nur auf diesem Rechner.' })));
    } catch (e) {
      denkt.remove(); feld.querySelector('.wer').textContent = i.name;
      if (!/abort/i.test(String(e))) roh.replaceChildren(el('span', { class: 'ki-fehler', text: sauber(e) }));
    } finally { ab && ab(); laeuft = null; aktualisieren(); aktivSetzen(ziel, feld, null); }
  }

  return { aktualisieren, leiste, abbrechen: () => api.kiAbbrechen() };
};
