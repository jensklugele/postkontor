/* Kontowächter in der Mail: warnt, wenn die Kontonummer nicht zu der passt, die von diesem Absender bekannt ist.
   Rot und groß nur, wenn wirklich etwas nicht stimmt. Sonst bleibt es ruhig. */
(() => {
  const api = () => window.pkPost || (window.pk && window.pk.api);
  const el = (tag, klasse, text) => { const e = document.createElement(tag); if (klasse) e.className = klasse; if (text != null) e.textContent = text; return e; };
  const gruppen = (i) => i.replace(/(.{4})(?=.)/g, '$1 ');
  const tag = (d) => d ? new Date(d).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  const SCHILD = 'M12 3l8 3v6c0 4.6-3.2 7.8-8 9-4.8-1.2-8-4.4-8-9V6z';
  function schild(art) {
    const ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
    for (const d of [SCHILD, art === 'gut' ? 'm8.7 12 2.3 2.3 4.3-4.6' : 'M12 8v5M12 16.2v.1']) { const p = document.createElementNS(ns, 'path'); p.setAttribute('d', d); s.append(p); }
    return s;
  }
  const TITEL = { anders: 'Achtung, andere Kontonummer', 'fremde-adresse': 'Achtung, bekannter Name, fremde Adresse', aehnlich: 'Achtung, die Adresse sieht nur so ähnlich aus', wechsel: 'Hier wird eine neue Bankverbindung gemeldet' };
  function satz(b) {
    if (b.art === 'anders') return `Von diesem Absender kennt Postkontor eine andere Kontonummer${b.seit ? ', zum ersten Mal am ' + tag(b.seit) : ''}.`;
    if (b.art === 'fremde-adresse') return 'Unter diesem Namen kam früher Post von einer anderen Adresse und mit einer anderen Kontonummer.';
    if (b.art === 'aehnlich') return `Die Adresse ähnelt „${b.aehnlich}“, ist aber eine andere. Betrüger nutzen solche Tippfehler gern.`;
    return 'Ob das stimmt, kann Postkontor nicht wissen. Genau so fangen gefälschte Rechnungen oft an.';
  }
  function zeichnen(b, n, platz) {
    platz.querySelector('.kontowaechter')?.remove();
    if (!b) return;
    if (b.stufe === 'ruhig') {
      const k = el('div', 'kontowaechter ruhig'); k.append(schild('gut'), el('span', null, b.art === 'bekannt'
        ? (b.bestaetigt ? 'Kontonummer von dir bestätigt.' : `Kontonummer wie bisher${b.seit ? ', bekannt seit ' + tag(b.seit) : ''}.`)
        : 'Erste Kontonummer von diesem Absender. Bei größeren Beträgen lieber kurz anrufen.'));
      platz.append(k); return;
    }
    const k = el('section', 'kontowaechter ' + b.stufe); k.setAttribute('role', 'alert');
    const kopf = el('div', 'kw-kopf'); kopf.append(schild(), el('h2', null, TITEL[b.art])); k.append(kopf, el('p', null, satz(b)));
    if (b.neu.length) {
      const t = el('dl', 'kw-nummern'); const zeile = (name, liste, art) => { t.append(el('dt', null, name)); for (const i of liste) t.append(el('dd', art, gruppen(i))); };
      if (b.bisher && b.bisher.length) zeile('Bisher', b.bisher.slice(0, 3)); zeile('In dieser Mail', b.neu.slice(0, 3), 'kw-neu'); k.append(t);
    }
    k.append(el('p', 'kw-rat', 'Nicht überweisen, erst anrufen. Und zwar unter der Nummer, die du schon kennst, nicht unter der aus dieser Mail.'));
    if (b.neu.length) {
      const reihe = el('div', 'kw-knoepfe'), ok = el('button', 'knopf', 'Ich habe angerufen, die Nummer stimmt'); ok.type = 'button';
      const ja = el('button', 'knopf', 'Ja, ab jetzt vertrauen'), nein = el('button', 'knopf leise', 'Abbrechen'); ja.type = nein.type = 'button'; ja.hidden = nein.hidden = true;
      const frage = (an) => { ok.hidden = an; ja.hidden = nein.hidden = !an; (an ? nein : ok).focus(); };
      ok.addEventListener('click', () => frage(true)); nein.addEventListener('click', () => frage(false));
      ja.addEventListener('click', async () => {
        ja.disabled = true;
        try { if (!await api().kontowaechter({ art: 'bestaetigen', id: n.id })) throw new Error('Nicht gespeichert.'); zeichnen({ stufe: 'ruhig', art: 'bekannt', bestaetigt: true }, n, platz); }
        catch { ja.disabled = false; frage(false); k.querySelector('.kw-rat').textContent = 'Das hat nicht geklappt. Bitte noch einmal versuchen.'; }
      });
      reihe.append(ok, ja, nein); k.append(reihe);
    }
    platz.prepend(k);
  }
  window.kontowaechter = { async zeigen(n, platz) {
    if (!platz || !api() || !api().kontowaechter) return;
    try { const b = await api().kontowaechter({ id: n.id }); if (platz.isConnected) zeichnen(b, n, platz); } catch { /* lieber keine Anzeige als eine falsche */ }
  } };
})();
