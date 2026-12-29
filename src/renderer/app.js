/* Postkontor – Oberfläche. Alle Inhalte aus Mails werden als Text eingesetzt (textContent), nie als HTML. */
(async () => {
const api = window.pkPost || (window.pkVerhext && window.hexenpost ? window.hexenpost(window.vorfuehrung()) : window.vorfuehrung());

const FARBEN = ['#8b5cf6', '#f2c94c', '#34d399', '#60a5fa', '#f472b6', '#fb923c', '#f87171', '#a3e635'];
const $ = (s) => document.querySelector(s);
const zustand = { bereich: 'alle', kontoId: null, suche: '', gewaehlt: null, konten: [], vorlagen: {}, ordner: null, ordnerListe: [], offen: new Set(), sicht: 'eingang', filter: '' };

function el(tag, attr = {}, ...kinder) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attr)) {
    if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v; else if (k === 'style') e.style.cssText = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (v !== false && v != null) e.setAttribute(k, v);
  }
  for (const k of kinder) if (k != null) e.append(k);
  return e;
}

function zeit(d) {
  if (!d) return '';
  const t = new Date(d), heute = new Date();      // jedes Mal frisch, Postkontor läuft oft über Mitternacht
  if (t.toDateString() === heute.toDateString()) return t.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
  const gestern = new Date(heute); gestern.setDate(heute.getDate() - 1);
  if (t.toDateString() === gestern.toDateString()) return 'Gestern';
  return t.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: t.getFullYear() === heute.getFullYear() ? undefined : '2-digit' });
}

/* ---------- Ordner über alle Postfächer, wie man sie von jedem Mailprogramm kennt ---------- */
const SICHTEN = [['eingang', 'Posteingang', 'eingang'], ['markiert', 'Markiert', 'markiert'], ['zurueck', 'Zurückgestellt', 'zurueck'], ['offen', 'Noch zu erledigen', 'offen'], ['gesendet', 'Gesendet', 'gesendet'], ['entwuerfe', 'Entwürfe', 'entwuerfe']];
const SICHTEN_MEHR = [['archiv', 'Archiv', 'archiv'], ['spam', 'Spam', 'spam'], ['papierkorb', 'Papierkorb', 'papierkorb']];
const SICHT_NAME = Object.fromEntries([...SICHTEN, ...SICHTEN_MEHR].map(s => [s[0], s[1]]));
const SICHT_LEER = { markiert: 'Noch nichts markiert. In einer Mail auf „Aktionen“ und dann „Markieren“.', zurueck: 'Nichts zurückgestellt. In einer Mail auf „Aktionen“ und dann „Zurückstellen“.', offen: 'Alles erledigt.', entwuerfe: 'Keine Entwürfe.' };
let mehrOffen = false;
/* Ist links ein Postfach gewählt, gelten die Ordner darunter nur für dieses Postfach, wie in jedem Mailprogramm */
async function sichtWaehlen(s) { zustand.sicht = s; zustand.ordner = null; zustand.suche = ''; $('#suche').value = ''; zustand.gewaehlt = null; $('#lesen').replaceChildren(); await kontenLaden(); await listeLaden(); $('#mails').scrollTop = 0; }
async function sichtenZeichnen() {
  const nav = $('#sichten'), z = api.sichten ? await api.sichten({ bereich: zustand.bereich, kontoId: zustand.kontoId }).catch(() => ({})) : {};
  const entw = zustand.ordnerListe.filter(o => o.art === 'entwuerfe' && zustand.konten.some(k => k.id === o.konto_id && (!zustand.kontoId || k.id === zustand.kontoId) && (zustand.bereich === 'alle' || k.bereich === zustand.bereich))).reduce((s, o) => s + (o.anzahl || 0), 0);
  const zahl = { ...z, entwuerfe: entw };
  const fokus = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.sicht;
  const zeile = ([id, name, bild]) => { const an = !zustand.ordner && !zustand.suche && zustand.sicht === id; return el('button', { type: 'button', class: 'sicht' + (an ? ' an' : '') + (id === 'eingang' && zahl.eingang ? ' neu' : ''), 'data-sicht': id, 'aria-current': an ? 'page' : false, onclick: () => sichtWaehlen(id) },
    S(ORDNER_BILD[bild]), el('span', { text: name }), zahl[id] ? el('b', { text: String(zahl[id]), 'aria-label': id === 'eingang' ? zahl[id] + ' ungelesen' : zahl[id] + ' Mails' }) : null); };
  const gewaehlt = zustand.konten.find(k => k.id === zustand.kontoId); $('#sichten-titel').textContent = gewaehlt ? 'Ordner in ' + gewaehlt.name : 'Ordner in allen Postfächern';
  if (SICHTEN_MEHR.some(s => s[0] === zustand.sicht)) mehrOffen = true;
  nav.replaceChildren(...SICHTEN.map(zeile),
    el('button', { type: 'button', class: 'sicht mehr', 'data-sicht': 'mehr', 'aria-expanded': String(mehrOffen), onclick: () => { mehrOffen = !mehrOffen; if (!mehrOffen && SICHTEN_MEHR.some(s => s[0] === zustand.sicht)) return sichtWaehlen('eingang'); sichtenZeichnen(); } }, S(mehrOffen ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'), el('span', { text: mehrOffen ? 'Weniger' : 'Mehr' })),
    ...(mehrOffen ? [...SICHTEN_MEHR.map(zeile), el('button', { type: 'button', class: 'sicht', 'data-sicht': 'labels', onclick: () => $('#labels-knopf').click() }, S('M3 12V4h8l10 10-8 8z|M7.5 8.5v.01'), el('span', { text: 'Labels verwalten' }))] : []));
  if (fokus) { const f = nav.querySelector(`[data-sicht="${fokus}"]`); if (f) f.focus({ preventScroll: true }); }
}
/* Zurückstellen: ein paar übliche Zeiten oder ein eigener Zeitpunkt */
function zurueckWaehlen(n) {
  const d = $('#zurueck-dialog'), um = (tage, std) => { const t = new Date(); t.setDate(t.getDate() + tage); t.setHours(std, 0, 0, 0); return t; };
  const jetzt = new Date(), montag = ((8 - jetzt.getDay()) % 7) || 7;
  const W = [jetzt.getHours() < 17 ? ['Heute Abend', um(0, 18)] : null, ['Morgen früh', um(1, 7)], ['Montag früh', um(montag, 7)], ['In einer Woche', um(7, 7)], ['In einem Monat', um(30, 7)]].filter(Boolean);
  const text = (t) => t.toLocaleString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  const setzen = async (t) => { try { await api.zurueckstellen(n.id, t.toISOString()); d.close(); zustand.gewaehlt = null; $('#lesen').replaceChildren(); await kontenLaden(); await listeLaden(); meldung(`Zurückgestellt. Sie kommt am ${text(t)} Uhr wieder in den Posteingang.`); } catch (e) { meldung(sauberFehler(e), 'schlecht'); } };
  $('#zr-liste').replaceChildren(...W.map(([name, t]) => el('button', { type: 'button', class: 'ordner-zeile zr', onclick: () => setzen(t) }, S(ORDNER_BILD.zurueck), el('span', { text: name }), el('small', { text: text(t) }))));
  const f = $('#zr-eigen'); f.value = ''; $('#zr-ok').onclick = () => { const t = new Date(f.value); if (isNaN(t) || t < new Date()) return meldung('Bitte einen Zeitpunkt in der Zukunft wählen.', 'schlecht'); setzen(t); };
  d.showModal();
}

/* ---------- Konten ---------- */
async function kontenLaden() {
  zustand.konten = await api.konten();
  zustand.ordnerListe = await api.ordnerliste().catch(() => []);
  await sichtenZeichnen();
  const nav = $('#konten'); nav.replaceChildren();
  const sichtbar = zustand.konten.filter(k => zustand.bereich === 'alle' || k.bereich === zustand.bereich);
  for (const k of sichtbar) {
    const b = el('div', { class: 'konto', role: 'button', tabindex: 0, title: 'Klicken: nur dieses Konto · Doppelklick: bearbeiten', 'aria-current': zustand.kontoId === k.id ? 'true' : 'false', style: `color:${k.farbe}` },
      el('span', { class: 'punkt', 'aria-hidden': 'true' }),
      el('span', { style: 'color:var(--text);min-width:0' }, el('span', { class: 'n', text: k.name }), el('br'), el('span', { class: 'a', text: k.adresse })),
      el('span', { class: 'zahl', text: k.ungelesen ? String(k.ungelesen) : '', 'aria-label': k.ungelesen ? k.ungelesen + ' ungelesen' : false }));
    const ordner = zustand.ordnerListe.filter(o => o.konto_id === k.id);
    const auf = zustand.offen.has(k.id);
    const pfeil = ordner.length ? el('button', { type: 'button', class: 'o-pfeil' + (auf ? ' auf' : ''), title: auf ? 'Ordner einklappen' : 'Ordner und Labels zeigen', 'aria-label': (auf ? 'Ordner einklappen: ' : 'Ordner zeigen: ') + k.name, 'aria-expanded': String(auf),
      onclick: (e) => { e.stopPropagation(); auf ? zustand.offen.delete(k.id) : zustand.offen.add(k.id); kontenLaden(); } }, S('M9 6l6 6-6 6')) : null;
    if (pfeil) b.prepend(pfeil);
    b.append(el('button', { type: 'button', class: 'hm-klein', title: 'Menü für dieses Konto', 'aria-label': 'Menü für ' + k.name, 'aria-haspopup': 'menu', onclick: (e) => { e.stopPropagation(); window.kontoMenue && window.kontoMenue(k, e.currentTarget, { auf, ordner: ordner.length > 0 }); }, onkeydown: (e) => e.stopPropagation(), ondblclick: (e) => e.stopPropagation() }, S('M5 7h14M5 12h14M5 17h14')));
    const waehlen = () => { const an = !(zustand.kontoId === k.id && !zustand.ordner); zustand.kontoId = an ? k.id : null; zustand.ordner = null; zustand.sicht = 'eingang'; zustand.gewaehlt = null; kontenLaden(); listeLaden(); };
    b.addEventListener('click', waehlen);
    b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); waehlen(); } });
    b.addEventListener('dblclick', (e) => { e.stopPropagation(); kontoDialog(k); });
    if (zustand.ordner) b.setAttribute('aria-current', 'false');
    nav.append(b);
    if (auf && ordner.length) {
      const ul = el('div', { class: 'ordner-baum', role: 'group', 'aria-label': 'Ordner von ' + k.name, style: `--farbe:${k.farbe}` });
      for (const o of ordner) {
        const aktiv = zustand.ordner && zustand.ordner.kontoId === k.id && zustand.ordner.pfad === o.pfad;
        const zeile = el('button', { type: 'button', class: 'ordner-zeile' + (aktiv ? ' aktiv' : ''), style: `--ebene:${o.ebene}`, title: o.pfad, 'aria-current': aktiv ? 'true' : 'false',
          onclick: () => { zustand.ordner = { kontoId: k.id, pfad: o.pfad, name: o.name }; zustand.kontoId = null; zustand.gewaehlt = null; $('#lesen').replaceChildren(); kontenLaden(); listeLaden(); } },
          S(ORDNER_BILD[o.art] || ORDNER_BILD.eigen), el('span', { class: 'o-name', text: o.name }), el('span', { class: 'o-zahl', text: o.ungelesen ? String(o.ungelesen) : '' }));
        ul.append(zeile);
      }
      nav.append(ul);
    }
  }
  if (!zustand.konten.length) nav.append(el('p', { class: 'klein', style: 'padding:8px', text: 'Noch kein Konto. Lege unten dein erstes Postfach an.' }));
}

