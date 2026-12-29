'use strict';
/* Kontowächter: schützt vor Rechnungen mit ausgetauschter Kontonummer.
   Der Trick der Betrüger ist immer derselbe: Die Mail sieht aus wie vom bekannten Absender, nur die Bankverbindung ist eine andere.
   Darum merkt sich Postkontor zu jedem Absender die Kontonummer, die ZUERST kam, und die von Hand bestätigten.
   Jede andere fällt auf, auch wenn der Betrüger mehrmals schreibt: Durch Wiederholen wird eine Nummer nicht vertraut.
   Alles läuft auf dem eigenen Rechner. Der Wächter warnt, er entscheidet nichts und löscht nichts. */

const FREI = /^(gmail\.com|googlemail\.com|web\.de|gmx\.(de|net|at|ch|com)|t-online\.de|outlook\.(com|de)|hotmail\.(com|de)|live\.(com|de)|yahoo\.(com|de)|icloud\.com|me\.com|mail\.de|freenet\.de|aol\.(com|de)|posteo\.de|online\.de|arcor\.de|1und1\.de)$/;
/* Länge der IBAN je Land: ohne sie würde das nächste Wort oder die BIC mitgelesen */
const LAENGE = { DE: 22, ES: 24, AT: 20, CH: 21, LI: 21, FR: 27, IT: 27, NL: 18, BE: 16, LU: 20, PL: 28, CZ: 24, SK: 24, DK: 18, SE: 24, NO: 15, FI: 18, IE: 22, GB: 22, PT: 25, GR: 27, HU: 28, RO: 24, BG: 22, HR: 21, SI: 19, EE: 20, LV: 21, LT: 20, MT: 31, CY: 28, MC: 27, SM: 27, TR: 26, UA: 29, RS: 22, IS: 26 };
/* Für die Vorauswahl in der Datenbank, genau geprüft wird danach hier */
const GROB = '[A-Z]{2}[0-9]{2}([ .\u00a0\u202f-]?[A-Z0-9]){11}';

/* Prüfziffer nach ISO 13616: Zahlendreher und zufällige Zeichenfolgen fallen durch */
function gueltig(iban) {
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]+$/.test(iban) || LAENGE[iban.slice(0, 2)] !== iban.length) return false;
  let rest = 0;
  for (const z of iban.slice(4) + iban.slice(0, 4)) for (const c of (z >= 'A' ? String(z.charCodeAt(0) - 55) : z)) rest = (rest * 10 + Number(c)) % 97;
  return rest === 1;
}

/* Nur was der Absender selbst schreibt: Zitate früherer Mails zählen nicht */
function eigenerText(text) {
  const zeilen = [];
  for (const z of String(text || '').slice(0, 200000).replace(/\r/g, '').split('\n')) if (!/^\s*>/.test(z)) zeilen.push(z);
  const t = zeilen.join('\n'), m = /\n(?:Am [^\n]{4,160} schrieb [^\n]{0,200}:|-{2,} ?(?:Ursprüngliche Nachricht|Original Message) ?-{2,})/.exec(t);
  /* Weitergeleitetes steht oft allein unter dieser Zeile. Bleibt darüber fast nichts, zählt alles. */
  return m && t.slice(0, m.index).trim().length > 40 ? t.slice(0, m.index) : t;
}

function ibans(text) {
  const raus = new Set(), t = eigenerText(text).toUpperCase(), re = /(?<![A-Z0-9])[A-Z]{2}[ ]?\d{2}/g;
  for (let m; (m = re.exec(t));) {
    const soll = LAENGE[m[0].slice(0, 2)]; if (!soll) continue;
    let roh = '', i = m.index;
    for (; i < t.length && roh.length < soll; i++) { const c = t[i]; if (/[A-Z0-9]/.test(c)) roh += c; else if (!/[ .\u00a0\u202f\t\u2011-]/.test(c)) break; }
    if (gueltig(roh) && !/[0-9]/.test(t[i] || '')) raus.add(roh);
  }
  return [...raus];
}

