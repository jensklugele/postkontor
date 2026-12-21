/* Postkontor – Oberfläche. Alle Inhalte aus Mails werden als Text eingesetzt (textContent), nie als HTML. */
(async () => {
const api = window.post || window.vorfuehrung();

const FARBEN = ['#8b5cf6', '#f2c94c', '#34d399', '#60a5fa', '#f472b6', '#fb923c', '#f87171', '#a3e635'];
const $ = (s) => document.querySelector(s);
const zustand = { bereich: 'alle', kontoId: null, suche: '', gewaehlt: null, konten: [], vorlagen: {} };

function el(tag, attr = {}, ...kinder) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attr)) {
    if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v; else if (k === 'style') e.style.cssText = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (v !== false && v != null) e.setAttribute(k, v);
  }
  for (const k of kinder) if (k != null) e.append(k);
  return e;
}

const heute = new Date();
function zeit(d) {
  if (!d) return '';
  const t = new Date(d);
  if (t.toDateString() === heute.toDateString()) return t.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
  const gestern = new Date(heute); gestern.setDate(heute.getDate() - 1);
  if (t.toDateString() === gestern.toDateString()) return 'Gestern';
  return t.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: t.getFullYear() === heute.getFullYear() ? undefined : '2-digit' });
}

/* ---------- Konten ---------- */
async function kontenLaden() {
  zustand.konten = await api.konten();
  const nav = $('#konten'); nav.replaceChildren();
  const sichtbar = zustand.konten.filter(k => zustand.bereich === 'alle' || k.bereich === zustand.bereich);
  for (const k of sichtbar) {
    const b = el('div', { class: 'konto', role: 'button', tabindex: 0, title: 'Klicken: nur dieses Konto · Doppelklick: bearbeiten', 'aria-current': zustand.kontoId === k.id ? 'true' : 'false', style: `color:${k.farbe}` },
      el('span', { class: 'punkt', 'aria-hidden': 'true' }),
      el('span', { style: 'color:var(--text);min-width:0' }, el('span', { class: 'n', text: k.name }), el('br'), el('span', { class: 'a', text: k.adresse })),
      el('span', { class: 'zahl', text: k.ungelesen ? String(k.ungelesen) : '', 'aria-label': k.ungelesen ? k.ungelesen + ' ungelesen' : false }));
    const waehlen = () => { zustand.kontoId = zustand.kontoId === k.id ? null : k.id; zustand.gewaehlt = null; kontenLaden(); listeLaden(); };
    b.addEventListener('click', waehlen);
    b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); waehlen(); } });
    b.addEventListener('dblclick', (e) => { e.stopPropagation(); kontoDialog(k); });
    nav.append(b);
  }
  if (!zustand.konten.length) nav.append(el('p', { class: 'klein', style: 'padding:8px', text: 'Noch kein Konto. Lege unten dein erstes Postfach an.' }));
}

/* ---------- Liste ---------- */
async function listeLaden() {
  const liste = await api.liste({ bereich: zustand.bereich, kontoId: zustand.kontoId, suche: zustand.suche });
  const ol = $('#mails'); ol.replaceChildren();
  for (const m of liste) {
    const li = el('li', { class: 'mail' + (m.gelesen ? '' : ' neu'), tabindex: 0, role: 'option', 'aria-selected': zustand.gewaehlt === m.id ? 'true' : 'false', style: `--farbe:${m.farbe}`, title: m.konto },
      el('span', { class: 'von', text: m.von_name || m.von_adresse || 'Unbekannt' }),
      el('span', { class: 'zeit', text: zeit(m.datum) }),
      el('span', { class: 'betreff' }, document.createTextNode(m.betreff || '(ohne Betreff)'), m.hat_anhang ? el('span', { class: 'clip', 'aria-label': 'mit Anhang', text: '📎' }) : null));
    li.addEventListener('click', () => oeffnen(m.id));
    li.addEventListener('keydown', (e) => { if (e.key === 'Enter') oeffnen(m.id); });
    ol.append(li);
  }
  if (!liste.length) ol.append(el('li', { class: 'nix', text: zustand.suche ? 'Nichts gefunden.' : 'Keine Mails. Auf „Abholen“ klicken.' }));
  const z = await api.zahlen();
  $('#stand').textContent = `${liste.length} Mails · ${z.ungelesen} ungelesen` + (z.doppelt > 0 ? ` · ${z.doppelt} doppelte ausgeblendet` : '');
}