/* ---------- Liste ---------- */
/* In „Gesendet“ und „Entwürfe“ zählt, an wen die Mail ging: erster Empfänger, Name vor Adresse, „+2“ für weitere */
function empfaengerKurz(an) {
  const teile = String(an || '').split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(s => s.trim()).filter(Boolean);
  if (!teile.length) return '(kein Empfänger)';
  const m = /^"?([^"<]*?)"?\s*<([^>]+)>$/.exec(teile[0]);
  const erster = m ? (m[1].trim() || m[2]) : teile[0];
  return erster + (teile.length > 1 ? ` +${teile.length - 1}` : '');
}
/* ---------- Mehrere Mails auf einmal: Häkchen setzen, dann gemeinsam erledigen ---------- */
const auswahl = new Set();
function auswahlLeiste() {
  let leiste = $('#auswahl-leiste');
  if (!leiste) {
    leiste = el('div', { id: 'auswahl-leiste', class: 'auswahl-leiste', role: 'toolbar', 'aria-label': 'Ausgewählte Mails' });
    $('#mails').before(leiste);
  }
  leiste.hidden = !auswahl.size; if (!auswahl.size) return;
  const tun = (text, art) => el('button', { type: 'button', class: 'al-knopf al-' + art, onclick: () => sammelAktion(art) }, el('span', { text }));
  leiste.replaceChildren(
    el('b', { text: `${auswahl.size} ausgewählt` }),
    el('button', { type: 'button', class: 'al-knopf', onclick: () => { document.querySelectorAll('#mails .mail[data-id]').forEach(li => auswahl.add(Number(li.dataset.id))); listeLaden(); } }, el('span', { text: 'Alle' })),
    tun('Gelesen', 'gelesen'), tun('Bearbeitet', 'bearbeitet'), tun('Archivieren', 'archiv'), tun('Geschäftlich', 'geschaeftlich'), tun('Privat', 'privat'), tun('Löschen', 'papierkorb'),
    el('button', { type: 'button', class: 'al-knopf al-weg', onclick: () => { auswahl.clear(); listeLaden(); } }, el('span', { text: 'Abbrechen' })));
}
async function sammelAktion(art) {
  const ids = [...auswahl]; if (!ids.length) return;
  if (art === 'papierkorb' && !confirm(`${ids.length} Mails in den Papierkorb legen? Dort lassen sie sich 30 Tage zurückholen.`)) return;
  let ok = 0; const fehler = [];
  meldung(`${ids.length} Mails werden bearbeitet …`);
  for (const id of ids) {
    try {
      if (art === 'gelesen') await api.aktion(id, 'gelesen', true);
      else if (art === 'bearbeitet') { await api.aktion(id, 'gelesen', true).catch(() => {}); await api.bearbeitet(id, true); }
      else if (art === 'geschaeftlich' || art === 'privat') await api.absender({ art, id });
      else await api.aktion(id, art);
      ok++;
    } catch (e) { fehler.push(sauberFehler(e)); }
  }
  auswahl.clear(); if (zustand.gewaehlt && ids.includes(zustand.gewaehlt) && art !== 'gelesen' && art !== 'bearbeitet') { zustand.gewaehlt = null; $('#lesen').replaceChildren(); }
  await kontenLaden(); await listeLaden();
  meldung(`${ok} von ${ids.length} Mails erledigt.` + (fehler.length ? ' Nicht geklappt: ' + [...new Set(fehler)].slice(0, 2).join(', ') : ''), fehler.length ? 'schlecht' : undefined);
}
let listeNr = 0;
/* Mistrals Zeichen: an jeder Mail, die sie gelesen hat, ein kleines M. Daneben ihr Satz, und was sie für wichtig hält. */
const KI_ART = { auftrag: 'Auftrag', rechnung: 'Rechnung', anfrage: 'Anfrage', termin: 'Termin', info: 'Info', werbung: 'Werbung', privat: 'Privat' };
function mistralM() { return el('span', { class: 'mi-m', role: 'img', 'aria-label': 'Von Mistral gelesen', title: 'Mistral hat diese Mail gelesen' }, el('img', { src: 'assets/ki-mistral.svg', alt: '' })); }
function mistralMarke(m) { return m.ki_wichtig ? el('span', { class: 'mi-stufe ' + m.ki_wichtig, title: m.ki_grund || '', text: m.ki_wichtig === 'dringend' ? 'Dringend' : 'Wichtig' }) : null; }
function mistralZeile(m) { return el('span', { class: 'mi-zeile', title: [m.ki_satz, m.ki_grund].filter(Boolean).join('\n') }, mistralM(), mistralMarke(m), el('span', { class: 'mi-satz', text: m.ki_satz || KI_ART[m.ki_art] || 'Gelesen' })); }
async function listeLaden() {
  const nr = ++listeNr;
  const liste = await api.liste({ bereich: zustand.bereich, kontoId: zustand.kontoId, suche: zustand.suche, sicht: zustand.sicht, filter: zustand.filter, ordner: zustand.ordner ? { kontoId: zustand.ordner.kontoId, pfad: zustand.ordner.pfad } : null });
  if (nr !== listeNr) return;   // inzwischen wurde schon eine neuere Ansicht angefordert
  const ol = $('#mails'); const oben = ol.scrollTop, fokus = document.activeElement && document.activeElement.closest && document.activeElement.closest('#mails .mail[data-id]');
  ol.replaceChildren();
  const ord = zustand.ordner && zustand.ordnerListe.find(o => o.konto_id === zustand.ordner.kontoId && o.pfad === zustand.ordner.pfad);
  const sicht = !zustand.ordner && !zustand.suche ? zustand.sicht : 'eingang';
  const gesendetAnsicht = !!(ord && (ord.art === 'gesendet' || ord.art === 'entwuerfe')) || sicht === 'gesendet' || sicht === 'entwuerfe';
  const zeile = (m) => {
    const li = el('li', { 'data-id': m.id, class: 'mail' + (m.gelesen ? '' : ' neu') + (m.dringend ? ' dringend' : '') + (m.offen ? ' offen' : '') + (m.bearbeitet ? ' bearbeitet' : '') + (m.ki_wichtig ? ' ki-' + m.ki_wichtig : ''), tabindex: 0, role: 'option', 'aria-selected': zustand.gewaehlt === m.id ? 'true' : 'false', style: `--farbe:${m.farbe}`, title: (m.bearbeitet ? (m.betreff || '(ohne Betreff)') + '\nBearbeitet am ' + new Date(m.bearbeitet).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' }) + ' · ' : '') + m.konto + (m.offen ? ' · gelesen, aber noch zu erledigen' : '') },
      el('span', { class: 'von' }, m.dringend ? el('span', { class: 'dr-mark', title: 'Dringend', 'aria-label': 'Dringend', text: '❗' }) : null,
        gesendetAnsicht ? el('span', { class: 'an-mark', text: 'An ' }) : null,
        el('span', { class: 'von-name', text: gesendetAnsicht ? empfaengerKurz(m.an) : (m.von_name || m.von_adresse || 'Unbekannt') }), m.bearbeitet ? el('span', { class: 'ba-wort', text: 'wurde bearbeitet' }) : null),
      el('span', { class: 'zeit' }, m.umgeleitet ? el('span', { class: 'um-mark', title: { hand: 'Von dir ins Geschäftliche gelegt', adresse: 'Ging an deine Geschäftsadresse und kam über die Weiterleitung ins private Postfach', absender: 'Absender ist als geschäftlich gemerkt', bekannt: 'Absender hat schon an deine Geschäftsadresse geschrieben', mistral: 'Mistral hat sie als geschäftlich erkannt' }[m.grund] || 'Geschäftlich, kam über ein privates Postfach', 'aria-label': 'Geschäftlich, über privates Postfach gekommen', text: '↪' }) : null, m.markiert ? fahne() : null, document.createTextNode(zeit(m.datum))),
      el('span', { class: 'betreff' }, m.hat_anhang ? el('span', { class: 'clip', role: 'img', 'aria-label': 'mit Anhang', title: 'Mit Anhang' }, S(KLAMMER)) : null, document.createTextNode(m.betreff || '(ohne Betreff)'), m.doppelt ? el('span', { class: 'doppelt-mark', title: `Diese Mail ist ${m.doppelt + 1}-mal da. Oben über „Jetzt löschen“ verschwinden die Kopien.`, text: `${m.doppelt + 1}×` }) : null),
      m.ki_gesehen && !gesendetAnsicht ? mistralZeile(m) : null,
      zeilenKnoepfe(m));
    const haken = el('input', { type: 'checkbox', class: 'auswahl-haken', 'aria-label': 'Mail auswählen', title: 'Auswählen' });
    haken.checked = auswahl.has(m.id); li.classList.toggle('ausgewaehlt', haken.checked);
    haken.addEventListener('click', (e) => { e.stopPropagation(); if (haken.checked) auswahl.add(m.id); else auswahl.delete(m.id); li.classList.toggle('ausgewaehlt', haken.checked); auswahlLeiste(); });
    li.prepend(haken);
    li.addEventListener('click', () => oeffnen(m.id));
    li.addEventListener('keydown', (e) => { if (e.key === 'Enter') oeffnen(m.id); });
    return li;
  };
  /* Sofort nur, was man sieht; der Rest der Liste kommt gleich danach in Portionen, damit das Umschalten nicht hakt */
  const ERSTE = oben > 0 ? liste.length : 80;
  ol.append(...liste.slice(0, ERSTE).map(zeile));
  (function rest(ab) { if (ab >= liste.length) return; setTimeout(() => { if (nr !== listeNr) return; ol.append(...liste.slice(ab, ab + 200).map(zeile)); auswahlLeiste(); rest(ab + 200); }, 16); })(ERSTE);
  ol.scrollTop = oben;
  if (fokus) { const f = ol.querySelector(`.mail[data-id="${fokus.dataset.id}"]`); if (f) f.focus({ preventScroll: true }); }
  auswahlLeiste();
  if (!liste.length) ol.append(el('li', { class: 'nix', text: zustand.suche ? 'Nichts gefunden.' : zustand.filter === 'ungelesen' ? 'Alles gelesen.' : zustand.filter === 'wichtig' ? 'Nichts Wichtiges offen.' : zustand.filter ? 'Keine Mail mit Anhang.' : SICHT_LEER[sicht] || 'Keine Mails. Auf „Abholen“ klicken.' }));
  const z = await api.zahlen();
  $('#stand').textContent = zustand.ordner ? `${zustand.ordner.name} · ${liste.length} Mails`
    : zustand.suche ? `${liste.length} Treffer in allen Ordnern`
    : sicht !== 'eingang' ? `${SICHT_NAME[sicht]} · ${liste.length} Mail${liste.length === 1 ? '' : 's'}`
    : `Posteingang · ${liste.length} Mails · ${z.ungelesen} ungelesen` + (z.doppelt > 0 ? ` · ${z.doppelt} doppelte ausgeblendet` : '');
}

/* ---------- Lesen ---------- */
/* Die Auswahl springt sofort um und wartet nicht, bis Konten und Liste neu geladen sind */
function gewaehltZeigen() { document.querySelectorAll('#mails .mail').forEach(m => m.setAttribute('aria-selected', String(m.dataset.id === String(zustand.gewaehlt)))); }
async function oeffnen(id) {
  if (zustand.gewaehlt !== id) ki.abbrechen();
  zustand.gewaehlt = id; gewaehltZeigen();
  const n = await api.nachricht(id);
  if (zustand.gewaehlt !== id) return;   /* inzwischen wurde schon die nächste angeklickt */
  const ziel = $('#lesen'); ziel.replaceChildren();
  if (!n) return;
  /* Ruhige Ansicht im Apple-Stil: Werkzeugleiste, Betreff, Absender mit Initialen, dezente Hinweise, dann der Inhalt */
  const name = n.von_name || n.von_adresse || 'Unbekannt';
  const initialen = name.replace(/[^\p{L}\s]/gu, '').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '@';
  const wann = n.datum ? new Date(n.datum) : null;
  const konto = (n.wege || []).map(w => w.konto).join(', ');
  /* Was man ständig braucht, liegt offen nebeneinander wie in jedem Mailprogramm. Alles Seltenere steckt hinter „Aktionen“. */
  const kurz = (art, text, taste, tun) => el('button', { type: 'button', class: 'wz wz-kurz wz-' + art, 'data-kurz': art, title: `${text} (${taste})`, 'aria-label': text, onclick: tun }, S(SYMBOL[art]), el('span', { text }));
  const mehrere = weitereEmpfaenger(n).length > 0;
  const ma = el('article', { class: 'mail-ansicht' },
    el('div', { class: 'ma-leiste', role: 'toolbar', 'aria-label': 'Werkzeuge für diese Mail' },
      el('button', { type: 'button', class: 'wz wz-antworten', title: `Antworten (${TASTE} + R)`, onclick: () => antworten(n) }, S(SYMBOL.antworten), el('span', { text: 'Antworten' })),
      mehrere ? kurz('alle', 'Allen antworten', `${TASTE} + Umschalt + R`, () => allenAntworten(n)) : null,
      kurz('weiter', 'Weiterleiten', `${TASTE} + Umschalt + F`, () => weiterleiten(n)),
      kurz('fertig', 'Abhaken', `${TASTE} + E`, (e) => bearbeitetSetzen(n, e.currentTarget.getAttribute('aria-pressed') !== 'true')),
      kurz('loeschen', 'Löschen', 'Entf', () => loeschen(n.id, document.querySelector('#mails .mail[aria-selected="true"]'))),
      (n.wege || []).some(w => zustand.ordnerListe.some(o => o.konto_id === w.konto_id && o.pfad === w.ordner && o.art === 'entwuerfe'))
        ? el('button', { type: 'button', class: 'wz wz-antworten', onclick: () => entwurfOeffnen(n) }, S(ORDNER_BILD.entwuerfe), el('span', { text: 'Weiterschreiben' })) : null,
      schiebetuer(n), el('span', { class: 'ma-luecke' })),
    el('h1', { class: 'ma-betreff', text: n.betreff || '(ohne Betreff)' }),
    el('div', { class: 'ma-kopf' },
      el('span', { class: 'ma-bild', 'aria-hidden': 'true', style: `--farbe:${(n.wege && n.wege[0] && n.wege[0].farbe) || '#8b5cf6'}`, text: initialen }),
      el('div', { class: 'ma-wer' },
        el('div', { class: 'ma-name' }, el('b', { text: name }), n.von_name && n.von_adresse ? el('span', { text: n.von_adresse }) : null),
        el('div', { class: 'ma-an', text: 'An: ' + (n.an || '') + (n.cc ? ' · Kopie: ' + n.cc : '') + (n.bcc ? ' · Blindkopie: ' + n.bcc : '') })),
      el('div', { class: 'ma-wann', title: wann ? 'Eingegangen ' + wann.toLocaleString('de-DE', { dateStyle: 'full', timeStyle: 'short' }) + ' Uhr' : '' },
        wann ? el('time', { class: 'ma-zeitstempel', datetime: wann.toISOString() },
          el('span', { class: 'ma-tag', text: wann.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) }),
          el('span', { class: 'ma-uhr', text: wann.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) + ' Uhr' })) : null,
        konto ? el('span', { class: 'ma-konto', text: konto }) : null)),
    el('div', { class: 'ma-hinweise' },
      n.aus_spam ? el('div', { class: 'ma-hinweis' }, el('b', { text: 'Kam aus dem Spam' }), el('span', { text: 'Postkontor hat sie geholt, weil sie nach Arbeit aussieht. Bei Links, Anhängen und Geld bitte zweimal hinsehen.' })) : null,
      n.ki_am ? el('div', { class: 'ma-hinweis mistral' + (n.ki_wichtig === 'dringend' ? ' rot' : '') }, mistralM(), mistralMarke(n), n.ki_art ? el('b', { text: KI_ART[n.ki_art] || 'Info' }) : null, el('span', { text: [n.ki_satz || 'Gelesen, aber nicht sicher zusammengefasst.', n.ki_wichtig && n.ki_grund ? 'Grund: ' + n.ki_grund + '.' : ''].filter(Boolean).join(' ') }),
        n.ki_wichtig ? el('button', { type: 'button', class: 'knopf leise klein', text: 'Nicht wichtig', title: 'Markierung entfernen', onclick: async (e) => { const box = e.currentTarget.closest('.ma-hinweis'); await api.nichtWichtig(n.id); box.classList.remove('rot'); box.querySelectorAll('.mi-stufe, button').forEach(x => x.remove()); listeLaden(); } }) : null) : null,
      n.dringend ? el('div', { class: 'ma-hinweis rot' }, el('b', { text: 'Dringend' }), el('span', { text: 'Der Absender hat diese Mail als dringend markiert.' })) : null,
      leseAnfrageLeiste(n)),
    (n.anhaenge && n.anhaenge.length) ? anhangLeiste(n) : null,
    el('div', { class: 'ma-ki-platz' }),
    inhaltAnzeigen(n), el('div', { class: 'ma-verlauf-platz' }),
    n.von_adresse && !zustand.konten.some(k => k.adresse.toLowerCase() === n.von_adresse.toLowerCase()) ? el('div', { class: 'ma-fuss' }, ki.kontaktKnopf(n.id, ziel)) : null);
  ziel.append(ma); fertigKnopfStand(n.bearbeitet); verlaufZeigen(n, ma);
  if (window.kontowaechter) window.kontowaechter.zeigen(n, ma.querySelector('.ma-hinweise'));
  await kontenLaden(); await listeLaden();
}
/* Unterhaltung: alle Mails, die zu dieser gehören, als kurze Liste unter der Mail. Ein Klick springt hin. */
async function verlaufZeigen(n, ma) {
  let alle = []; try { if (api.unterhaltung) alle = await api.unterhaltung(n.id); } catch { /* dann eben ohne */ }
  if (alle.length < 2 || zustand.gewaehlt !== n.id || !ma.isConnected) return;
  const stelle = alle.findIndex(x => x.id === n.id) + 1;
  const sprung = el('button', { type: 'button', class: 'ma-verlauf-sprung', title: 'Zur Unterhaltung springen', text: `Unterhaltung · ${stelle} von ${alle.length}`, onclick: () => { const h = ma.querySelector('.ma-verlauf h2'); h.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); h.focus({ preventScroll: true }); } });
  ma.querySelector('.ma-hinweise').before(sprung);
  ma.querySelector('.ma-verlauf-platz').replaceChildren(el('section', { class: 'ma-verlauf', 'aria-label': 'Unterhaltung' }, el('h2', { tabindex: '-1', text: 'Unterhaltung' }),
    el('ol', {}, ...alle.map(x => el('li', {}, el('button', { type: 'button', class: 'mv-zeile' + (x.eigene ? ' eigene' : '') + (x.gelesen ? '' : ' neu'), ...(x.id === n.id ? { 'aria-current': 'true' } : {}), onclick: () => { if (x.id !== n.id) oeffnen(x.id); } },
      el('b', { text: x.eigene ? 'Ich' : (x.von_name || x.von_adresse || 'Unbekannt') }), el('time', { text: zeit(x.datum) }), el('span', { text: x.anfang || x.betreff || '' })))))));
}
/* Anhänge: großer Knopf zum Öffnen, daneben Speichern. Programme und unbekannte Arten kann man nur speichern. */
const KLAMMER = 'M20 11.5l-8.2 8.2a5.3 5.3 0 0 1-7.5-7.5l8.6-8.6a3.5 3.5 0 0 1 5 5l-8.6 8.6a1.8 1.8 0 0 1-2.5-2.5l7.8-7.8';
const DIREKT = /\.(pdf|jpe?g|png|gif|webp|bmp|tiff?|heic|txt|csv|docx|xlsx|pptx|od[tsp]|ics|vcf|mp3|wav|m4a|mp4|mov)$/i;
function anhangLeiste(n) {
  const gross = (b) => !b ? '' : b < 1024 * 1024 ? Math.max(1, Math.round(b / 1024)).toLocaleString('de-DE') + ' KB' : (b / 1048576).toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' MB';
  const tun = async (a, i, art, knopf) => {
    knopf.disabled = true; knopf.classList.add('holt');
    try { const r = await api.anhang(n.id, i, art); if (r && r.gespeichert) meldung('Gespeichert: ' + r.name); }
    catch (e) { meldung(String(e && e.message || e).replace(/^Error invoking remote method '[^']+': (Error: )?/, ''), 'schlecht'); }
    finally { knopf.disabled = false; knopf.classList.remove('holt'); }
  };
  return el('div', { class: 'anhaenge', role: 'group', 'aria-label': 'Anhänge' }, ...n.anhaenge.map((a, i) => { const direkt = DIREKT.test(a.name || '');
    return el('span', { class: 'anhang' },
      el('button', { type: 'button', class: 'ah-auf', title: direkt ? 'Anhang öffnen' : 'Diese Art Datei kann man nur speichern', onclick: (e) => tun(a, i, direkt ? 'oeffnen' : 'speichern', e.currentTarget) }, S(KLAMMER), el('span', { class: 'ah-name', text: a.name || 'Anhang' }), el('small', { text: gross(a.groesse) })),
      direkt ? el('button', { type: 'button', class: 'ah-ab', title: 'Speichern unter …', 'aria-label': (a.name || 'Anhang') + ' speichern', onclick: (e) => tun(a, i, 'speichern', e.currentTarget) }, S('M12 4v11M7 11l5 5 5-5M5 20h14')) : null); }));
}
/* Wehendes gelbes Fähnchen für markierte Mails */
function fahne() {
  const ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'fahne'); s.setAttribute('role', 'img'); s.setAttribute('aria-label', 'Markiert');
  const stange = document.createElementNS(ns, 'path'); stange.setAttribute('d', 'M5 22V3'); stange.setAttribute('class', 'fh-stange');
  /* Das Tuch schlägt ruhige Wellen: die Ober- und Unterkante wandern als Welle vom Mast nach außen */
  const W = ['M5.5 4 Q9 1.8 12.5 4 T20 4.8 L20 13.4 Q16.2 11 12.5 12.8 T5.5 13 Z',
             'M5.5 4 Q9 6.2 12.5 4.4 T20 3.2 L20 11.8 Q16.2 14.8 12.5 13 T5.5 13 Z',
             'M5.5 4 Q9 3 12.5 3.2 T20 5.6 L20 14 Q16.2 12.4 12.5 11.8 T5.5 13 Z'];
  const tuch = document.createElementNS(ns, 'path'); tuch.setAttribute('d', W[0]); tuch.setAttribute('class', 'fh-tuch');
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const a = document.createElementNS(ns, 'animate');
    a.setAttribute('attributeName', 'd'); a.setAttribute('dur', '3.6s'); a.setAttribute('repeatCount', 'indefinite');
    a.setAttribute('values', [W[0], W[1], W[2], W[0]].join(';')); a.setAttribute('calcMode', 'spline');
    a.setAttribute('keySplines', '.45 0 .55 1;.45 0 .55 1;.45 0 .55 1'); a.setAttribute('begin', (-Math.random() * 3.6).toFixed(2) + 's');
    tuch.append(a);
  }
  s.append(stange, tuch); return s;
}