/* „Unsere Bankverbindung hat sich geändert“ – auch ohne Kontonummer im Text ein Grund, kurz anzurufen */
const KONTO = '(?:bankverbindung|bankdaten|kontoverbindung|kontodaten|kontonummer|iban|bank ?details|bank account|cuenta bancaria|datos bancarios)';
const ANDERS = '(?:neue[nrs]?|geändert\\w*|änder\\w*|aktualisiert\\w*|gewechselt|umgestellt|abweichend\\w*|new|changed|updated|nueva|nuevos|cambiad\\w+)';
const WECHSEL = new RegExp(`(?<![\\p{L}])${ANDERS}(?![\\p{L}])[^.!?\\n]{0,60}${KONTO}|${KONTO}[^.!?\\n]{0,60}(?<![\\p{L}])${ANDERS}(?![\\p{L}])`, 'iu');
/* „Unsere Bankverbindung ändern wir nie per Mail“ ist das Gegenteil: ein Schutzhinweis */
const SCHUTZ = /(?<![\p{L}])(?:nie|niemals|nicht|never|nunca)(?![\p{L}])(?:\s+[\p{L}-]+){0,5}\s+(?:ge)?(?:änder|chang|cambi)|(?:änder|chang|cambi)\p{L}*(?:\s+[\p{L}-]+){0,4}\s+(?:nie|niemals|nicht|never|nunca)(?![\p{L}])/iu;
function meldetWechsel(text) {
  return eigenerText(text).split(/(?<=[.!?])\s+|\n\s*\n/).some(s => { const satz = s.replace(/\s+/g, ' '); return WECHSEL.test(satz) && !SCHUTZ.test(satz); });
}

const domain = (a) => String(a || '').toLowerCase().split('@')[1] || '';
/* Gehört zusammen: bei Firmen die ganze Domain, bei Freemail nur die eine Adresse */
const kreis = (a) => { const d = domain(a); return !d || FREI.test(d) ? String(a || '').toLowerCase() : '@' + d; };

/* Wie viele Buchstaben liegen zwischen zwei Domains? Für hv-nord.de gegen hv-nrod.de */
function abstand(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 9;
  let vor = [...Array(b.length + 1).keys()], vorvor = null;
  for (let i = 1; i <= a.length; i++) {
    const z = [i];
    for (let j = 1; j <= b.length; j++) {
      z[j] = Math.min(vor[j] + 1, z[j - 1] + 1, vor[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (vorvor && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) z[j] = Math.min(z[j], vorvor[j - 2] + 1);
    }
    vorvor = vor; vor = z;
  }
  return vor[b.length];
}
function taeuschendAehnlich(d, bekannte) {
  if (!d || FREI.test(d) || d.length < 7) return null;
  if (bekannte.includes(d)) return null;
  return bekannte.find(b => !FREI.test(b) && b.length >= 7 && abstand(d, b) <= (Math.min(d.length, b.length) >= 12 ? 2 : 1)) || null;
}

const kurz = (i) => i.slice(0, 4) + ' … ' + i.slice(-4);

/* Der Befund zu einer Mail.
   frueher: ältere Mails mit Kontonummer aus demselben Kreis [{ text, datum }], älteste zuerst
   bestaetigt: von Hand bestätigte Nummern; gleicherName: ältere Mails unter gleichem Namen, aber aus einem anderen Kreis
   aehnlich: bekannte Domain, der diese zum Verwechseln ähnlich sieht */
function befund({ text, frueher = [], bestaetigt = [], gleicherName = [], eigene = [], aehnlich = null }) {
  const fremd = ibans(text).filter(i => !eigene.includes(i)), wechsel = meldetWechsel(text);
  if (!fremd.length && !wechsel) return null;
  const erste = (liste) => { for (const m of liste) { const i = ibans(m.text).filter(x => !eigene.includes(x)); if (i.length) return { ibans: i, datum: m.datum }; } return null; };
  const anfang = erste(frueher), vertraut = new Set([...bestaetigt, ...(anfang ? anfang.ibans : [])]);
  const neu = fremd.filter(i => !vertraut.has(i));
  const r = (stufe, art, mehr = {}) => ({ stufe, art, ibans: fremd, neu, aehnlich, ...mehr });
  if (fremd.length && !neu.length) return aehnlich ? r('rot', 'aehnlich') : wechsel ? r('gelb', 'wechsel') : r('ruhig', 'bekannt', { seit: anfang ? anfang.datum : null, bestaetigt: fremd.every(i => bestaetigt.includes(i)) });
  if (neu.length && vertraut.size) return r('rot', 'anders', { bisher: [...vertraut], seit: anfang ? anfang.datum : null });
  const name = erste(gleicherName);
  if (neu.length && name && !neu.every(i => name.ibans.includes(i))) return r('rot', 'fremde-adresse', { bisher: name.ibans, seit: name.datum });
  if (aehnlich) return r('rot', 'aehnlich');
  if (wechsel) return r('gelb', 'wechsel');
  return r('ruhig', 'erste');
}

module.exports = { ibans, gueltig, meldetWechsel, kreis, taeuschendAehnlich, befund, kurz, eigenerText, domain, FREI, GROB };
