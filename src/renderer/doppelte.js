/* Knopf oben neben der Googol-Maschine: zeigt wirklich doppelte Mails und löscht die Kopien auf Klick. */
(function () {
  'use strict';
  const api = window.pkPost || window.pk && window.pk.api; if (!api || !api.doppelte) return;
  const k = document.getElementById('doppelt-knopf'), z = document.getElementById('doppelt-zahl');
  let laeuft = false;
  async function zaehlen() {
    if (laeuft) return;
    try { const r = await api.doppelte('zaehlen'); z.textContent = r.anzahl; k.hidden = !r.anzahl; } catch (_) { k.hidden = true; }
  }
  k.addEventListener('click', async () => {
    if (laeuft) return; laeuft = true; k.classList.add('arbeitet'); k.querySelector('em').textContent = 'wird gelöscht …';
    try {
      const r = await api.doppelte('loeschen');
      if (window.pk) window.pk.meldung(`${r.weg} doppelte Mails liegen jetzt im Papierkorb. Von jeder ist eine stehen geblieben.` + (r.fehler && r.fehler.length ? ` Nicht geklappt: ${r.fehler.join(', ')}` : ''));
      if (window.pk) { window.pk.listeLaden(); window.pk.kontenLaden(); }
    } catch (e) { if (window.pk) window.pk.meldung('Löschen ging nicht: ' + e.message); }
    finally { laeuft = false; k.classList.remove('arbeitet'); k.querySelector('em').textContent = 'Jetzt löschen'; zaehlen(); }
  });
  if (api.beimDoppelteStand) api.beimDoppelteStand((s) => { k.querySelector('em').textContent = `${s.weg} von ${s.gesamt} gelöscht …`; });
  api.beimEnde(() => zaehlen()); if (api.beimSortieren) api.beimSortieren(() => zaehlen());
  setTimeout(zaehlen, 4000);
})();