/* Löschen als Singularität: das Element zieht sich blitzschnell auf einen Punkt zusammen, der aufleuchtet und verlischt.
   Danach schließt sich die Lücke weich, damit nichts ruckelt. */
function insNichts(elem, { lueckeSchliessen = true } = {}) {
  if (!elem || !elem.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) { if (elem) elem.style.visibility = 'hidden'; return Promise.resolve(); }
  const r = elem.getBoundingClientRect(), mx = r.left + r.width / 2, my = r.top + r.height / 2;
  elem.style.transformOrigin = '50% 50%'; elem.style.pointerEvents = 'none';
  const zug = elem.animate([
    { transform: 'scale(1)', opacity: 1, filter: 'brightness(1)' },
    { transform: 'scale(.55, .2)', opacity: 1, filter: 'brightness(1.8)', offset: .55 },
    { transform: 'scale(0)', opacity: 0, filter: 'brightness(3)' }], { duration: 300, easing: 'cubic-bezier(.75,0,.85,.4)', fill: 'forwards' });
  return zug.finished.then(() => {
    const p = el('span', { class: 'sg-loesch', 'aria-hidden': 'true' }); p.style.left = mx + 'px'; p.style.top = my + 'px'; document.body.append(p);
    const blitz = p.animate([{ transform: 'scale(.4)', opacity: 1 }, { transform: 'scale(3.2)', opacity: .9, offset: .35 }, { transform: 'scale(.1)', opacity: 0 }], { duration: 380, easing: 'ease-out' });
    blitz.finished.then(() => p.remove());
    if (!lueckeSchliessen) return;
    const h = elem.offsetHeight; const mb = getComputedStyle(elem).marginBottom;
    return elem.animate([{ height: h + 'px', marginBottom: mb, paddingTop: getComputedStyle(elem).paddingTop, paddingBottom: getComputedStyle(elem).paddingBottom },
      { height: '0px', marginBottom: '0px', paddingTop: '0px', paddingBottom: '0px' }], { duration: 220, easing: 'cubic-bezier(.3,.8,.3,1)', fill: 'forwards' }).finished;
  });
}
async function loeschen(id, zeile) {
  const offen = zustand.gewaehlt === id ? $('#lesen .mail-ansicht') : null;
  const auftrag = api.aktion(id, 'papierkorb');                 // Server läuft parallel zur Animation
  await Promise.all([insNichts(zeile), offen ? insNichts(offen, { lueckeSchliessen: false }) : null]);
  try {
    const r = await auftrag;
    if (zustand.gewaehlt === id && !r.rest) { zustand.gewaehlt = null; $('#lesen').replaceChildren(); }
    meldung('In den Papierkorb gelegt. Im Webmail kannst du sie zurückholen.');
  } catch (e) { meldung(sauberFehler(e), 'schlecht'); if (offen) offen.getAnimations().forEach(a => a.cancel()); }
  await kontenLaden(); await listeLaden();
}

