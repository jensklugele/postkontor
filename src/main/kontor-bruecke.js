'use strict';
/* Postkontor → Kontor: Auftrag aus einer Mail als Arbeitsnotiz an Kontor geben.
   Weg 1 (sobald eingerichtet): über den eigenen Kontor-Server (HTTPS, mit Zugangsschlüssel).
   Bis dahin: als Übergabe-Datei im Ordner „an-kontor“ ablegen, nichts geht verloren. */
const fs = require('node:fs');
const path = require('node:path');

function notizText(a, mail) {
  const teile = [a.auftrag || mail.betreff || 'Auftrag per Mail'];
  if (a.neuerKunde) teile.push('Neuer Kunde: ' + [a.kunde, a.anschrift].filter(Boolean).join(' · '));
  if (a.frist) teile.push('Frist: ' + a.frist);
  if (a.ansprechpartner) teile.push('Ansprechpartner: ' + a.ansprechpartner + (a.telefon ? ', Tel. ' + a.telefon : '') + (a.email ? ', ' + a.email : ''));
  if (a.anschrift) teile.push('Anschrift: ' + a.anschrift);
  teile.push(`Aus Mail vom ${mail.datum ? new Date(mail.datum).toLocaleDateString('de-DE') : '?'}: „${String(mail.betreff || '').slice(0, 120)}“`);
  return teile.join('\n');
}

async function senden(einst, a, mail, ordner) {
  /* Neuer Kunde: Name nur im Text, damit Kontor ihn nicht von selbst einem ähnlich heißenden Kunden zuordnet */
  const notiz = { text: notizText(a, mail), kunde: a.neuerKunde ? '' : (a.kunde || ''), objekt: a.objekt || '', kdnr: a.neuerKunde ? '' : (a.kdnr || ''), quelle: 'postkontor', erstellt: new Date().toISOString(), angaben: a };
  if (einst && einst.adresse && einst.schluessel) {
    const testHttp = process.env.POSTKONTOR_TEST_OHNE_TLS === '1' && /^http:\/\/127\.0\.0\.1[:/]/.test(einst.adresse);
    if (!/^https:\/\//i.test(einst.adresse) && !testHttp) throw new Error('Der Kontor-Server muss mit https:// beginnen.');
    const r = await fetch(einst.adresse.replace(/\/+$/, '') + '/kontor/notiz', { method: 'POST', signal: AbortSignal.timeout(15000),
      headers: { 'content-type': 'application/json', 'x-kontor-token': einst.schluessel }, body: JSON.stringify(notiz) });
    if (r.ok) return { weg: 'server', notiz: await r.json().catch(() => ({})), nachgereicht: await nachreichen(einst, ordner) };
    if (r.status === 401 || r.status === 403) throw new Error('Der Kontor-Server hat den Zugangsschlüssel abgelehnt.');
    /* Server nicht bereit: auf die Übergabe-Datei ausweichen */
  }
  const ziel = path.join(ordner, 'an-kontor');
  fs.mkdirSync(ziel, { recursive: true });
  const datei = path.join(ziel, new Date().toISOString().replace(/[:.]/g, '-') + '.json');
  fs.writeFileSync(datei, JSON.stringify(notiz, null, 2));
  return { weg: 'datei', datei };
}

/* Wartende Übergabe-Dateien nachreichen, sobald der Server erreichbar ist; erfolgreiche wandern nach „an-kontor/erledigt“ */
async function nachreichen(einst, ordner) {
  const ziel = path.join(ordner, 'an-kontor'); let n = 0;
  if (!fs.existsSync(ziel)) return 0;
  for (const f of fs.readdirSync(ziel).filter(x => x.endsWith('.json')).sort()) {
    const p = path.join(ziel, f);
    try {
      const r = await fetch(einst.adresse.replace(/\/+$/, '') + '/kontor/notiz', { method: 'POST', signal: AbortSignal.timeout(15000),
        headers: { 'content-type': 'application/json', 'x-kontor-token': einst.schluessel }, body: fs.readFileSync(p, 'utf8') });
      if (!r.ok) break;
      fs.mkdirSync(path.join(ziel, 'erledigt'), { recursive: true }); fs.renameSync(p, path.join(ziel, 'erledigt', f)); n++;
    } catch { break; }
  }
  return n;
}

/* Kundenabgleich: in der Kundendatenbank von Kontor suchen (nur lesen) und die Treffer nach Passgenauigkeit ordnen */
async function kundenSuchen(einst, angaben) {
  if (!einst || !einst.adresse || !einst.schluessel) return { verbunden: false, kunden: [] };
  const testHttp = process.env.POSTKONTOR_TEST_OHNE_TLS === '1' && /^http:\/\/127\.0\.0\.1[:/]/.test(einst.adresse);
  if (!/^https:\/\//i.test(einst.adresse) && !testHttp) throw new Error('Der Kontor-Server muss mit https:// beginnen.');
  const fragen = [...new Set([angaben.kunde, angaben.objekt, angaben.ansprechpartner].map(s => String(s || '').trim()).filter(s => s.length >= 2))].slice(0, 3);
  const alle = new Map();
  for (const suche of fragen) {
    const r = await fetch(einst.adresse.replace(/\/+$/, '') + '/kontor/kunden', { method: 'POST', signal: AbortSignal.timeout(12000),
      headers: { 'content-type': 'application/json', 'x-kontor-token': einst.schluessel }, body: JSON.stringify({ suche }) });
    if (r.status === 401 || r.status === 403) throw new Error('Der Kontor-Server hat den Zugangsschlüssel abgelehnt.');
    if (!r.ok) throw new Error('Kontor ist gerade nicht erreichbar.');
    for (const k of ((await r.json()).kunden || [])) if (k && k.kdnr != null) alle.set(String(k.kdnr), k);
  }
  return { verbunden: true, kunden: ordnen([...alle.values()], angaben) };
}

const klein = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9äöüß ]+/g, ' ').replace(/\s+/g, ' ').trim();
function ordnen(kunden, a) {
  const name = klein(a.kunde), objekt = klein(a.objekt), mail = String(a.email || '').toLowerCase();
  const wert = (k) => {
    let p = 0; const kn = klein(k.name), ob = klein(JSON.stringify(k.objekte || []));
    if (name && kn === name) p += 100; else if (name && (kn.includes(name) || name.includes(kn))) p += 60;
    else if (name) p += name.split(' ').filter(w => w.length > 2 && kn.includes(w)).length * 15;
    if (objekt && ob.includes(objekt)) p += 50; else if (objekt) p += objekt.split(' ').filter(w => w.length > 2 && ob.includes(w)).length * 10;
    if (mail && String(k.email || '').toLowerCase() === mail) p += 80;
    return p;
  };
  return kunden.map(k => ({ ...k, passt: wert(k) })).sort((x, y) => y.passt - x.passt).slice(0, 12);
}

module.exports = { senden, notizText, nachreichen, kundenSuchen, ordnen };
