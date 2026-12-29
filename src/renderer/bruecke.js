/* Verbindung zum Hauptprogramm. Ist Postkontor verhext (Vorführung), bekommt die Oberfläche sie gar nicht erst zu sehen:
   Dann läuft alles mit erfundenen Mails aus vorfuehrung.js, wie im Browser. Gelesen, gelöscht oder verschickt wird dann nichts. Nur der Tresor bleibt echt. */
(() => {
  const lies = (k) => { try { return sessionStorage.getItem(k) === '1'; } catch { return false; } }, KEY = 'pk-verhext', NACH = 'pk-nach-hexe';
  window.pkVerhext = lies(KEY); window.pkPost = window.pkVerhext ? undefined : window.post;
  window.pkFensterbild = async () => (window.post && window.post.fensterbild ? window.post.fensterbild() : null);
  if (window.pkVerhext) document.documentElement.classList.add('verhext');
  window.pkUmschalten = (an) => { if (an) sessionStorage.setItem(KEY, '1'); else { sessionStorage.removeItem(KEY); sessionStorage.setItem(NACH, '1'); } location.reload(); };
  /* Zurück zu echt: erst die PIN, dann die Post. Bis dahin ist nichts zu sehen */
  if (!window.pkVerhext && lies(NACH) && window.post) { document.documentElement.classList.add('nach-hexe'); addEventListener('DOMContentLoaded', async () => { const st = await window.post.tresor({ art: 'stand' }).catch(() => ({})); if (st.gesetzt === false || !window.postkontorSperren) sessionStorage.removeItem(NACH); else window.postkontorSperren(true); document.documentElement.classList.remove('nach-hexe'); }); }
})();