/* Zeichen für die Ordner */
const ORDNER_BILD = {
  eingang: 'M3 13h5l2 3h4l2-3h5|M5 5h14l2 8v6H3v-6z',
  gesendet: 'M21 3 3 10.5l7 3 3 7.5z|M10 13.5 21 3',
  entwuerfe: 'M4 20h4L19 9l-4-4L4 16z|M13 7l4 4',
  archiv: 'M3 4h18v4H3z|M5 8v12h14V8|M10 12h4',
  spam: 'M12 3 3 20h18z|M12 10v4|M12 17v.01',
  papierkorb: 'M4 7h16|M9 7V4h6v3|M6 7l1 14h10l1-14',
  eigen: 'M3 6h6l2 2h10v11H3z',
  markiert: 'M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z',
  zurueck: 'M12 4a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17z|M12 8v5l3.5 2',
  offen: 'M4 5h16v14H4z|M8 12l3 3 5-6'
};

/* Verschieben in einen Ordner: Auswahl aus den Ordnern des Kontos, mit Häuschen und Abbrechen */
function verschiebenWaehlen(n) {
  const w = (n.wege || [])[0]; if (!w) return;
  const d = $('#ordner-dialog'), ul = $('#od-liste');
  const ordner = zustand.ordnerListe.filter(o => o.konto_id === w.konto_id);
  ul.replaceChildren(...ordner.map(o => el('button', { type: 'button', class: 'ordner-zeile', style: `--ebene:${o.ebene}`, onclick: async () => {
    d.close();
    const zeile = document.querySelector('#mails .mail[aria-selected="true"]');
    try {
      const auftrag = api.aktion(n.id, 'verschieben', { kontoId: w.konto_id, pfad: o.pfad });
      await Promise.all([insNichts(zeile), auftrag]);
      zustand.gewaehlt = null; $('#lesen').replaceChildren(); meldung(`In „${o.name}“ verschoben.`);
    } catch (e) { meldung(sauberFehler(e), 'schlecht'); }
    await kontenLaden(); await listeLaden();
  } }, S(ORDNER_BILD[o.art] || ORDNER_BILD.eigen), el('span', { text: o.name }))));
  if (!ordner.length) ul.append(el('p', { class: 'tr-text', text: 'Noch keine Ordner bekannt. Bitte einmal abholen.' }));
  $('#od-titel').textContent = `Verschieben nach … (${w.konto})`;
  d.showModal();
}

/* Bearbeitet: die Mail ist abgearbeitet. In der Liste klappt sie auf eine blasse Zeile zusammen, mit einem Klick auf den Haken kommt sie zurück. */
async function bearbeitetSetzen(n, wert) {
  try {
    if (wert && !n.gelesen) await api.aktion(n.id, 'gelesen', true).catch(() => {});   // der Haken gilt auch ohne Verbindung zum Server
    await api.bearbeitet(n.id, wert);
  } catch (e) { return meldung(sauberFehler(e), 'schlecht'); }
  const zeile = document.querySelector(`#mails .mail[data-id="${n.id}"]`), vorher = zeile && zeile.offsetHeight;
  await kontenLaden(); await listeLaden();
  const neu = document.querySelector(`#mails .mail[data-id="${n.id}"]`);
  if (neu && vorher && neu.offsetHeight !== vorher && !matchMedia('(prefers-reduced-motion: reduce)').matches) neu.animate([{ height: vorher + 'px', overflow: 'hidden' }, { height: neu.offsetHeight + 'px', overflow: 'hidden' }], { duration: 260, easing: 'ease-out' });
  if (zustand.gewaehlt === n.id) fertigKnopfStand(wert);
}
function fertigKnopfStand(an) { const b = document.querySelector('#lesen [data-kurz="fertig"]'); if (!b) return; b.setAttribute('aria-pressed', String(!!an)); b.querySelector('span').textContent = an ? 'Bearbeitet' : 'Abhaken'; b.title = an ? 'Ist bearbeitet. Klicken: doch noch nicht fertig' : `Als bearbeitet abhaken (${TASTE} + E)`; b.setAttribute('aria-label', b.title); }

/* Kleine Knöpfe in jeder Zeile der Liste: Aktionen und Papierkorb, daneben der Punkt für ungelesen */
function zeilenKnoepfe(m) {
  const halt = (fn) => async (e) => { e.stopPropagation(); e.preventDefault(); await fn(); };
  const aktionen = el('button', { type: 'button', class: 'zk zk-aktionen', title: 'Aktionen', 'aria-label': 'Aktionen für diese Mail',
    onclick: halt(async () => { await oeffnen(m.id); $('#lesen .tuer-griff')?.click(); }) }, S(SYMBOL.aktionen));
  const weg = el('button', { type: 'button', class: 'zk zk-loeschen', title: 'In den Papierkorb', 'aria-label': 'Mail löschen',
    onclick: halt(() => loeschen(m.id, weg.closest('.mail'))) }, S(SYMBOL.loeschen));
  /* Gelesen, aber noch zu erledigen: gelbe Laserkante, bis der Haken wieder weg ist */
  const text = (an) => an ? 'Erledigt: gelbe Markierung entfernen' : 'Gelesen, aber noch zu erledigen';
  const offen = el('button', { type: 'button', class: 'zk zk-offen', title: text(m.offen), 'aria-label': text(m.offen), 'aria-pressed': String(!!m.offen),
    onclick: halt(async () => {
      try { m.offen = await api.offen(m.id, !m.offen); if (m.offen && m.bearbeitet) return listeLaden(); } catch (e) { return meldung(sauberFehler(e), 'schlecht'); }
      offen.closest('.mail').classList.toggle('offen', m.offen); offen.setAttribute('aria-pressed', String(m.offen)); offen.title = text(m.offen); offen.setAttribute('aria-label', text(m.offen));
    }) }, S('M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z|M12 7v5l3.5 2'));
  const fertig = el('button', { type: 'button', class: 'zk zk-fertig', title: m.bearbeitet ? 'Doch noch nicht fertig: wieder groß zeigen' : 'Bearbeitet: abhaken und zusammenklappen', 'aria-label': m.bearbeitet ? 'Bearbeitet, wieder öffnen' : 'Als bearbeitet abhaken', 'aria-pressed': String(!!m.bearbeitet),
    onclick: halt(() => bearbeitetSetzen(m, !m.bearbeitet)) }, S(SYMBOL.fertig));
  return el('span', { class: 'zeile-knoepfe' }, fertig, offen, weg, aktionen, el('span', { class: 'punkt', 'aria-hidden': 'true' }));
}

/* ---------- Schiebetür „Aktionen“: ein Knopf, die Felder fahren seitlich heraus ---------- */
const S = (d) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
  for (const p of d.split('|')) { const e = document.createElementNS('http://www.w3.org/2000/svg', 'path'); e.setAttribute('d', p); s.append(e); } return s; };
