/* Postkontor – Fenster „Sicherung außer Haus“: Stand, Notfallblatt, sichern, zurückholen */
(async () => {
  if (!window.pk) await new Promise(r => { const u = setInterval(() => { if (window.pk) { clearInterval(u); r(); } }, 30); });
  const $ = (s) => document.querySelector(s), { api, el, meldung, kontenLaden, listeLaden } = window.pk, d = $('#sicherung-dialog'), f = $('#si-form');
  if (!api.sicherung) return;
  const fehler = (e) => String((e && e.message) || e).replace(/^Error invoking remote method '[^']+': (Error: )?/, '');
  const sagen = (t, art = '') => { $('#si-meldung').textContent = t; $('#si-meldung').className = 'meldung ' + art; };
  const mb = (b) => b >= 1e9 ? (b / 1e9).toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' GB' : Math.max(1, Math.round(b / 1e6)) + ' MB';
  function stand(s) {
    $('#si-jetzt').disabled = s.laeuft || !s.verbunden; $('#si-blatt').disabled = !s.verbunden;
    $('#si-stand').textContent = !s.verbunden ? 'Noch nicht eingerichtet. Dafür braucht Postkontor die Verbindung zum eigenen Server („Verbindung zu Kontor …“).'
      : s.laeuft ? 'Die Sicherung läuft gerade …' : s.fehler ? 'Die letzte Sicherung hat nicht geklappt: ' + s.fehler
      : s.zuletzt ? `Zuletzt gesichert am ${new Date(s.zuletzt).toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' })} Uhr, ${mb(s.bytes)}. ${s.anzahl} ${s.anzahl === 1 ? 'Stand liegt' : 'Stände liegen'} auf dem Server.` : 'Eingerichtet. Die erste Sicherung läuft nach dem nächsten Abholen.';
    $('#si-stand').classList.toggle('schlecht', !!s.fehler && !s.laeuft);
    if (s.verbunden && !s.blatt) sagen('Wichtig: Bitte einmal das Notfallblatt speichern und ausdrucken. Ohne den Code darauf ist die Sicherung nicht zu öffnen.', 'schlecht'); 
    $('#lk-sicherung').classList.toggle('mahnt', s.verbunden && !s.blatt);
  }
  api.beimSicherung(stand); api.sicherung({ art: 'stand' }).then(stand).catch(() => {});
  $('#lk-sicherung').addEventListener('click', async () => { $('#lk-menue').hidden = true; sagen(''); $('#si-liste').replaceChildren(); $('#si-zurueck').open = false; f.adresse.value = await api.sicherung({ art: 'adresse' }).catch(() => ''); stand(await api.sicherung({ art: 'stand' })); d.showModal(); });
  $('#si-jetzt').addEventListener('click', async () => { sagen(''); try { stand(await api.sicherung({ art: 'jetzt' })); } catch (e) { sagen(fehler(e), 'schlecht'); } });
  $('#si-blatt').addEventListener('click', async () => { try { const r = await api.sicherung({ art: 'blatt' }); if (r) sagen('Gespeichert und geöffnet. Bitte ausdrucken, sicher weglegen und die Datei danach löschen.', 'gut'); } catch (e) { sagen(fehler(e), 'schlecht'); } });
  $('#si-suchen').addEventListener('click', async () => {
    sagen('Suche …'); const zugang = { adresse: f.adresse.value, code: f.code.value };
    try {
      const L = await api.sicherung({ art: 'liste', ...zugang }); sagen(L.length ? '' : 'Zu diesem Code liegt auf dem Server nichts. Bitte Server und Code prüfen.', L.length ? '' : 'schlecht');
      $('#si-liste').replaceChildren(...L.map(x => { const t = new Date(x.name.slice(0, 10) + 'T' + x.name.slice(11, 17).replace(/(..)(..)(..)/, '$1:$2:$3') + 'Z');
        return el('button', { type: 'button', class: 'ordner-zeile zr', onclick: async () => {
          if (!confirm('Diese Sicherung zurückholen? Der jetzige Stand bleibt daneben liegen.')) return;
          sagen('Hole und prüfe die Sicherung …');
          try { const r = await api.sicherung({ art: 'zurueck', name: x.name, ...zugang }); d.close(); f.code.value = ''; await kontenLaden(); await listeLaden(); meldung(`${r.mails} Mails sind wieder da. Bitte die Passwörter der Postfächer neu eingeben.`); }
          catch (e) { sagen(fehler(e), 'schlecht'); }
        } }, el('span', {}), el('span', { text: t.toLocaleString('de-DE', { dateStyle: 'full', timeStyle: 'short' }) + ' Uhr' }), el('small', { text: mb(x.bytes) })); }));
    } catch (e) { sagen(fehler(e), 'schlecht'); }
  });
})();