/* ---------- Lesen ---------- */
async function oeffnen(id) {
  if (zustand.gewaehlt !== id) ki.abbrechen();
  zustand.gewaehlt = id;
  const n = await api.nachricht(id);
  const ziel = $('#lesen'); ziel.replaceChildren();
  if (!n) return;
  const wege = el('div', { class: 'wege' }, ...(n.wege || []).map(w => el('span', { class: 'weg', style: `color:${w.farbe};border-color:${w.farbe}`, text: w.konto })));
  ziel.append(...[
    el('h1', { text: n.betreff || '(ohne Betreff)' }),
    el('div', { class: 'kopfdaten' },
      el('span', { text: 'Von' }), el('span', {}, el('b', { text: n.von_name || '' }), document.createTextNode(n.von_adresse ? `  <${n.von_adresse}>` : '')),
      el('span', { text: 'An' }), el('span', { text: n.an || '' }),
      ...(n.cc ? [el('span', { text: 'Kopie' }), el('span', { text: n.cc })] : []),
      el('span', { text: 'Datum' }), el('span', { text: n.datum ? new Date(n.datum).toLocaleString('de-DE', { dateStyle: 'full', timeStyle: 'short' }) : '' })),
    wege,
    (n.anhaenge && n.anhaenge.length) ? el('div', { class: 'anhaenge' }, ...n.anhaenge.map(a => el('span', { class: 'anhang', text: '📎 ' + a.name }))) : null,
    el('div', { class: 'aktionen' }, el('button', { class: 'knopf leise', text: 'Als ungelesen markieren', onclick: async () => { await api.ungelesen(id); zustand.gewaehlt = null; ziel.replaceChildren(); await kontenLaden(); await listeLaden(); } })),
    ki.leiste(id, ziel),
    el('div', { class: 'inhalt', text: n.text || textAusHtml(n.html) || '' })].filter(Boolean));
  await kontenLaden(); await listeLaden();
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
api.beimStart(() => { $('#abholen').classList.add('laeuft'); $('#abholen .txt').textContent = 'Hole …'; laser(true); });
api.beimFortschritt((f) => { laser(true, f.farbe); $('#stand').textContent = f.gesamt ? `${f.konto}: ${f.geholt} von ${f.gesamt}` : `${f.konto}: wird abgeholt …`; });
api.beimEnde(async (erg) => {
  $('#abholen').classList.remove('laeuft'); $('#abholen .txt').textContent = 'Abholen'; laser(false);
  await kontenLaden(); await listeLaden();
  const neu = erg.reduce((s, e) => s + (e.neu || 0), 0);
  const fehler = erg.filter(e => e.fehler).map(e => `${e.konto}: ${e.fehler}`);
  $('#stand').textContent = (neu ? `${neu} neue Mails. ` : 'Nichts Neues. ') + (fehler.length ? fehler.join(' · ') : $('#stand').textContent);
});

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
    smtp_host: v.smtp_host || null, smtp_port: v.smtp_port || 465, bereich: f.bereich.value, farbe };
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
  } else vorlageSetzen('ionos');
  farbwahl(); $('#konto-dialog').showModal();
}
function meldung(t, gut) { const m = $('#kd-meldung'); m.textContent = t; m.className = 'meldung ' + (gut ? 'gut' : 'schlecht'); }
$('#konto-form').vorlage.addEventListener('change', (e) => { vorlageSetzen(e.target.value); if (e.target.value === 'gmail') { $('#konto-form').bereich.value = 'privat'; } farbeVorschlagen(); });
$('#konto-form').adresse.addEventListener('input', farbeVorschlagen);
$('#konto-form').querySelectorAll('input[name=bereich]').forEach(r => r.addEventListener('change', farbeVorschlagen));
$('#konto-neu').addEventListener('click', () => kontoDialog());
$('#kd-abbrechen').addEventListener('click', () => $('#konto-dialog').close());
$('#kd-testen').addEventListener('click', async () => {
  meldung('Teste Verbindung …', true);
  try { const r = await api.kontoTesten(formDaten()); r.ok ? meldung(`Verbindung klappt. ${r.mails} Mails im Posteingang, ${r.ungelesen} ungelesen.`, true) : meldung(r.fehler, false); }
  catch (e) { meldung(String(e.message || e).replace(/^Error invoking remote method '[^']+': (Error: )?/, ''), false); }
});
$('#konto-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  try { await api.kontoSpeichern(formDaten()); $('#konto-dialog').close(); await kontenLaden(); await listeLaden(); }
  catch (x) { meldung(String(x.message || x).replace(/^Error invoking remote method '[^']+': (Error: )?/, ''), false); }
});
$('#kd-loeschen').addEventListener('click', async () => {
  if (!bearbeitet || !confirm(`Konto „${bearbeitet.name}“ aus Postkontor entfernen? Die Mails auf dem Server bleiben erhalten.`)) return;
  await api.kontoLoeschen(bearbeitet.id); zustand.kontoId = null; $('#konto-dialog').close(); await kontenLaden(); await listeLaden();
});

/* ---------- Bereiche, Suche ---------- */
document.querySelectorAll('.bereiche button').forEach(b => b.addEventListener('click', async () => {
  document.querySelectorAll('.bereiche button').forEach(x => x.setAttribute('aria-selected', String(x === b)));
  zustand.bereich = b.dataset.bereich; zustand.kontoId = null; await kontenLaden(); await listeLaden();
}));
let suchTimer; $('#suche').addEventListener('input', (e) => { clearTimeout(suchTimer); suchTimer = setTimeout(() => { zustand.suche = e.target.value; listeLaden(); }, 200); });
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
zustand.vorlagen = await api.vorlagen();
await lokalZeigen();
await kontenLaden(); await listeLaden();
})();