const TASTE = /mac/i.test(navigator.platform) ? 'Cmd' : 'Strg';
const SYMBOL = {
  aktionen: 'M4 4h6v6H4z|M14 4h6v6h-6z|M4 14h6v6H4z|M14 14h6v6h-6z',
  antworten: 'M9 14 4 9l5-5|M4 9h10a6 6 0 0 1 6 6v4',
  zurueck: 'M12 4a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17z|M12 8v5l3.5 2',
  verschieben: 'M3 7h6l2 2h10v10H3z|M12 14h6|M15 11l3 3-3 3',
  alle: 'M9 14 4 9l5-5|M20 20v-4a7 7 0 0 0-7-7H4|M13 14l-5-5 5-5',
  weiter: 'M15 14l5-5-5-5|M4 20v-4a7 7 0 0 1 7-7h9',
  markieren: 'M5 21V4|M5 4h11l-2 4 2 4H5',
  ungelesen: 'M3 7l9 6 9-6|M3 7h18v12H3z|M18 4.5a2.5 2.5 0 1 0 0 .01',
  gelesen: 'M3 9l9-6 9 6v10H3z|M3 9l9 6 9-6',
  archiv: 'M3 4h18v4H3z|M5 8v12h14V8|M10 12h4',
  spam: 'M12 3 3 20h18z|M12 10v4|M12 17v.01',
  geschaeftlich: 'M4 8h16v11H4z|M9 8V5h6v3|M4 13h16',
  privat: 'M3 11l9-7 9 7v9H3z|M10 20v-5h4v5',
  keinspam: 'M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z|M8.5 12l2.5 2.5 4.5-5',
  rechnung: 'M6 3h12v18l-3-2-3 2-3-2-3 2z|M9 8h6|M9 12h6|M9 16h3',
  drucken: 'M6 9V3h12v6|M6 18H4v-7h16v7h-2|M6 14h12v7H6z',
  fertig: 'M4 12.5l5 5L20 6.5',
  loeschen: 'M4 7h16|M9 7V4h6v3|M6 7l1 14h10l1-14|M10 11v6|M14 11v6'
};
function meldung(text, art = 'gut') {
  const m = el('div', { class: 'toast ' + art, role: 'status', text }); document.body.append(m);
  requestAnimationFrame(() => m.classList.add('da')); setTimeout(() => { m.classList.remove('da'); setTimeout(() => m.remove(), 400); }, 3800);
}
/* Von Hand einordnen: gilt für diese Mail sofort und für den Absender künftig (bei Firmen die ganze Domain) */
async function einordnen(n, bereich) {
  try {
    const r = await api.absender({ art: bereich, id: n.id }); if (!r) return;
    const wer = (r.regel || []).join(', ').replace(/^@/, 'alle von @');
    meldung(bereich === 'rechnung' ? `Liegt jetzt bei den Rechnungen.${wer ? ' Neue Mails von ' + wer + ' kommen künftig auch dorthin.' : ''}`
      : bereich === 'geschaeftlich' ? `Liegt jetzt im Geschäftlichen.${wer ? ' Neue Mails von ' + wer + ' kommen künftig auch dorthin.' : ''}`
      : `Liegt jetzt im Privaten.${wer ? ' Neue Mails von ' + wer + ' bleiben künftig auch privat.' : ''}`);
    await kontenLaden(); await listeLaden();
  } catch (x) { meldung(String(x.message || x).replace(/^Error invoking remote method '[^']+': (Error: )?/, ''), 'schlecht'); }
}
function schiebetuer(n) {
  const tuer = el('div', { class: 'tuer' });
  const schiene = el('div', { class: 'tuer-schiene', role: 'group', 'aria-label': 'Aktionen für diese Mail', id: 'tuer-' + n.id });
  const griff = el('button', { type: 'button', class: 'tuer-griff', 'aria-expanded': 'false', 'aria-controls': 'tuer-' + n.id, title: 'Weitere Aktionen' }, S(SYMBOL.aktionen), el('span', { text: 'Aktionen' }));
  /* Aktionen als Banner: fährt oben im Lesebereich heraus, die Mail rückt darunter. Die geöffnete Mail zeigt sich „in Bereitschaft“. */
  const bereitschaft = (an) => {
    document.body.classList.toggle('aktionen-offen', an);
    document.querySelectorAll('#mails .mail.bereit').forEach(x => x.classList.remove('bereit'));
    if (an) document.querySelector('#mails .mail[aria-selected="true"]')?.classList.add('bereit');
  };
  const zu = () => {
    tuer.classList.remove('offen'); griff.setAttribute('aria-expanded', 'false');
    if (schiene.classList.contains('als-banner')) { schiene.classList.remove('als-banner', 'da'); tuer.append(schiene); }
    bereitschaft(false);
  };
  griff.onclick = () => {
    const auf = !tuer.classList.contains('offen'); if (!auf) return zu();
    tuer.classList.add('offen'); griff.setAttribute('aria-expanded', 'true');
    const lesen = griff.closest('main') || $('#lesen');
    schiene.classList.add('als-banner'); lesen.prepend(schiene); lesen.scrollTop = 0;
    requestAnimationFrame(() => schiene.classList.add('da'));
    bereitschaft(true);
    setTimeout(() => schiene.querySelector('button')?.focus({ preventScroll: true }), 300);
  };
  schiene.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); zu(); griff.focus(); } });
  const nachAblage = async (art, text) => {
    try { const r = await api.aktion(n.id, art); meldung(text + (r.fehler && r.fehler.length ? ' (teilweise: ' + r.fehler.join(', ') + ')' : ''));
      if (!r.rest) { zustand.gewaehlt = null; $('#lesen').replaceChildren(); } await kontenLaden(); await listeLaden(); }
    catch (e) { meldung(sauberFehler(e), 'schlecht'); }
  };
  /* Jedes Feld ist ein Zahnrad: auf Klick dreht es kurz schnell, dann geht die Aktion los */
  const drehen = (b) => new Promise(r => { b.classList.remove('dreht'); void b.offsetWidth; b.classList.add('dreht'); setTimeout(() => { b.classList.remove('dreht'); r(); }, 420); });
  const feld = (sym, text, art, tun) => el('button', { type: 'button', class: 'tuer-feld ' + art, title: text, onclick: async (e) => { await drehen(e.currentTarget); zu(); await tun(); } }, S(SYMBOL[sym]), el('span', { text }));
  /* Mistral und Für Kontor: Felder mit feinem Pixel-Regen (lila = bereit, gold = arbeitet, kein Regen = nicht verbunden) */
  const kiFeld = (bild, text, ki_, datenK, tun) => ki.regen(el('button', { type: 'button', class: 'tuer-feld ki-tf' + (ki.bereit(ki_) ? ' bereit' : ''), 'data-ki': ki_, 'data-k': datenK, title: text,
    onclick: async (e) => { await drehen(e.currentTarget); zu(); await tun(); } }, el('img', { src: bild, alt: '', class: 'ki-tf-bild' }), el('span', { text })));
  schiene.append(
    kiFeld('assets/ki-mistral.svg', 'Mistral', 'mistral', 'mistral', () => ki.vorschlag('mistral', n.id, $('#lesen'))),
    kiFeld('assets/ki-kontor.svg', 'Für Kontor', 'mistral', 'kontor', () => ki.fuerKontor(n.id, $('#lesen'))),
    el('span', { class: 'tuer-trenner', 'aria-hidden': 'true' }),
    feld('markieren', n.markiert ? 'Fähnchen weg' : 'Markieren', 'gold', async () => {
      try { await api.aktion(n.id, 'markieren', !n.markiert); meldung(n.markiert ? 'Markierung entfernt.' : 'Mit Fähnchen markiert.'); n.markiert = !n.markiert; await listeLaden(); await oeffnen(n.id, { ohneGelesen: true }); }
      catch (e) { meldung(sauberFehler(e), 'schlecht'); } }),
    feld('ungelesen', 'Ungelesen', 'silber', async () => {
      try { await api.aktion(n.id, 'gelesen', false); } catch { await api.ungelesen(n.id); }
      zustand.gewaehlt = null; $('#lesen').replaceChildren(); await kontenLaden(); await listeLaden(); meldung('Als ungelesen markiert.'); }),
    n.zurueck_bis && new Date(n.zurueck_bis) > new Date() ? feld('zurueck', 'Wieder holen', 'gold', async () => { try { await api.zurueckstellen(n.id, null); meldung('Wieder im Posteingang.'); await kontenLaden(); await listeLaden(); } catch (e) { meldung(sauberFehler(e), 'schlecht'); } })
      : feld('zurueck', 'Zurückstellen', 'gold', () => zurueckWaehlen(n)),
    feld('verschieben', 'Verschieben', 'lila', () => verschiebenWaehlen(n)),
    feld('archiv', 'Archivieren', 'gruen', () => nachAblage('archiv', 'Ins Archiv gelegt.')),
    feld('geschaeftlich', 'Geschäftlich', 'lila', () => einordnen(n, 'geschaeftlich')),
    feld('rechnung', 'Rechnung', 'gold', () => einordnen(n, 'rechnung')),
    feld('privat', 'Privat', 'gruen', () => einordnen(n, 'privat')),
    feld('keinspam', 'Kein Spam', 'gruen', async () => {
      try { const r = await api.absender({ art: 'keinspam', id: n.id }); meldung(`Zurück im Posteingang. ${r && r.adresse ? r.adresse + ' landet' : 'Der Absender landet'} nie wieder im Spam.`); await kontenLaden(); await listeLaden(); }
      catch (e) { meldung(sauberFehler(e), 'schlecht'); } }),
    feld('spam', 'Spam', 'orange', () => nachAblage('spam', 'In den Spam-Ordner verschoben. Neue Mails von diesem Absender landen künftig von selbst dort.')),
    feld('drucken', 'Drucken', 'silber', async () => { meldung('Druckansicht wird vorbereitet …'); try { await api.drucken(n.id); } catch (e) { meldung('Drucken ging nicht: ' + sauberFehler(e), 'schlecht'); } }));
  tuer.addEventListener('keydown', (e) => { if (e.key === 'Escape' && tuer.classList.contains('offen')) { e.stopPropagation(); zu(); griff.focus(); } });
  tuer.append(griff, schiene);
  return tuer;
}
function sauberFehler(e) { return String(e && e.message || e).replace(/^Error invoking remote method '[^']+': (Error: )?/, ''); }
function eigeneAdressen() { return new Set(zustand.konten.map(k => String(k.adresse).toLowerCase())); }
/* Alle übrigen Empfänger, ohne die eigenen Adressen und ohne den Absender */
function weitereEmpfaenger(n) {
  const eigen = eigeneAdressen();
  return [n.an, n.cc].filter(Boolean).join(',').split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(s => s.trim()).filter(Boolean)
    .filter(a => { const r = ((a.match(/<([^>]+)>/) || [null, a])[1] || '').trim().toLowerCase(); return r && !eigen.has(r) && r !== String(n.von_adresse || '').toLowerCase(); });
}
function allenAntworten(n) {
  const weitere = weitereEmpfaenger(n);
  antworten(n); const f = $('#sw-form'); f.cc.value = [...new Set(weitere)].join(', '); $('#sw-titel').textContent = 'Allen antworten';
}
function entwurfOeffnen(n) {
  const text = (n.text || textAusHtml(n.html) || '').replace(/\r/g, '').split(/\n-- \n/)[0].trimEnd();
  schreibenOeffnen({ kontoId: n.wege[0].konto_id, an: n.an || '', cc: n.cc || '', bcc: n.bcc || '', betreff: n.betreff || '', text, html: n.html || '', inReplyTo: n.antwort_auf || undefined, entwurfId: n.id, anhaengeVon: n.anhaenge && n.anhaenge.length ? n.id : null });
  $('#sw-titel').textContent = 'Entwurf weiterschreiben';
}
function weiterleiten(n) {
  const kontoId = n.wege && n.wege[0] && n.wege[0].konto_id;
  const betreff = /^(wg|fwd?):/i.test(n.betreff || '') ? n.betreff : 'WG: ' + (n.betreff || '');
  const wann = n.datum ? new Date(n.datum).toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' }) : '';
  const kopf = `\n\n---------- Weitergeleitete Nachricht ----------\nVon: ${n.von_name ? n.von_name + ' <' + n.von_adresse + '>' : n.von_adresse || ''}\nDatum: ${wann}\nBetreff: ${n.betreff || ''}\nAn: ${n.an || ''}\n\n`;
  schreibenOeffnen({ kontoId, an: '', betreff, text: kopf + (n.text || textAusHtml(n.html) || ''), anhaengeVon: n.anhaenge && n.anhaenge.length ? n.id : null });
  $('#sw-titel').textContent = 'Weiterleiten';
  const f = $('#sw-form'); f.an.focus(); f.text.setSelectionRange(0, 0);
}

/* Lesebestätigung: nur auf Klick, nie von selbst */
function leseAnfrageLeiste(n) {
  if (!n.lesebestaetigung_an || n.lesebestaetigung) return null;
  const box = el('div', { class: 'ma-hinweis gruen lese-anfrage', role: 'group', 'aria-label': 'Lesebestätigung' });
  const fertig = (t) => box.replaceChildren(el('span', { text: t }));
  box.append(el('span', { text: `${n.von_name || n.lesebestaetigung_an} bittet um eine Lesebestätigung.` }),
    el('button', { type: 'button', class: 'knopf klein', text: 'Bestätigung senden', onclick: async (e) => {
      e.target.disabled = true;
      try { await api.lesebestaetigung(n.id, true); fertig('✓ Lesebestätigung gesendet.'); }
      catch (err) { e.target.disabled = false; fertig(String(err.message || err).replace(/^Error invoking remote method '[^']+': (Error: )?/, '')); }
    } }),
    el('button', { type: 'button', class: 'knopf leise klein', text: 'Nicht senden', onclick: async () => { await api.lesebestaetigung(n.id, false); fertig('Keine Lesebestätigung gesendet.'); } }));
  return box;
}

/* HTML-Mails im abgeschotteten Rahmen (eigener Ursprung, keine Skripte), Bilder aus dem Netz erst auf Klick */
function inhaltAnzeigen(n) {
  if (!n.html || !window.pkPost) return el('div', { class: 'inhalt', text: n.text || textAusHtml(n.html) || '' });
  const box = el('div', { class: 'html-box' });
  const rahmen = el('iframe', { class: 'html-mail', title: 'Inhalt der Mail', sandbox: 'allow-popups allow-popups-to-escape-sandbox', referrerpolicy: 'no-referrer', loading: 'lazy' });
  rahmen.src = `postmail://mail/${n.id}`;
  const leiste = el('div', { class: 'html-leiste' });
  api.fremdbilder(n.id).then((z) => {
    if (!z) return;
    leiste.append(el('span', { text: `${z} Bild${z === 1 ? '' : 'er'} aus dem Internet blockiert, damit der Absender nicht sieht, wann du die Mail öffnest.` }),
      el('button', { type: 'button', class: 'knopf leise klein', text: 'Bilder anzeigen', onclick: (e) => { rahmen.src = `postmail://mail/${n.id}?bilder=1`; e.target.closest('.html-leiste').remove(); } }));
  });
  const nurText = el('button', { type: 'button', class: 'knopf leise klein', text: 'Nur Text', onclick: () => box.replaceWith(el('div', { class: 'inhalt', text: n.text || textAusHtml(n.html) || '' })) });
  box.append(leiste, rahmen, el('div', { class: 'html-fuss' }, nurText));
  return box;
}

/* HTML nur in reinen Text umwandeln – kein HTML aus Mails gelangt in die Oberfläche (sichere Anzeige folgt in Schritt 2) */
function textAusHtml(html) {
  if (!html) return '';
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.querySelectorAll('script,style,head').forEach(x => x.remove());
  return (doc.body && doc.body.innerText || doc.body.textContent || '').replace(/\n{3,}/g, '\n\n').trim();
}

/* ---------- Abholen ---------- */
async function abholen() { await api.abholen(); }
function laser(an, farbe) { const l = $('#laser'); if (farbe) l.style.setProperty('--lf', farbe); l.classList.toggle('an', !!an); }
api.beimStart(() => { $('#abholen').classList.add('laeuft'); const t = $('#abholen .txt'); t.textContent = 'Hole …'; laser(true); });
/* Die Konten laufen gleichzeitig: gemeinsamer Stand über alle, die gerade etwas holen */
const holStand = new Map();
api.beimStart(() => holStand.clear());
api.beimFortschritt((f) => {
  laser(true, f.farbe); holStand.set(f.konto, f);
  const aktiv = [...holStand.values()].filter(x => x.gesamt && x.geholt < x.gesamt);
  $('#stand').textContent = aktiv.length ? aktiv.map(x => `${x.konto}: ${x.geholt} von ${x.gesamt}`).join(' · ') : 'Postfächer werden abgeholt …';
});
/* Neue Mails erscheinen, sobald sie da sind, auch mitten im Abholen */
if (api.beimNeuenMails) api.beimNeuenMails(async (d) => {
  await kontenLaden(); await listeLaden();
  if (d && d.fertig && d.eingang && d.neu) $('#stand').textContent = d.neu === 1 ? 'Eine neue Mail.' : `${d.neu} neue Mails.`;
});
api.beimEnde(async (erg) => {
  $('#abholen').classList.remove('laeuft'); $('#abholen .txt').textContent = 'Abholen'; laser(false);
  await kontenLaden(); await listeLaden();
  const neu = erg.reduce((s, e) => s + (e.neu || 0), 0);
  const fehler = erg.filter(e => e.fehler).map(e => `${e.konto}: ${e.fehler}`);
  $('#stand').textContent = (neu ? `${neu} neue Mails. ` : 'Nichts Neues. ') + (fehler.length ? fehler.join(' · ') : $('#stand').textContent);
});

/* ---------- Schreiben und Senden ---------- */
let swEntwurf = {};
function sigZeigen() {
  const k = zustand.konten.find(x => x.id === Number($('#sw-von').value));
  $('#sw-sig').textContent = k && k.signatur ? '-- \n' + k.signatur : '';
}
/* Senden zurückholen: Ein paar Sekunden lang ist die Mail noch hier. Erst danach geht sie wirklich an den Server. */
let swWartet = null;
function versandMitFrist(entwurf) {
  const sek = window.rueckholzeit ? window.rueckholzeit() : 0; if (!sek) return api.senden(entwurf);
  const { anhangIds, ...d } = entwurf; if (api.schreibsicherung) api.schreibsicherung({ ...d, anhaenge: (anhangIds || []).length, zeit: Date.now() }).catch(() => {});     /* falls das Programm in dieser Zeit zugeht */
  const box = $('#rueckholen'), rest = box.querySelector('.rh-rest'); let los, halt;
  const frist = new Promise((ja, nein) => { los = ja; halt = () => nein(Object.assign(new Error('Zurückgeholt. Die Mail ist nicht rausgegangen.'), { zurueckgeholt: true })); });
  const uhr = setTimeout(() => los(), sek * 1000);
  box.hidden = false; rest.getAnimations().forEach(a => a.cancel()); rest.animate([{ strokeDashoffset: 0 }, { strokeDashoffset: 100 }], { duration: sek * 1000, fill: 'forwards' });
  $('#sg-ansage').textContent = `Die Mail geht in ${sek} Sekunden raus. Mit Escape holst du sie zurück.`;
  const fertig = () => { clearTimeout(uhr); box.hidden = true; swWartet = null; };
  const versand = frist.then(() => { fertig(); return api.senden(entwurf); }, (e) => { fertig(); throw e; });
  swWartet = versand; versand.jetzt = () => los(); versand.zurueck = () => halt(); return versand;
}
$('#rh-zurueck').addEventListener('click', () => { if (swWartet) swWartet.zurueck(); });
$('#rh-jetzt').addEventListener('click', () => { if (swWartet) swWartet.jetzt(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && swWartet && !document.querySelector('dialog[open]')) { e.preventDefault(); e.stopPropagation(); swWartet.zurueck(); } }, true);

function schreibenOeffnen(e = {}) {
  if (swWartet) swWartet.jetzt();     /* wer schon die nächste schreibt, will die letzte nicht mehr zurück */
  if (!zustand.konten.length) { alert('Bitte zuerst ein Konto anlegen.'); return; }
  swEntwurf = { ...e }; const f = $('#sw-form'); f.reset(); bccZeigen(!!e.bcc);
  const sel = $('#sw-von'); sel.replaceChildren(...zustand.konten.map(k => el('option', { value: k.id, text: `${k.name} · ${k.adresse}` })));
  sel.value = String(e.kontoId || zustand.kontoId || zustand.konten[0].id);
  f.an.value = e.an || ''; f.cc.value = e.cc || ''; f.bcc.value = e.bcc || ''; f.betreff.value = e.betreff || ''; f.text.value = e.text || '';
  if (window.swEditor) { if (e.html) window.swEditor.ladenHtml(e.html); else window.swEditor.laden(e.text || ''); }
  $('#sw-titel').textContent = e.inReplyTo ? 'Antworten' : 'Neue Mail';
  $('#sw-meldung').textContent = ''; $('#sw-meldung').className = 'meldung';
  sigZeigen(); senderKnopf();
  $('#schreiben').showModal(); swStand = swBild(); /* erst jetzt messen: im geschlossenen Fenster kennt der Text keine Zeilenumbrüche */ if (e.anhaengeVon) anhaengeHolen(e.anhaengeVon);
  if (e.an) { const ed = $('#sw-editor'); ed.focus(); const r = document.createRange(); r.setStart(ed, 0); r.collapse(true); const s = getSelection(); s.removeAllRanges(); s.addRange(r); } else f.an.focus();
}
function senderKnopf() {
  const an = $('#sw-form').an.value.split(/[,;]/)[0].trim();
  $('#sw-senden').textContent = an ? `Senden an ${an.replace(/<.*>/, '').trim() || an}` : 'Senden';
}
function zitat(n) {
  const wann = n.datum ? new Date(n.datum).toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' }) : '';
  const von = n.von_name || n.von_adresse || '';
  const text = (n.text || textAusHtml(n.html) || '').split('\n').slice(0, 200).map(z => '> ' + z).join('\n');
  return `\n\nAm ${wann} schrieb ${von}:\n${text}`;
}
function antworten(n, vorschlag = '') {
  const kontoId = n.wege && n.wege[0] && n.wege[0].konto_id;
  const betreff = /^(re|aw):/i.test(n.betreff || '') ? n.betreff : 'Re: ' + (n.betreff || '');
  schreibenOeffnen({ kontoId, an: n.von_name ? `${n.von_name} <${n.von_adresse}>` : n.von_adresse, betreff,
    text: (vorschlag || '') + zitat(n), inReplyTo: n.message_id && !String(n.message_id).startsWith('ohne-id:') ? String(n.kennung_echt || n.message_id).replace(/#pk-[0-9a-f]+$/, '') : undefined });
  if (!vorschlag) { const ta = $('#sw-form').text; ta.setSelectionRange(0, 0); }
}
window.postkontorAntworten = async (id, vorschlag) => { const n = await api.nachricht(id); if (n) antworten(n, vorschlag); };

$('#sw-von').addEventListener('change', sigZeigen);
$('#sw-form').an.addEventListener('input', senderKnopf);
/* ---------- Entwürfe: speichern, weiterschreiben, nichts verlieren ---------- */
let swStand = '', swGeholt = 0, swLauf = 0;
function swDaten() {
  const f = $('#sw-form'), inh = window.swEditor ? window.swEditor.inhalt() : { text: f.text.value, html: '', anhangIds: [] };
  return { kontoId: Number(f.kontoId.value), an: f.an.value, cc: f.cc.value, bcc: f.bcc.value, betreff: f.betreff.value, text: inh.text, html: inh.html, anhangIds: inh.anhangIds,
    dringend: f.dringend.checked, lesebestaetigung: f.lesebestaetigung.checked, inReplyTo: swEntwurf.inReplyTo, references: swEntwurf.inReplyTo, entwurfId: swEntwurf.entwurfId };
}
const swBild = () => JSON.stringify({ ...swDaten(), kontoId: 0 }), swGeaendert = () => swBild() !== swStand;
function bccZeigen(an) { $('#sw-bcc').hidden = !an; $('#sw-bcc-knopf').setAttribute('aria-expanded', String(an)); $('#sw-bcc-knopf').hidden = an; }
$('#sw-bcc-knopf').addEventListener('click', () => { bccZeigen(true); $('#sw-form').bcc.focus(); });
const swMelden = (t, art = '') => { const m = $('#sw-meldung'); m.textContent = t; m.className = 'meldung ' + art; };
/* Anhänge der ursprünglichen Mail mitnehmen. Bis sie da sind, bleibt „Senden“ zu, sonst ginge die Mail ohne sie raus. */
async function anhaengeHolen(id) {
  const lauf = ++swLauf, k = [$('#sw-senden'), $('#sw-entwurf')]; swGeholt++; k.forEach(b => { b.disabled = true; }); swMelden('Anhänge werden geholt …');
  try { const l = await api.anhaengeUebernehmen(id); if (lauf !== swLauf || !$('#schreiben').open) return; const vorher = swGeaendert(); window.swEditor.anhaengen(l); swStand = vorher ? swStand : swBild(); swMelden(''); }
  catch (e) { if (lauf === swLauf) swMelden('Die Anhänge ließen sich nicht holen und sind NICHT dabei: ' + sauberFehler(e), 'schlecht'); }
  finally { if (--swGeholt === 0) k.forEach(b => { b.disabled = false; }); }
}
async function entwurfSpeichern() {
  const k = $('#sw-entwurf'); k.disabled = true; swMelden('Entwurf wird gespeichert …');
  try { await api.entwurf(swDaten()); swLauf++; $('#schreiben').close(); meldung('Gespeichert. Liegt in „Entwürfe“.'); await kontenLaden(); await listeLaden(); return true; }
  catch (e) { swMelden(sauberFehler(e), 'schlecht'); return false; } finally { if (!swGeholt) k.disabled = false; }
}
$('#sw-entwurf').addEventListener('click', entwurfSpeichern);
$('#schreiben').addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); if (!$('#sw-entwurf').disabled) entwurfSpeichern(); } });
/* Schließen. Steht schon etwas da, wird gefragt. Ergebnis: true = zu, false = es wird weitergeschrieben */
async function schreibenSchliessen() {
  if (!$('#schreiben').open) return true;
  if (swGeaendert()) {
    const d = $('#sw-frage'); d.returnValue = 'weiter'; d.showModal(); await new Promise(f => d.addEventListener('close', f, { once: true }));
    if (d.returnValue === 'entwurf') return entwurfSpeichern(); if (d.returnValue !== 'weg') return false;
  }
  swLauf++; $('#schreiben').close(); if (api.schreibsicherung) api.schreibsicherung(null).catch(() => {}); return true;
}
$('#sw-abbrechen').addEventListener('click', schreibenSchliessen);
/* Esc schließt das Schreibfenster nicht mehr aus Versehen: Bei angefangenem Text erst nachfragen */
$('#schreiben').addEventListener('cancel', (ev) => { if (ev.target !== $('#schreiben')) return; ev.preventDefault(); schreibenSchliessen(); });
$('#sw-frage').addEventListener('cancel', () => { $('#sw-frage').returnValue = 'weiter'; });
/* Alle acht Sekunden eine Sicherung auf diesem Rechner, damit nach einem Absturz nichts weg ist */
let swGesichert = '';
setInterval(() => { if (!api.schreibsicherung || !$('#schreiben').open || !swGeaendert()) return; const b = swBild(); if (b === swGesichert) return; swGesichert = b; const { anhangIds, ...d } = swDaten(); api.schreibsicherung({ ...d, anhaenge: anhangIds.length, zeit: Date.now() }).catch(() => {}); }, 8000);
async function schreibsicherungAnbieten() {
  const d = api.schreibsicherung && await api.schreibsicherung().catch(() => null); if (!d || !zustand.konten.some(k => k.id === d.kontoId)) return;
  schreibenOeffnen(d); swStand = ''; $('#sw-titel').textContent = 'Angefangene Mail wiederhergestellt'; swMelden(d.anhaenge ? 'Beim letzten Mal wurde sie nicht zu Ende geschrieben. Bitte die Anhänge neu hinzufügen.' : 'Beim letzten Mal wurde sie nicht zu Ende geschrieben.', 'hinweis');
}
$('#sw-form').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  if ($('#sw-senden').disabled) return; const entwurf = swDaten();
  $('#sw-senden').disabled = true;
  $('#schreiben').close(); $('#stand').textContent = 'Wird gesendet …';
  if (window.postweg) window.postweg.melde('senden', true);
  const versand = versandMitFrist(entwurf);
  const [erg] = await Promise.allSettled([versand, window.postflug({ senden: versand })]);
  if (window.postweg) window.postweg.melde('senden', false);
  $('#sw-senden').disabled = false;
  if (erg.status === 'fulfilled') {
    $('#stand').textContent = `Gesendet an ${erg.value.an}` + (erg.value.sichtbar ? ' · liegt in „Gesendet“.' : '.');
    meldung(`Gesendet an ${erg.value.an}` + (erg.value.sichtbar ? '. Liegt in „Gesendet“.' : '.'));
    $('#sg-ansage').textContent = 'Mail gesendet.';
    if (erg.value.abgelehnt && erg.value.abgelehnt.length) { meldung('Nicht angenommen: ' + erg.value.abgelehnt.join(', ') + '. Steht links unter „Nicht angekommen“.', 'schlecht'); if (window.unzAktualisieren) window.unzAktualisieren(); }
  } else {
    const geholt = !!(erg.reason && erg.reason.zurueckgeholt); if (geholt) $('#stand').textContent = 'Zurückgeholt, nichts gesendet.';
    if ($('#schreiben').open) return meldung('Eine Mail ging nicht raus: ' + sauberFehler(erg.reason), 'schlecht');
    $('#schreiben').showModal();
    const m = $('#sw-meldung'); m.textContent = String(erg.reason && erg.reason.message || erg.reason).replace(/^Error invoking remote method '[^']+': (Error: )?/, ''); m.className = 'meldung ' + (geholt ? 'gut' : 'schlecht'); if (geholt) $('#sg-ansage').textContent = m.textContent;
  }
});
$('#neu').addEventListener('click', () => schreibenOeffnen({}));

