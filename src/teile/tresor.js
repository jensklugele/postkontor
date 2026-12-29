// Postkontor – derselbe Tresor wie in Kontor: Stahltür, Drehwerk, Bolzen (tresorwerk.js) und vier Ziffern.
// Geprüft wird im Hauptprogramm (src/main/tresor.js), dort liegt nur ein Prüfwert.
import { tresorwerk, ZEITEN } from './tresorwerk.js';
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), fehlertext = (x) => String(x && x.message || x).replace(/^Error invoking remote method '[^']+': (Error: )?/, '');
const T = () => (window.post || (window.pk && window.pk.api)).tresor;     // auch in der Vorführung der echte Tresor
const FINGER = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 11v3.5c0 2-1 3.8-2.4 5"/><path d="M8.6 9.3A4 4 0 0 1 16 11v2.4c0 2.4-.6 4.6-1.7 6.6"/><path d="M5.6 15.8c.3-1.1.4-2.2.4-3.4v-1.4A6 6 0 0 1 17.4 8"/><path d="M19.6 13.5c.2-.8.4-1.6.4-2.5V11a8 8 0 0 0-12.5-6.6"/><path d="M3.6 9.5A8 8 0 0 1 5 6.6"/></svg>';
const ZURUECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H8"/><path d="m12 7-5 5 5 5"/></svg>';
let OFFEN = null;

/* Gemeinsames Tastenfeld. art: 'entsperren' | 'festlegen'. Liefert ein Promise, das beim Öffnen erfüllt wird. */
function tresor({ titel, text, touchId = false, pruefen, passwortWeg = null, abbrechbar = false, abbruchText = 'Abbrechen', flott = false }) {
  return new Promise(fertig => {
    const e = document.createElement('div'); e.className = 'tresor-ebene'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-modal', 'true'); e.setAttribute('aria-label', titel);
    e.innerHTML = `<canvas class="tw-wand" aria-hidden="true"></canvas><div class="tw-raum"><div class="tresor-tuer"><span class="tw-dicke" aria-hidden="true">${'<i></i>'.repeat(6)}</span><span class="tw-riegel" aria-hidden="true"></span><canvas class="tw-blatt" aria-hidden="true"></canvas><div class="tresor-box">
      <canvas class="tresor-rad" aria-hidden="true"></canvas>
      <h1>${esc(titel)}</h1><p id="tr-text">${esc(text || '')}</p>
      <div class="tresor-punkte" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
      <div class="tresor-tasten">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(z => `<button type="button" data-z="${z}" aria-label="${z}">${z}</button>`).join('')}
        <button type="button" class="leise" id="tr-finger" ${touchId ? '' : 'hidden'} aria-label="Mit Fingerabdruck entsperren">${FINGER}</button>${touchId ? '' : '<span></span>'}
        <button type="button" data-z="0" aria-label="0">0</button><button type="button" class="leise" id="tr-weg" aria-label="Ziffer löschen">${ZURUECK}</button></div>
      ${abbrechbar ? `<button type="button" class="tresor-link" id="tr-abbr">${esc(abbruchText)}</button>` : ''}
      ${passwortWeg ? '<button type="button" class="tresor-link" id="tr-pw">Bisheriges Passwort eingeben</button>' : ''}
      <div class="tresor-pw" id="tr-pwform" hidden><input type="password" id="tr-pwin" placeholder="Bisheriges Passwort" autocomplete="current-password"><button type="button" class="knopf haupt" id="tr-pwok">Entsperren</button></div>
    </div></div></div>`;
    document.body.append(e);
    const punkte = [...e.querySelectorAll('.tresor-punkte i')]; const textEl = e.querySelector('#tr-text');
    const werk = tresorwerk(e);
    let eingabe = ''; let beschaeftigt = false;
    /* Jede Ziffer bewegt das Werk weiter: die Skala schwer, das Handrad leicht. Löschen dreht zurück. */
    const werkDrehen = n => werk.drehen(n);
    const zeichnen = () => punkte.forEach((p, i) => p.classList.toggle('an', i < eingabe.length));
    const sag = (t, fehler) => { textEl.textContent = t; textEl.classList.toggle('fehler', !!fehler); };
    const oeffnen = () => {
      if (e.classList.contains('oeffnet')) return;
      document.removeEventListener('keydown', taste, true);
      e.classList.add('oeffnet'); punkte.forEach(p => p.classList.add('an')); sag('Entsperrt.');
      const kurz = flott || matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (kurz) e.classList.add('flott'); else werk.oeffnen();
      setTimeout(() => e.classList.add('auf'), kurz ? 120 : ZEITEN.werk);
      setTimeout(() => { werk.stopp(); e.remove(); fertig(true); }, kurz ? 520 : ZEITEN.werk + ZEITEN.tuer);
    };
    const falsch = t => { e.classList.remove('falsch'); void e.offsetWidth; e.classList.add('falsch'); sag(t, true); eingabe = ''; zeichnen(); werkDrehen(-3); };
    const fertigEingabe = async () => {
      beschaeftigt = true;
      try { const r = await pruefen(eingabe, { falsch, sag }); if (r === true) oeffnen(); else if (r && r.weiter) { eingabe = ''; zeichnen(); sag(r.weiter); } else if (typeof r === 'string') falsch(r); }
      catch (x) { falsch(fehlertext(x)); }
      beschaeftigt = false;
    };
    const druecke = z => {
      if (beschaeftigt || e.classList.contains('oeffnet')) return;
      if (z === 'weg') { if (eingabe) werkDrehen(-1); eingabe = eingabe.slice(0, -1); zeichnen(); return; }
      if (eingabe.length >= 4) return;
      eingabe += z; werkDrehen(1); zeichnen(); if (eingabe.length === 4) setTimeout(fertigEingabe, 120);
    };
    e.querySelectorAll('[data-z]').forEach(b => { b.onclick = () => druecke(b.dataset.z); });
    e.querySelector('#tr-weg').onclick = () => druecke('weg');
    const taste = ev => {
      if (e.querySelector('#tr-pwform:not([hidden])') && ev.target.id === 'tr-pwin') { if (ev.key === 'Enter') e.querySelector('#tr-pwok').click(); return; }
      if (/^\d$/.test(ev.key)) { ev.preventDefault(); const b = e.querySelector(`[data-z="${ev.key}"]`); if (b) { b.classList.add('druck'); setTimeout(() => b.classList.remove('druck'), 120); } druecke(ev.key); }
      else if (ev.key === 'Backspace') { ev.preventDefault(); druecke('weg'); }
      else if (ev.key === 'Escape' && abbrechbar) { ev.preventDefault(); e.querySelector('#tr-abbr').click(); }
      else if (ev.key === 'Escape' || ev.key === 'Tab') ev.preventDefault();
    };
    document.addEventListener('keydown', taste, true);
    const finger = e.querySelector('#tr-finger');
    const abbr = e.querySelector('#tr-abbr');
    if (abbr) abbr.onclick = () => { document.removeEventListener('keydown', taste, true); werk.stopp(); e.remove(); fertig(false); };
    const pwKnopf = e.querySelector('#tr-pw');
    if (pwKnopf) pwKnopf.onclick = () => { e.querySelector('#tr-pwform').hidden = false; e.querySelector('#tr-pwin').focus(); };
    e.querySelector('#tr-pwok').onclick = async () => {
      const pw = e.querySelector('#tr-pwin').value;
      try { const r = await passwortWeg(pw); if (r === true) oeffnen(); else sag(r || 'Das Passwort stimmt nicht.', true); } catch (x) { sag(fehlertext(x), true); }
    };
    e.zeigeNurPasswort = () => { e.querySelector('.tresor-tasten').hidden = true; e.querySelector('.tresor-punkte').hidden = true; if (pwKnopf) pwKnopf.hidden = true; e.querySelector('#tr-pwform').hidden = false; e.querySelector('#tr-pwin').focus(); };
    OFFEN = e;
  });
}


