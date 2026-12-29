/* Schreibfenster: Schrift, Farben, Bilder, Anhänge und Mistral als Schreibhilfe.
   Der Text liegt in einem bearbeitbaren Feld; das versteckte Textfeld „text“ wird mitgeführt (für Nur-Text und Prüfungen). */
(() => {
  const $ = (s) => document.querySelector(s);
  const ed = $('#sw-editor'); if (!ed) return;
  const form = $('#sw-form');
  const api = () => window.pkPost || (window.pk && window.pk.api);
  const FARBEN = ['#111111', '#6d28d9', '#8b5cf6', '#1d4ed8', '#0f766e', '#15803d', '#b45309', '#c2410c', '#b91c1c', '#be185d', '#6b7280'];
  let anhaenge = [];            // { id, name, groesse }
  let vorKi = null;             // Stand vor der letzten Mistral-Änderung
  const ZITAT = /\n\n(Am [^\n]{0,160} schrieb [^\n]{0,200}:\n[\s\S]*)$/;

  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const zuHtml = (t) => esc(t).replace(/\n/g, '<br>');
  const groesse = (b) => b > 1048576 ? (b / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
  const fehler = (x) => String((x && x.message) || x).replace(/^Error invoking remote method '[^']+': (Error: )?/, '');
  const melden = (t, art) => { const m = $('#sw-meldung'); m.textContent = t; m.className = 'meldung' + (art ? ' ' + art : ''); };

  /* Nur erlaubte Formatierungen behalten (auch beim Einfügen aus Word oder dem Browser) */
  const ERLAUBT = new Set(['B', 'STRONG', 'I', 'EM', 'U', 'S', 'STRIKE', 'SPAN', 'FONT', 'DIV', 'P', 'BR', 'UL', 'OL', 'LI', 'BLOCKQUOTE', 'IMG', 'A', 'H1', 'H2', 'H3']);
  function saeubern(wurzel) {
    for (const k of [...wurzel.querySelectorAll('*')]) {
      if (!ERLAUBT.has(k.tagName)) { if (/^(SCRIPT|STYLE|IFRAME|OBJECT|EMBED|META|LINK|TITLE|svg)$/i.test(k.tagName)) k.remove(); else k.replaceWith(...k.childNodes); continue; }
      for (const at of [...k.attributes]) {
        const n = at.name.toLowerCase(), v = at.value;
        const ok = (n === 'style' && !/url\s*\(|expression/i.test(v)) || (k.tagName === 'FONT' && /^(color|face|size)$/.test(n))
          || (k.tagName === 'IMG' && n === 'src' && /^data:image\/(png|jpeg|gif|webp);base64,/i.test(v)) || (k.tagName === 'IMG' && n === 'alt')
          || (k.tagName === 'A' && n === 'href' && /^(https?:|mailto:)/i.test(v)) || (n === 'class' && v === 'pk-zitat');
        if (!ok) k.removeAttribute(at.name);
      }
      if (k.tagName === 'IMG' && !k.getAttribute('src')) k.remove();
    }
    return wurzel;
  }
  const sync = () => { form.text.value = ed.innerText.replace(/\u00a0/g, ' ').replace(/\n{3,}/g, '\n\n').trim(); };

  /* Öffnen: Text (auch mit zitierter Mail) ins Feld setzen */
  function laden(text) {
    const t = String(text || ''); const m = t.match(ZITAT);
    const eigen = m ? t.slice(0, m.index) : t;
    ed.innerHTML = zuHtml(eigen) + (m ? `<br><div class="pk-zitat">${zuHtml(m[1])}</div>` : '');
    anhaenge = []; vorKi = null; $('#sw-ki-zurueck').hidden = true; $('#sw-ki-stand').textContent = '';
    zeigeAnhaenge(); sync();
  }
  /* Entwurf mit Schrift und Bildern zurückholen. DOMParser führt nichts aus und lädt nichts nach, danach bleibt nur Erlaubtes übrig. */
  function ladenHtml(html) {
    const d = new DOMParser().parseFromString(String(html || ''), 'text/html'); saeubern(d.body); laden(''); ed.replaceChildren(...[...d.body.childNodes].map(n => document.importNode(n, true))); sync();
  }
  function inhalt() {
    const kopie = ed.cloneNode(true); saeubern(kopie);
    for (const z of kopie.querySelectorAll('.pk-zitat')) z.setAttribute('style', 'margin-top:12px;padding-left:10px;border-left:3px solid #c4b5fd;color:#555');
    for (const b of kopie.querySelectorAll('img')) b.setAttribute('style', 'max-width:100%;height:auto');
    sync();
    const formatiert = kopie.querySelector('b,strong,i,em,u,s,font,span[style],img,ul,ol,h1,h2,h3,a') !== null;
    return { text: form.text.value, html: formatiert || kopie.querySelector('.pk-zitat') ? kopie.innerHTML : '', anhangIds: anhaenge.map(a => a.id) };
  }
  window.swEditor = { laden, ladenHtml, anhaengen: (l) => { anhaenge.push(...l); zeigeAnhaenge(); }, inhalt, leer: () => !form.text.value.trim() && !anhaenge.length && !ed.querySelector('img') };

  ed.addEventListener('input', sync);
  ed.addEventListener('paste', (e) => {
    const html = e.clipboardData.getData('text/html');
    const bilder = [...e.clipboardData.files].filter(f => f.type.startsWith('image/'));
    if (bilder.length) { e.preventDefault(); bilder.forEach(bildEinfuegen); return; }
    if (!html) return;
    e.preventDefault();
    const box = document.createElement('div'); box.innerHTML = html; saeubern(box);
    document.execCommand('insertHTML', false, box.innerHTML); sync();
  });

  /* ---------- Schrift ---------- */
  const befehl = (b, w = null) => { ed.focus(); document.execCommand('styleWithCSS', false, b === 'fontSize' ? false : true); document.execCommand(b, false, w); sync(); stand(); };
  $('#sw-werkzeug').addEventListener('mousedown', (e) => { if (e.target.closest('button')) e.preventDefault(); });   // Markierung nicht verlieren
  for (const b of document.querySelectorAll('#sw-werkzeug [data-befehl]')) b.addEventListener('click', () => befehl(b.dataset.befehl));
  /* Kontoschutz: ein Satz für den Empfänger, damit er auf gefälschte Rechnungen nicht hereinfällt */
  const HINWEIS = 'Zu Ihrer Sicherheit: Unsere Kontonummer ändern wir nie einfach per E-Mail. Kommt Ihnen eine Bankverbindung neu vor, rufen Sie uns bitte vor dem Überweisen unter der Nummer an, die Sie schon von uns kennen.';
  $('#sw-kontohinweis').addEventListener('click', () => {
    if (ed.innerText.includes(HINWEIS.slice(0, 60))) return melden('Der Hinweis steht schon in der Mail.');
    const z = ed.querySelector('.pk-zitat'), d = document.createElement('div'), leer = () => { const l = document.createElement('div'); l.append(document.createElement('br')); return l; };
    d.textContent = HINWEIS;
    if (z) z.before(leer(), d, leer()); else ed.append(leer(), d);
    sync(); d.scrollIntoView({ block: 'nearest' }); melden('Hinweis zur Kontonummer eingefügt.', 'gut');
  });
  $('#sw-schriftart').addEventListener('change', (e) => { if (e.target.value) befehl('fontName', e.target.value); e.target.value = ''; });
  $('#sw-groesse').addEventListener('change', (e) => { if (e.target.value) befehl('fontSize', e.target.value); e.target.value = ''; });
  function stand() {
    for (const b of document.querySelectorAll('#sw-werkzeug [data-befehl]')) {
      if (['bold', 'italic', 'underline', 'insertUnorderedList'].includes(b.dataset.befehl)) b.setAttribute('aria-pressed', String(document.queryCommandState(b.dataset.befehl)));
    }
  }
  document.addEventListener('selectionchange', () => { if (document.activeElement === ed) stand(); });

  const farbbox = $('#sw-farben'), farbknopf = $('#sw-farbe-knopf');
  let farbe = '#6d28d9';
  farbbox.replaceChildren(...FARBEN.map(f => { const b = document.createElement('button'); b.type = 'button'; b.style.setProperty('--f', f); b.title = f; b.setAttribute('aria-label', 'Farbe ' + f);
    b.addEventListener('mousedown', (e) => e.preventDefault());
    b.addEventListener('click', () => { farbe = f; $('#sw-farbstrich').style.background = f; befehl('foreColor', f); farbbox.hidden = true; farbknopf.setAttribute('aria-expanded', 'false'); }); return b; }));
  $('#sw-farbstrich').style.background = farbe;
  farbknopf.addEventListener('click', () => { farbbox.hidden = !farbbox.hidden; farbknopf.setAttribute('aria-expanded', String(!farbbox.hidden)); });
  document.addEventListener('click', (e) => { if (!e.target.closest('.sw-farbe-rahmen')) { farbbox.hidden = true; farbknopf.setAttribute('aria-expanded', 'false'); } });

  /* ---------- Bilder in den Text: große Fotos werden verkleinert, damit die Mail nicht riesig wird ---------- */
  function bildEinfuegen(datei) {
    if (!datei.type.startsWith('image/')) return;
    const r = new FileReader();
    r.onload = () => {
      const img = new Image();
      img.onload = () => {
        const max = 1600, s = Math.min(1, max / Math.max(img.width, img.height));
        let url = r.result;
        if (s < 1 || datei.size > 600 * 1024) {
          const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); url = c.toDataURL('image/jpeg', 0.85);
        }
        ed.focus(); document.execCommand('insertHTML', false, `<img src="${url}" alt="${esc(datei.name)}"><br>`); sync();
      };
      img.src = r.result;
    };
    r.readAsDataURL(datei);
  }
  $('#sw-bild').addEventListener('click', () => $('#sw-bild-datei').click());
  $('#sw-bild-datei').addEventListener('change', (e) => { [...e.target.files].forEach(bildEinfuegen); e.target.value = ''; });
  /* Dateien einfach ins Schreibfenster ziehen: Sie werden zu Anhängen. Bilder in den Text gibt es über den Knopf „Bild“ oder mit Strg + V. */
  const fenster = $('#schreiben'), mitDatei = (e) => e.dataTransfer && [...e.dataTransfer.types].includes('Files'); let zieht = 0;
  fenster.addEventListener('dragenter', (e) => { if (mitDatei(e)) { zieht++; fenster.classList.add('zieht'); } });
  fenster.addEventListener('dragleave', (e) => { if (mitDatei(e) && --zieht <= 0) { zieht = 0; fenster.classList.remove('zieht'); } });
  fenster.addEventListener('dragover', (e) => { if (mitDatei(e)) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } });
  fenster.addEventListener('drop', async (e) => {
    zieht = 0; fenster.classList.remove('zieht'); if (!mitDatei(e)) return; e.preventDefault();
    for (const f of [...e.dataTransfer.files]) { try { const a = await api().anhangGezogen(f); if (a) { anhaenge.push(a); zeigeAnhaenge(); } else if (f.type.startsWith('image/')) bildEinfuegen(f); } catch (x) { melden(fehler(x), 'schlecht'); } }
  });
  for (const t of ['dragover', 'drop']) addEventListener(t, (e) => { if (mitDatei(e)) e.preventDefault(); });      // daneben fallen lassen öffnet nichts

  /* ---------- Anhänge ---------- */
  function zeigeAnhaenge() {
    const ul = $('#sw-anhaenge');
    const summe = anhaenge.reduce((s, a) => s + a.groesse, 0);
    ul.replaceChildren(...anhaenge.map(a => {
      const li = document.createElement('li');
      const n = document.createElement('span'); n.className = 'sw-an-name'; n.textContent = a.name; n.title = a.name;
      const g = document.createElement('small'); g.textContent = groesse(a.groesse);
      const x = document.createElement('button'); x.type = 'button'; x.className = 'sw-an-weg'; x.textContent = '×'; x.title = 'Anhang entfernen'; x.setAttribute('aria-label', a.name + ' entfernen');
      x.addEventListener('click', () => { anhaenge = anhaenge.filter(y => y.id !== a.id); zeigeAnhaenge(); });
      li.append(n, g, x); return li;
    }));
    if (anhaenge.length) {
      const s = document.createElement('li'); s.className = 'sw-an-summe' + (summe > 24 * 1048576 ? ' zu-gross' : '');
      s.textContent = `${anhaenge.length} ${anhaenge.length === 1 ? 'Anhang' : 'Anhänge'} · ${groesse(summe)}` + (summe > 24 * 1048576 ? ' · zu groß für viele Postfächer (höchstens 25 MB)' : '');
      ul.append(s);
    }
  }
  async function waehlen(art) {
    try { const neu = await api().anhaengeWaehlen(art); if (neu && neu.length) { anhaenge.push(...neu); zeigeAnhaenge(); } }
    catch (x) { melden(fehler(x), 'schlecht'); }
  }
  $('#sw-anhang').addEventListener('click', () => waehlen('dateien'));
  $('#sw-fotos').addEventListener('click', () => waehlen('fotos'));
  $('#sw-ordner').addEventListener('click', () => waehlen('ordner'));

  /* ---------- Mistral im Schreibfenster ---------- */
  const kiBox = $('#sw-ki');
  let laeuft = false;
  for (const b of kiBox.querySelectorAll('[data-ki]')) b.addEventListener('click', async () => {
    if (laeuft) return;
    sync();
    const t = form.text.value.replace(ZITAT, '').trim();
    const zitatEl = ed.querySelector('.pk-zitat');
    const original = zitatEl ? zitatEl.innerText.trim() : '';
    if (b.dataset.ki === 'antwort' && !original) { melden('„Lesen und antworten“ geht, wenn du auf eine Mail antwortest.'); return; }
    if (!t && b.dataset.ki !== 'antwort') { melden('Erst ein paar Worte oder Stichworte schreiben, dann hilft Mistral weiter.'); ed.focus(); return; }
    laeuft = true; kiBox.classList.add('arbeitet'); const st = $('#sw-ki-stand'); st.textContent = 'Mistral schreibt …'; if (window.zahnradLader) st.prepend(window.zahnradLader()); melden('');
    const zitat = ed.querySelector('.pk-zitat');
    try {
      if (b.dataset.ki === 'antwort') { st.textContent = 'Mistral liest die Mail und denkt nach …'; if (window.zahnradLader) st.prepend(window.zahnradLader()); }
      const r = await api().kiSchreiben({ art: b.dataset.ki, text: t, original, betreff: form.betreff.value, an: form.an.value });
      vorKi = ed.innerHTML;
      const z = zitat ? zitat.outerHTML : '';
      ed.innerHTML = zuHtml(r.text) + (z ? '<br>' + z : ''); sync();
      $('#sw-ki-stand').textContent = 'Fertig. Bitte kurz lesen.'; $('#sw-ki-zurueck').hidden = false;
    } catch (x) { $('#sw-ki-stand').textContent = ''; melden(fehler(x), 'schlecht'); }
    finally { laeuft = false; kiBox.classList.remove('arbeitet'); }
  });
  $('#sw-ki-zurueck').addEventListener('click', () => { if (vorKi == null) return; ed.innerHTML = vorKi; vorKi = null; sync(); $('#sw-ki-zurueck').hidden = true; $('#sw-ki-stand').textContent = 'Zurückgeholt.'; });
  $('#schreiben').addEventListener('close', () => { if (laeuft && api().kiAbbrechen) api().kiAbbrechen(); });
})();