/* Tresor vor „Für Kontor“ und an der Sperre: window.tresorOeffnen aus kontor-teile.js, derselbe wie in Kontor */
/* Gemerkte Spam-Absender ansehen und wieder vergessen */
async function absenderZeigen() {
  const ul = $('#ab-liste'); const liste = await api.absender({ art: 'liste' });
  ul.replaceChildren(...(liste.length ? liste.map(a => el('li', {}, el('span', { text: a.adresse }),
    el('small', { text: 'seit ' + new Date(a.seit).toLocaleDateString('de-DE') }),
    el('button', { type: 'button', class: 'knopf leise klein', text: 'Vergessen', onclick: async () => { await api.absender({ art: 'vergessen', adresse: a.adresse }); absenderZeigen(); } })))
    : [el('li', { class: 'leer', text: 'Noch keine. Wenn du eine Mail als Spam markierst, merkt sich Postkontor den Absender.' })]));
}
$('#lk-absender').addEventListener('click', async () => { $('#lk-menue').hidden = true; await absenderZeigen(); $('#absender-dialog').showModal(); });
/* Mistral sichtbar machen: orange Lesekante an der Mail, die sie gerade liest, und ein Zeichen an allem, was sie umgelegt hat */
if (api.beimSortierStand) api.beimSortierStand((s) => {
  document.querySelectorAll('.mail.mistral-liest').forEach(x => x.classList.remove('mistral-liest'));
  if (s && s.laeuft && s.aktuell) document.querySelector(`.mail[data-id="${s.aktuell}"]`)?.classList.add('mistral-liest');
});
/* Jede fertig gelesene Mail bekommt ihr M sofort, ohne die Liste neu zu bauen */
if (api.beimDurchsicht) api.beimDurchsicht((d) => { const li = document.querySelector(`#mails .mail[data-id="${d.id}"]`); if (!li) return; li.querySelector('.mi-zeile')?.remove(); li.classList.remove('ki-wichtig', 'ki-dringend'); if (d.wichtig) li.classList.add('ki-' + d.wichtig); li.querySelector('.betreff')?.after(mistralZeile({ ki_satz: d.satz, ki_art: d.art, ki_wichtig: d.wichtig, ki_grund: d.grund })); });
if (api.beimSortieren) api.beimSortieren((d) => { meldung(`Mistral hat ${d.gelesen} Mail${d.gelesen === 1 ? '' : 's'} gelesen` + (d.wichtig ? `, ${d.wichtig} davon ${d.wichtig === 1 ? 'ist' : 'sind'} wichtig` : '') + (d.geschaeftlich ? `, ${d.geschaeftlich} ins Geschäftliche gelegt` : '') + '.'); listeLaden(); kontenLaden(); });
if (api.beimGerettet) api.beimGerettet((d) => { meldung(`${d.anzahl} wichtige Mail${d.anzahl === 1 ? '' : 's'} lag${d.anzahl === 1 ? '' : 'en'} im Spam und ${d.anzahl === 1 ? 'ist' : 'sind'} jetzt rot im Posteingang.`); kontenLaden(); listeLaden(); });
api.beimAussortieren((d) => { meldung(`${d.anzahl} Mail${d.anzahl === 1 ? '' : 's'} von gemerkten Spam-Absendern in den Spam-Ordner gelegt.`); kontenLaden(); listeLaden(); });
$('#lokal-lampe').addEventListener('click', () => $('#lokal').click());
$('#lk-tresor').addEventListener('click', () => { $('#lk-menue').hidden = true; window.tresorOeffnen({ aendern: true }); });