const pruefText = (r) => r.grund === 'gesperrt' ? `Zu viele Fehlversuche. Bitte ${r.sekunden < 90 ? r.sekunden + ' Sekunden' : Math.ceil(r.sekunden / 60) + ' Minuten'} warten.` : `Falsche PIN${r.rest ? ` – noch ${r.rest} Versuch${r.rest === 1 ? '' : 'e'}` : ''}.`;
async function festlegen(alt, titel) {
  let erste = ''; return tresor({ titel, text: 'Wähle 4 Ziffern – damit entsperrst du Postkontor.', abbrechbar: true, pruefen: async (pin) => { if (!erste) { erste = pin; return { weiter: 'Zur Bestätigung noch einmal eingeben.' }; } if (pin !== erste) { erste = ''; return 'Die PINs waren verschieden – bitte neu wählen.'; } await T()({ art: 'setzen', pw: pin, alt }); return true; } });
}
/* opt.sperre: nach der Bildschirmsperre, opt.aendern: PIN ändern, sonst vor „Für Kontor“. Ergebnis: true = offen */
export async function tresorOeffnen(opt = {}) {
  if (OFFEN && OFFEN.isConnected) return false; const st = await T()({ art: 'stand' }); if (!st.gesetzt) return festlegen('', 'Tresor-PIN festlegen');
  let womit = '', alt = false; const pruefen = async (pw) => { const r = await T()({ art: 'pruefen', pw }); if (r.ok) { womit = pw; return true; } return pruefText(r); };
  const p = tresor({ titel: opt.aendern ? 'Bisherige PIN' : opt.sperre ? 'Postkontor ist gesperrt' : 'Für Kontor ist gesichert', text: opt.aendern ? 'Zuerst die bisherige PIN eingeben.' : 'Bitte PIN eingeben.', abbrechbar: true, abbruchText: opt.sperre ? 'Zurück' : 'Abbrechen', flott: !!opt.aendern, pruefen, passwortWeg: st.pin ? null : async (pw) => { const r = await pruefen(pw); if (r === true) alt = true; return r === true || r.replace('PIN', 'Eingabe'); } });
  if (!await p) return false;
  /* Wer noch ein altes Passwort hat, legt jetzt vier Ziffern fest. Abbrechen lässt alles, wie es ist */
  if (opt.aendern) return festlegen(womit, 'Neue PIN festlegen'); if (alt) await festlegen(womit, 'Ab jetzt mit 4 Ziffern, wie in Kontor').catch(() => {}); return true;
}
