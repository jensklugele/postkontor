'use strict';
/* Postkontor – lokale KI-Helfer (Mistral und Qwen) über Ollama auf diesem Rechner.
   Es geht nichts ins Internet: Ollama läuft auf 127.0.0.1, die Mail bleibt auf dem PC.
   Nur das einmalige Laden eines Modells holt Daten aus dem Netz (das Modell selbst, keine Mails). */

const BASIS = () => process.env.POSTKONTOR_KI_URL || 'http://127.0.0.1:11434';

const MODELLE = {
  mistral: { name: 'Mistral', modell: 'mistral-nemo', farbe: '#ff8205', herkunft: 'Mistral AI, Frankreich' },
  qwen: { name: 'Qwen', modell: 'qwen2.5:7b', farbe: '#7c6cff', herkunft: 'Alibaba Qwen, offenes Modell' }
};

function nurLokal(url) {
  const h = new URL(url).hostname;
  if (!['127.0.0.1', 'localhost', '::1', '[::1]'].includes(h)) throw new Error('Die KI darf nur auf diesem Rechner laufen.');
}

async function status() {
  try {
    nurLokal(BASIS());
    const r = await fetch(BASIS() + '/api/tags', { signal: AbortSignal.timeout(2500) });
    if (!r.ok) return { laeuft: false, modelle: {} };
    const namen = ((await r.json()).models || []).map(m => String(m.name || m.model || ''));
    const da = (m) => namen.some(n => n === m || n === m + ':latest' || n.startsWith(m + ':') && !m.includes(':'));
    return { laeuft: true, modelle: Object.fromEntries(Object.entries(MODELLE).map(([k, v]) => [k, da(v.modell)])) };
  } catch { return { laeuft: false, modelle: {} }; }
}

/* Zeilenweise JSON (so antwortet Ollama beim Streamen) */
async function* zeilen(antwort) {
  const dec = new TextDecoder(); let rest = '';
  for await (const stueck of antwort.body) {
    rest += dec.decode(stueck, { stream: true });
    let i; while ((i = rest.indexOf('\n')) >= 0) { const z = rest.slice(0, i).trim(); rest = rest.slice(i + 1); if (z) yield JSON.parse(z); }
  }
  if (rest.trim()) yield JSON.parse(rest.trim());
}

async function laden(schluessel, fortschritt = () => {}, signal) {
  const m = MODELLE[schluessel]; if (!m) throw new Error('Unbekanntes Modell');
  nurLokal(BASIS());
  const r = await fetch(BASIS() + '/api/pull', { method: 'POST', body: JSON.stringify({ model: m.modell, stream: true }), signal });
  if (!r.ok) throw new Error('Laden fehlgeschlagen (' + r.status + ')');
  for await (const z of zeilen(r)) {
    if (z.error) throw new Error(z.error);
    fortschritt({ text: z.status || '', prozent: z.total ? Math.round((z.completed || 0) / z.total * 100) : null });
  }
  return true;
}

const REGELN = `Regeln für Antworten:
- Schreibe auf Deutsch, kurz, klar und praktisch, wie ein freundlicher Handwerksmeister.
- Übernimm den Ton des Absenders: Schreibt er „Hallo …“, antworte locker mit „Hallo …“; schreibt er förmlich („Sehr geehrter …“), antworte förmlich.
- Beginne NIE mit Dankesfloskeln wie „Vielen Dank für Ihre Nachricht“.
- Keine Gedankenstriche (–, —), keine Aufzählungszeichen, keine Emojis.
- Erfinde nichts: keine Termine, Preise oder Zusagen, die nicht in der Mail stehen. Wo etwas fehlt, setze einen Platzhalter in eckigen Klammern, z. B. [Datum].
- Keine Signatur und keinen Namen am Ende, die Signatur fügt das Programm selbst an. Nur ein kurzer Gruß wie „Viele Grüße“.`;

function nachrichten(mail, profil) {
  const text = String(mail.text || '').slice(0, 7000);
  const system = `Du bist der Schreibhelfer in einem Mailprogramm. Du hilfst diesem Menschen, seine Mails schnell zu beantworten.

Über den Menschen, für den du schreibst:
${(profil || 'Keine Angaben hinterlegt.').trim()}

${REGELN}

Antworte genau in diesem Aufbau:
Kurz: <ein Satz, worum es geht und was zu tun ist>
Antwort:
<fertiger Antwortvorschlag>`;
  const user = `Diese Mail ist angekommen:
Von: ${mail.von_name || ''} <${mail.von_adresse || ''}>
Betreff: ${mail.betreff || ''}
Datum: ${mail.datum ? new Date(mail.datum).toLocaleString('de-DE') : ''}

${text}`;
  return [{ role: 'system', content: system }, { role: 'user', content: user }];
}