/* ---------- Häuschen: mit einem Klick zurück zur Startansicht, von überall ---------- */
function amStart() { return zustand.bereich === 'alle' && zustand.sicht === 'eingang' && !zustand.filter && !zustand.kontoId && !zustand.ordner && !zustand.suche && !zustand.gewaehlt && !document.querySelector('dialog[open]') && $('#lk-menue').hidden; }
function hausStand() { $('#haus').hidden = amStart(); }
async function nachHause() {
  if (!await schreibenSchliessen()) return;
  document.querySelectorAll('dialog[open]').forEach(d => d.close());
  if (window.labelsSchliessen) window.labelsSchliessen();
  $('#lk-menue').hidden = true; $('#lokal').setAttribute('aria-expanded', 'false');
  ki.abbrechen();
  zustand.bereich = 'alle'; zustand.sicht = 'eingang'; filterSetzen(''); zustand.kontoId = null; zustand.ordner = null; zustand.suche = ''; zustand.gewaehlt = null;
  $('#suche').value = '';
  document.querySelectorAll('.bereiche button').forEach(x => x.setAttribute('aria-selected', String(x.dataset.bereich === 'alle')));
  $('#lesen').replaceChildren();
  await kontenLaden(); await listeLaden();
  $('#mails').scrollTop = 0;
  hausStand(); $('#neu').focus();
}
document.addEventListener('click', (e) => { const h = e.target.closest('[data-haus]'); if (h) { e.preventDefault(); nachHause(); } });
document.addEventListener('keydown', (e) => {
  if (e.altKey && e.key === 'Home') { e.preventDefault(); nachHause(); }
  else if (e.key === 'F9') { e.preventDefault(); $('#abholen').click(); }
  else if (e.key === 'Delete' && zustand.gewaehlt && !document.querySelector('dialog[open]') && !e.target.closest('input, textarea, select, [contenteditable]')) {
    e.preventDefault(); document.querySelector('#lesen [data-kurz="loeschen"]')?.click(); }
  else if ((e.ctrlKey || e.metaKey) && !e.altKey && !document.querySelector('dialog[open]') && /^[rfe]$/i.test(e.key)) {
    if (e.key.toLowerCase() === 'e') { e.preventDefault(); document.querySelector('#lesen [data-kurz="fertig"]')?.click(); return; }
    const f = e.key.toLowerCase() === 'f';
    if (f && !e.shiftKey) { e.preventDefault(); $('#suche').focus(); $('#suche').select(); return; }
    const ziel = f ? '[data-kurz="weiter"]' : e.shiftKey ? '[data-kurz="alle"]' : '.wz-antworten';
    e.preventDefault(); (document.querySelector('#lesen ' + ziel) || (e.shiftKey && !f ? document.querySelector('#lesen .wz-antworten') : null))?.click(); }
  else if ((e.ctrlKey || e.metaKey) && !e.shiftKey && (e.key === 'n' || e.key === 'N') && !document.querySelector('dialog[open]')) { e.preventDefault(); schreibenOeffnen({}); }
});
setInterval(hausStand, 400);

/* ---------- Konto-Dialog ---------- */
let farbe = FARBEN[0], bearbeitet = null, farbeVonHand = false;
/* Feste Farben: Geschäftlich lila, Rechnungen goldgelb, privat (Gmail) grün – gelten auch für die Laserlinie beim Abholen */
const FARBE_GESCHAEFT = '#8b5cf6', FARBE_RECHNUNG = '#f2c94c', FARBE_PRIVAT = '#34d399';
function farbeFuer(adresse, bereich) {
  const a = String(adresse || '').toLowerCase();
  if (/^rechnung/.test(a)) return FARBE_RECHNUNG;
  if (/@(gmail|googlemail)\./.test(a) || bereich === 'privat') return FARBE_PRIVAT;
  return FARBE_GESCHAEFT;
}
function farbeVorschlagen() {
  if (bearbeitet || farbeVonHand) return;
  const f = $('#konto-form');
  const bereich = /@(gmail|googlemail)\./i.test(f.adresse.value) ? 'privat' : f.bereich.value;
  if (bereich !== f.bereich.value) f.bereich.value = bereich;
  farbe = farbeFuer(f.adresse.value, bereich); farbwahl();
}
function farbwahl() {
  const box = $('#farbwahl'); box.replaceChildren();
  for (const f of FARBEN) box.append(el('button', { type: 'button', style: `background:${f}`, 'aria-label': 'Farbe ' + f, 'aria-pressed': f === farbe ? 'true' : 'false', onclick: () => { farbe = f; farbeVonHand = true; farbwahl(); } }));
}
function vorlageSetzen(name) {
  const f = $('#konto-form'), v = zustand.vorlagen[name];
  $('#kd-hinweis').textContent = v && v.hinweis || '';
  if (v) { f.imap_host.value = v.imap_host; f.imap_port.value = v.imap_port; }
}
function formDaten() {
  const f = $('#konto-form'), v = zustand.vorlagen[f.vorlage.value] || {};
  return { id: bearbeitet && bearbeitet.id, name: f.name.value, adresse: f.adresse.value.trim(), benutzer: f.benutzer.value.trim() || f.adresse.value.trim(),
    passwort: f.passwort.value, imap_host: f.imap_host.value.trim(), imap_port: Number(f.imap_port.value) || 993,
    smtp_host: f.smtp_host.value.trim() || v.smtp_host || null, smtp_port: v.smtp_port || (bearbeitet && bearbeitet.smtp_port) || 465, bereich: f.bereich.value, farbe,
    signatur: f.signatur.value, absendername: f.absendername.value.trim() };
}
function kontoDialog(k = null) {
  bearbeitet = k; const f = $('#konto-form'); f.reset();
  $('#kd-titel').textContent = k ? 'Konto bearbeiten' : 'Konto hinzufügen';
  $('#kd-loeschen').hidden = !k; $('#kd-meldung').textContent = ''; $('#kd-meldung').className = 'meldung';
  farbeVonHand = false;
  farbe = k ? k.farbe : FARBE_GESCHAEFT;
  if (k) {
    f.vorlage.value = /ionos/.test(k.imap_host) ? 'ionos' : /gmail/.test(k.imap_host) ? 'gmail' : 'andere';
    f.name.value = k.name; f.adresse.value = k.adresse; f.benutzer.value = k.benutzer; f.imap_host.value = k.imap_host; f.imap_port.value = k.imap_port;
    f.bereich.value = k.bereich; f.passwort.placeholder = k.hat_passwort ? 'unverändert lassen' : '';
    f.signatur.value = k.signatur || ''; f.absendername.value = k.absendername || ''; f.smtp_host.value = k.smtp_host || '';
  } else vorlageSetzen('ionos');
  farbwahl(); $('#konto-dialog').showModal();
}
function kdMeldung(t, gut) { const m = $('#kd-meldung'); m.textContent = t; m.className = 'meldung ' + (gut ? 'gut' : 'schlecht'); }
$('#konto-form').vorlage.addEventListener('change', (e) => { vorlageSetzen(e.target.value); if (e.target.value === 'gmail') { $('#konto-form').bereich.value = 'privat'; } farbeVorschlagen(); });
$('#konto-form').adresse.addEventListener('input', farbeVorschlagen);
$('#konto-form').querySelectorAll('input[name=bereich]').forEach(r => r.addEventListener('change', farbeVorschlagen));
$('#konto-neu').addEventListener('click', () => kontoDialog());
$('#kd-abbrechen').addEventListener('click', () => $('#konto-dialog').close());
$('#kd-testen').addEventListener('click', async () => {
  kdMeldung('Teste Verbindung …', true);
  try { const r = await api.kontoTesten(formDaten()); r.ok ? kdMeldung(`Verbindung klappt. ${r.mails} Mails im Posteingang, ${r.ungelesen} ungelesen.`, true) : kdMeldung(r.fehler, false); }
  catch (e) { kdMeldung(String(e.message || e).replace(/^Error invoking remote method '[^']+': (Error: )?/, ''), false); }
});
$('#konto-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  try { await api.kontoSpeichern(formDaten()); $('#konto-dialog').close(); await kontenLaden(); await listeLaden(); }
  catch (x) { kdMeldung(String(x.message || x).replace(/^Error invoking remote method '[^']+': (Error: )?/, ''), false); }
});
$('#kd-loeschen').addEventListener('click', async () => {
  if (!bearbeitet || !confirm(`Konto „${bearbeitet.name}“ aus Postkontor entfernen? Die Mails auf dem Server bleiben erhalten.`)) return;
  await api.kontoLoeschen(bearbeitet.id); zustand.kontoId = null; $('#konto-dialog').close(); await kontenLaden(); await listeLaden();
});

/* ---------- Bereiche, Suche ---------- */
document.querySelectorAll('.bereiche button').forEach(b => b.addEventListener('click', async () => {
  document.querySelectorAll('.bereiche button').forEach(x => x.setAttribute('aria-selected', String(x === b)));
  zustand.bereich = b.dataset.bereich; zustand.kontoId = null; $('#mails').scrollTop = 0; await Promise.all([kontenLaden(), listeLaden()]);
}));
let suchTimer; $('#suche').addEventListener('input', (e) => { clearTimeout(suchTimer); suchTimer = setTimeout(() => { zustand.suche = e.target.value; listeLaden(); }, 260); });
/* Alle, nur ungelesene oder nur Mails mit Anhang */
function filterSetzen(f) { zustand.filter = f; document.querySelectorAll('#filter button').forEach(b => b.setAttribute('aria-checked', String(b.dataset.filter === f))); }
document.querySelectorAll('#filter button').forEach(b => b.addEventListener('click', () => { filterSetzen(b.dataset.filter); $('#mails').scrollTop = 0; listeLaden(); }));
$('#abholen').addEventListener('click', abholen);

/* ---------- Lokal gespeichert ---------- */
function kurzOrt(o) {
  const m = String(o).match(/^([A-Za-z]:)/);
  return m ? 'auf ' + m[1].toUpperCase() : 'hier';
}
async function lokalZeigen() {
  const s = await api.ordner();
  $('#lk-ort').textContent = kurzOrt(s.ordner);
  $('#lokal').title = 'Deine Mails liegen auf diesem Rechner:\n' + s.ordner + '\n\nKlicken: Ordner öffnen oder Speicherort ändern.';
}
function menue(auf) { $('#lk-menue').hidden = !auf; $('#lokal').setAttribute('aria-expanded', String(auf)); if (auf) $('#lk-oeffnen').focus(); }
$('#lokal').addEventListener('click', (e) => { e.stopPropagation(); menue($('#lk-menue').hidden); });
document.addEventListener('click', (e) => { if (!$('#lk-menue').hidden && !e.target.closest('#lk-menue')) menue(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#lk-menue').hidden) { menue(false); $('#lokal').focus(); } });
$('#lk-kontor').addEventListener('click', async () => {
  menue(false);
  const jetzt = await api.kontorVerbindung();
  const adresse = prompt('Adresse deines Kontor-Servers (beginnt mit https://). Leer lassen = Verbindung entfernen.', jetzt ? jetzt.adresse : 'https://');
  if (adresse === null) return;
  let schluessel = '';
  if (adresse.trim()) { schluessel = prompt('Zugangsschlüssel für Postkontor (wird verschlüsselt gespeichert). Leer lassen = bisherigen behalten.', ''); if (schluessel === null) return; }
  try { const r = await api.kontorVerbindung({ adresse: adresse.trim(), schluessel }); $('#stand').textContent = r ? 'Verbindung zu Kontor gespeichert.' : 'Verbindung zu Kontor entfernt.'; }
  catch (e) { $('#stand').textContent = String(e.message || e).replace(/^Error invoking remote method '[^']+': (Error: )?/, ''); }
});
$('#lk-oeffnen').addEventListener('click', () => { menue(false); api.ordnerOeffnen(); });
$('#lk-aendern').addEventListener('click', async () => {
  menue(false);
  try {
    const r = await api.ordnerWaehlen();
    if (!r) return;
    await lokalZeigen(); await kontenLaden(); await listeLaden();
    $('#stand').textContent = r.unveraendert ? 'Das ist schon der Speicherort.' : r.kopiert ? `Umgezogen: ${r.mails} Mails. Der alte Ordner bleibt als Sicherheitskopie liegen.` : `Vorhandene Daten übernommen: ${r.mails} Mails.`;
  } catch (e) { $('#stand').textContent = String(e.message || e).replace(/^Error invoking remote method '[^']+': (Error: )?/, ''); }
});
if (api.beimOrdnerNeu) api.beimOrdnerNeu(async (r) => {
  if (r && r.fehler) { $('#lokal').classList.add('hinweis-an'); $('#stand').textContent = 'Umzug nach D nicht möglich: ' + r.fehler; return; }
  await lokalZeigen(); await kontenLaden(); await listeLaden();
  $('#stand').textContent = r.kopiert ? `Automatisch umgezogen: ${r.mails} Mails liegen jetzt auf D.` : `Vorhandene Daten übernommen: ${r.mails} Mails.`;
});

const ki = window.KiOberflaeche(api, el, $);
await ki.aktualisieren();
setInterval(() => ki.aktualisieren().catch(() => {}), 30000);
/* Brücke für Adressbuch und Labels (eigene Dateien) */
window.pk = { api, el, S, zustand, meldung, oeffnen, kontoDialog, textAusHtml, nachHause, schreibenOeffnen, kontenLaden, listeLaden, ORDNER_BILD,
  ordnerOeffnen: async (kontoId, pfad, name) => { zustand.ordner = { kontoId, pfad, name }; zustand.kontoId = null; zustand.gewaehlt = null; zustand.offen.add(kontoId); $('#lesen').replaceChildren(); await kontenLaden(); await listeLaden(); } };
zustand.vorlagen = await api.vorlagen();
await lokalZeigen();
await kontenLaden(); await listeLaden();
if (api.beimZeigen) api.beimZeigen((id) => { if (!document.querySelector('dialog[open]')) oeffnen(id); });
setTimeout(() => { if (!document.querySelector('dialog[open]') && !document.body.classList.contains('gesperrt')) schreibsicherungAnbieten(); }, 1200);
})();

/* Ruhe: Ist Postkontor nicht im Vordergrund oder rührt sich eine Minute niemand, halten die Zierbewegungen an
   (Laserkanten, Regen, Zahnräder). Das schont Prozessor und Grafikkarte. Bei der ersten Bewegung läuft alles weiter. */
{
  let zuletztDa = Date.now();
  /* Nur endlose Bewegungen anhalten. Einblendungen (Menüs, Fenster) und alles, was laufende Arbeit zeigt, bleiben unberührt. */
  const ARBEIT = '.arbeitet, .laeuft, .laser.an, .ki-denkt, .zahnrad-lader, .aktiv, .jet-bahn, .sperrbild';
  let angehalten = [];
  const ruhe = () => {
    const r = !document.hasFocus() || Date.now() - zuletztDa > 60000; document.body.classList.toggle('ruht', r);
    if (r) for (const a of document.getAnimations()) { const e = a.effect; if (a.playState === 'running' && e && e.getTiming().iterations === Infinity && e.target && !e.target.closest(ARBEIT)) { a.pause(); angehalten.push(a); } }
    if (!r && angehalten.length) { angehalten.forEach(a => { try { if (a.playState === 'paused') a.play(); } catch {} }); angehalten = []; }
  };
  const da = () => { zuletztDa = Date.now(); if (document.body.classList.contains('ruht')) ruhe(); };
  for (const e of ['pointermove', 'pointerdown', 'keydown', 'wheel']) addEventListener(e, da, { passive: true, capture: true });
  addEventListener('focus', () => { zuletztDa = Date.now(); ruhe(); }); addEventListener('blur', ruhe); setInterval(ruhe, 5000);
}