/* Antwortvorschlag schreiben lassen; jeder neue Textteil kommt über teil(text) */
async function vorschlag(schluessel, mail, profil, teil = () => {}, signal) {
  const m = MODELLE[schluessel]; if (!m) throw new Error('Unbekanntes Modell');
  nurLokal(BASIS());
  const r = await fetch(BASIS() + '/api/chat', { method: 'POST', signal,
    body: JSON.stringify({ model: m.modell, stream: true, messages: nachrichten(mail, profil), options: { temperature: 0.4, num_ctx: 8192 } }) });
  if (!r.ok) throw new Error(r.status === 404 ? `${m.name} ist noch nicht geladen.` : 'Die KI antwortet nicht (' + r.status + ')');
  let ganz = '';
  for await (const z of zeilen(r)) {
    if (z.error) throw new Error(z.error);
    const t = z.message && z.message.content || '';
    if (t) { ganz += t; teil(t); }
  }
  return zerlegen(ganz);
}

function zerlegen(ganz) {
  const s = String(ganz).replace(/\r/g, '');
  const k = s.match(/Kurz:\s*([^\n]*)/i);
  const a = s.split(/\n?\s*Antwort:\s*\n?/i);
  const antwort = (a.length > 1 ? a.slice(1).join('\n') : s.replace(/Kurz:[^\n]*\n?/i, '')).trim()
    .replace(/\s+[–—]\s+/g, ', ').replace(/[–—]/g, '-');   // Gedankenstriche notfalls entfernen
  return { kurz: k ? k[1].trim() : '', antwort, roh: s };
}

module.exports = { MODELLE, status, laden, vorschlag, zerlegen, nachrichten, nurLokal };

/* ---------- Claude (Anthropic) – nur auf ausdrücklichen Klick, nur geschwärzt ----------
   Claude läuft nicht auf diesem Rechner, sondern bei Anthropic (USA). Darum wird vorher alles Persönliche
   durch Platzhalter ersetzt; die echten Angaben setzt Postkontor erst hier auf dem Rechner wieder ein. */
const CLAUDE = { name: 'Claude', modell: process.env.POSTKONTOR_CLAUDE_MODELL || 'claude-sonnet-5-5', farbe: '#d97757', herkunft: 'Anthropic, USA (geschwärzt)' };
const CLAUDE_URL = () => process.env.POSTKONTOR_CLAUDE_URL || 'https://api.anthropic.com/v1/messages';

function schwaerzen(text, extraNamen = []) {
  const tabelle = new Map(); const zaehler = {};
  const ersetze = (art) => (treffer) => {
    const t = treffer.trim(); if (!t) return treffer;
    for (const [k, v] of tabelle) if (v === t) return k;
    zaehler[art] = (zaehler[art] || 0) + 1; const k = `[${art} ${zaehler[art]}]`; tabelle.set(k, t); return k;
  };
  let s = String(text || '');
  for (const n of extraNamen.filter(n => n && n.trim().length > 2).sort((a, b) => b.length - a.length)) {
    const esc = n.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    s = s.replace(new RegExp(esc, 'g'), ersetze('NAME'));
  }
  s = s.replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, ersetze('MAIL'))
       .replace(/\b[A-Z]{2}\d{2}(?:\s?[A-Z0-9]{4}){3,7}(?:\s?[A-Z0-9]{1,3})?\b/g, ersetze('IBAN'))
       .replace(/(?:\+49|0)[\d\s/()-]{7,}\d/g, ersetze('TELEFON'))
       .replace(/\b[A-ZÄÖÜ][a-zäöüß-]+(?:straße|strasse|str\.|weg|platz|allee|gasse|ring|damm)\s+\d+\s?[a-z]?\b/gi, ersetze('ADRESSE'))
       .replace(/\b\d{5}\s+[A-ZÄÖÜ][a-zäöüß-]+\b/g, ersetze('ORT'))
       .replace(/\b(Herr|Frau|Hallo|Liebe[r]?|Sehr geehrte[r]?)\s+([A-ZÄÖÜ][a-zäöüß-]+(?:\s[A-ZÄÖÜ][a-zäöüß-]+)?)/g, (m, anrede, name) => anrede + ' ' + ersetze('NAME')(name));
  return { text: s, tabelle };
}
function zurueck(text, tabelle) {
  let s = String(text || '');
  for (const [k, v] of tabelle) s = s.split(k).join(v);
  return s;
}

async function claudeVorschlag(mail, schluessel, teil = () => {}, signal) {
  if (!schluessel) throw new Error('Für Claude ist noch kein Zugangsschlüssel hinterlegt.');
  const ganze = [mail.von_name, ...(String(mail.an || '').match(/[^,<]+(?=\s*<)/g) || [])].filter(Boolean).map(s => s.replace(/["']/g, '').trim());
  /* auch einzelne Namensteile (z. B. „Berger“ aus „Frau Berger“), damit Grußzeilen wie „B. Berger“ nicht durchrutschen */
  const teile = ganze.flatMap(n => n.split(/[\s·,|]+/)).filter(w => /^[A-ZÄÖÜ][a-zäöüß-]{2,}$/.test(w) && !/^(Herr|Frau|Hausverwaltung|Verwaltung|GmbH|Immobilien)$/.test(w));
  const namen = [...ganze, ...teile];
  const g = schwaerzen(`Von: ${mail.von_name || ''} <${mail.von_adresse || ''}>\nBetreff: ${mail.betreff || ''}\n\n${String(mail.text || '').slice(0, 7000)}`, namen);
  const system = `Du bist der Schreibhelfer in einem Mailprogramm eines kleinen Hausmeisterbetriebs. Personenbezogene Angaben sind durch Platzhalter wie [NAME 1] ersetzt; verwende genau diese Platzhalter, wenn du sie brauchst.\n\n${REGELN}\n\nAntworte genau in diesem Aufbau:\nKurz: <ein Satz, worum es geht und was zu tun ist>\nAntwort:\n<fertiger Antwortvorschlag>`;
  const r = await fetch(CLAUDE_URL(), { method: 'POST', signal,
    headers: { 'content-type': 'application/json', 'x-api-key': schluessel, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model: CLAUDE.modell, max_tokens: 1200, system, messages: [{ role: 'user', content: 'Diese Mail ist angekommen:\n' + g.text }] }) });
  if (r.status === 401) throw new Error('Der Claude-Zugangsschlüssel wurde abgelehnt.');
  if (!r.ok) throw new Error('Claude antwortet nicht (' + r.status + ')');
  const j = await r.json();
  const roh = (j.content || []).filter(c => c.type === 'text').map(c => c.text).join('');
  const echt = zurueck(roh, g.tabelle); teil(echt);
  return { ...zerlegen(echt), geschwaerzt: g.tabelle.size };
}

module.exports.CLAUDE = CLAUDE;
module.exports.schwaerzen = schwaerzen;
module.exports.zurueck = zurueck;
module.exports.claudeVorschlag = claudeVorschlag;

/* ---------- Für Kontor: Auftrag und Kundendaten aus einer Mail herausziehen (nur lokal) ---------- */
const FELDER = ['kunde', 'ansprechpartner', 'anschrift', 'telefon', 'email', 'objekt', 'auftrag', 'frist'];
function auftragNachrichten(mail) {
  const system = `Du ziehst aus einer Mail an einen Hausmeisterbetrieb die Angaben für einen Auftrag heraus.
Antworte NUR mit JSON in genau diesem Aufbau, ohne weiteren Text:
{"kunde":"","ansprechpartner":"","anschrift":"","telefon":"","email":"","objekt":"","auftrag":"","frist":""}
kunde = Firma oder Hausverwaltung bzw. Person, die den Auftrag gibt. ansprechpartner = Name der schreibenden Person.
anschrift = Postanschrift des Kunden, falls genannt (Straße Nr, PLZ Ort). objekt = Haus oder Adresse, an dem gearbeitet werden soll.
auftrag = kurz und sachlich, was zu tun ist (ein bis zwei Sätze). frist = Termin oder Frist, falls genannt.
Was nicht in der Mail steht, bleibt leer. Nichts erfinden.`;
  const user = `Von: ${mail.von_name || ''} <${mail.von_adresse || ''}>\nBetreff: ${mail.betreff || ''}\n\n${String(mail.text || '').slice(0, 7000)}`;
  return [{ role: 'system', content: system }, { role: 'user', content: user }];
}
function auftragLesen(roh, mail) {
  let j = {};
  try { const m = String(roh).match(/\{[\s\S]*\}/); j = m ? JSON.parse(m[0]) : {}; } catch { j = {}; }
  const aus = {};
  for (const f of FELDER) aus[f] = typeof j[f] === 'string' ? j[f].trim().slice(0, 500) : '';
  if (!aus.email && mail.von_adresse) aus.email = mail.von_adresse;
  if (!aus.ansprechpartner && mail.von_name) aus.ansprechpartner = mail.von_name;
  return aus;
}
async function auftrag(schluessel, mail, signal) {
  const m = MODELLE[schluessel]; if (!m) throw new Error('Unbekanntes Modell');
  nurLokal(BASIS());
  const r = await fetch(BASIS() + '/api/chat', { method: 'POST', signal,
    body: JSON.stringify({ model: m.modell, stream: false, format: 'json', messages: auftragNachrichten(mail), options: { temperature: 0.1, num_ctx: 8192 } }) });
  if (!r.ok) throw new Error(r.status === 404 ? `${m.name} ist noch nicht geladen.` : 'Die KI antwortet nicht (' + r.status + ')');
  const j = await r.json();
  return auftragLesen(j.message && j.message.content || '', mail);
}
module.exports.FELDER = FELDER;
module.exports.auftrag = auftrag;
module.exports.auftragLesen = auftragLesen;
