'use strict';
/* Postkontor – erkennt, dass eine verschickte Mail nicht angekommen ist.
   Quellen: Meldungen der Mailserver (Mailer-Daemon, Postmaster, Zustellberichte nach RFC 3464) und automatische Antworten,
   die sagen, dass es die Adresse oder die Person dort nicht mehr gibt. Nur Lesen und Erkennen, es wird nichts verschickt. */
const ADR = /[A-Z0-9._%+'-]+@[A-Z0-9-]+(?:\.[A-Z0-9-]+)+/gi;
const klein = (s) => String(s || '').trim().toLowerCase();
const DIENST = /^(mailer-?daemon|mail-?daemon|postmaster|microsoftexchange[^@]*|mail\.delivery[^@]*)@/i;
const FEHLT = /undeliver|unzustellbar|delivery (?:has )?(?:failed|failure)|delivery status notification ?\(failure\)|mail delivery (?:failed|failure)|failure notice|returned (?:mail|to sender)|nicht zugestellt|konnte nicht (?:zugestellt|zugeteilt)|zustellung (?:fehlgeschlagen|nicht möglich)|(?:could|can)(?:\s?not|n[’']t) be (?:delivered|reached)|wasn[’']t delivered|not delivered|adresse (?:wurde )?nicht gefunden|address not found/i;
const SPAETER = /delay|verzöger|warning: message|still (?:being )?(?:trying|retried)|will (?:keep|continue) (?:trying|to try)|\(delay\)|vorübergehend/i;
const AUTO_BETREFF = /^\s*(automatische (?:antwort|e-?mail)|auto(?:matic|mated)?[- ]?(?:reply|antwort|response)|abwesen|out of office|(?:re|aw|antwort):)/i;
const ADRESSE_TOT = /(?:e-?mail-?\s?adresse|mail-?adresse|postfach|mail-?konto|e-?mail address|mailbox)[^.!?\n]{0,90}(?:existiert (?:leider )?nicht|gibt es nicht|nicht mehr (?:gültig|aktiv|aktuell|verwendet|genutzt|gelesen|abgerufen|betreut|erreichbar|vorhanden|verfügbar|bearbeitet|in (?:gebrauch|betrieb|benutzung|verwendung))|ist (?:ungültig|deaktiviert|abgeschaltet|inaktiv|stillgelegt)|(?:is )?no longer (?:valid|active|in use|monitored)|does not exist|has been (?:disabled|deactivated))/i;
const PERSON_WEG = /(?:nicht mehr (?:bei|für|in|im)\b[^.!?\n]{0,70}(?:tätig|beschäftigt|unternehmen|angestellt)|(?:unternehmen|firma|haus) verlassen|no longer (?:works|employed|with (?:the|our)))/i;

function grundAus(status, text) {
  const s = String(status || ''), t = String(text || '');
  if (/^[45]\.2\.2/.test(s) || /mailbox (?:is )?full|over ?quota|quota exceeded|postfach (?:ist )?voll/i.test(t)) return 'Das Postfach des Empfängers ist voll.';
  if (/^5\.(?:2\.3|3\.4)/.test(s) || /message (?:size|too (?:large|big))|zu groß/i.test(t)) return 'Die Mail war dem Empfänger zu groß.';
  if (/^5\.(?:1\.2|4\.4)/.test(s) || /host (?:or domain name )?not found|domain (?:not found|does not exist)|nxdomain|unrouteable|unroutable|domain .{0,60}nicht gefunden/i.test(t)) return 'Hinter dem @ stimmt etwas nicht: Diesen Mailserver gibt es nicht.';
  if (/^5\.1\.(?:0|1|10)/.test(s) || /user unknown|unknown user|no such (?:user|recipient|mailbox)|recipient (?:address )?(?:rejected|not found|unknown)|does ?n[o’']t exist|adresse (?:wurde )?nicht gefunden|address not found|mailbox (?:unavailable|not found)|address rejected|invalid recipient/i.test(t)) return 'Diese Adresse gibt es nicht.';
  if (/^5\.7/.test(s) || /spam|blocked|blacklist|blocklist|policy|dmarc|\bspf\b|not authori[sz]ed/i.test(t)) return 'Der Empfänger hat die Mail abgelehnt (Spam-Schutz oder Regel).';
  return 'Die Mail konnte nicht zugestellt werden.';
}

/* Empfänger aus dem Text einer Meldung. eigene = Adressen der eigenen Konten, die nie gemeint sind */
function empfaengerAusText(text, eigene = []) {
  const t = String(text || ''); const meine = new Set(eigene.map(klein));
  const gut = (a) => a && !meine.has(klein(a)) && !DIENST.test(a);
  const weiter = /\(expanded from\s*:?\s*<?([^\s<>()]+@[^\s<>()]+?)>?\)/i.exec(t); if (weiter && gut(weiter[1])) return klein(weiter[1]);
  const satz = /(?:nicht an|(?:delivered|message|mail|e-?mail) to|following (?:recipient|address)[^:]{0,60}:|folgende[^:]{0,60}:)[\s*•<"„]*([A-Z0-9._%+'-]+@[A-Z0-9.-]+\.[A-Z]{2,})/i.exec(t); if (satz && gut(satz[1])) return klein(satz[1]);
  const erste = (t.slice(0, 3000).match(ADR) || []).find(gut); return erste ? klein(erste) : null;
}

/* mail: { vonAdresse, betreff, text }, roh: ganze Mail (nur beim Abholen da), eigene: eigene Adressen.
   Ergebnis null oder { empfaenger: [..], grund, originalId, betreff } */
function erkennen(mail, { roh = null, eigene = [] } = {}) {
  const von = klein(mail.vonAdresse), betreff = String(mail.betreff || ''), text = String(mail.text || '');
  const quelle = roh ? roh.subarray(0, 4e6).toString('latin1') : '';
  const kopfEnde = quelle.search(/\r?\n\r?\n/), kopf = kopfEnde > 0 ? quelle.slice(0, kopfEnde).replace(/\r?\n[ \t]+/g, ' ') : '';
  const bericht = /^content-type:[^\n]*multipart\/report[^\n]*delivery-status/im.test(kopf);
  if (bericht || DIENST.test(von)) {
    const rumpf = quelle.slice(kopfEnde > 0 ? kopfEnde : 0).replace(/\r?\n[ \t]+/g, ' ');
    const felder = [...rumpf.matchAll(/^(Original-Recipient|Final-Recipient|Action|Status|Diagnostic-Code):[ \t]*(.*)$/gim)];
    const einzeln = []; let akt = null;
    for (const [, f, w] of felder) {
      const n = f.toLowerCase();
      if (!akt || (n in akt) || (n === 'final-recipient' && akt.action)) { akt = {}; einzeln.push(akt); }
      akt[n] = w.trim();
    }
    const fehl = einzeln.filter(x => /^failed/i.test(x.action || ''));
    const aktionen = einzeln.filter(x => x.action);
    if (aktionen.length && !fehl.length) return null;                       // verzögert, zugestellt oder weitergeleitet
    if (!fehl.length && (!FEHLT.test(betreff + '\n' + text) || (SPAETER.test(betreff) && !FEHLT.test(betreff)))) return null;
    const adr = (s) => { const m = String(s || '').match(ADR); return m ? klein(m[0]) : null; };
    let empfaenger = [...new Set(fehl.map(x => adr(x['original-recipient']) || adr(x['final-recipient'])).filter(Boolean))];
    const weiter = /\(expanded from/i.test(text) ? empfaengerAusText(text, eigene) : null;
    if (weiter && empfaenger.length <= 1) empfaenger = [weiter];
    if (!empfaenger.length) { const e = empfaengerAusText(text, eigene); if (e) empfaenger = [e]; }
    /* Weiterleitungen an das eigene Postfach, die unterwegs hängen blieben, sind keine verschickten Mails */
    const meine = new Set(eigene.map(klein)); const fremd = empfaenger.filter(e => !meine.has(e));
    if (empfaenger.length ? !fremd.length : (text.match(ADR) || []).some(a => meine.has(klein(a)))) return null;
    empfaenger = fremd;
    /* Kopfzeilen der ursprünglichen Mail stehen hinter dem Bericht */
    const ab = rumpf.search(/^content-type:\s*(?:message\/rfc822|text\/rfc822-headers)/im), orig = ab >= 0 ? rumpf.slice(ab) : '';
    const id = /^message-id:\s*(<[^>\s]+>)/im.exec(orig);
    return { empfaenger, grund: grundAus((fehl[0] || {}).status, `${(fehl[0] || {})['diagnostic-code'] || ''}\n${text.slice(0, 3000)}`), originalId: id ? id[1].toLowerCase() : null, art: 'server' };
  }
  const auto = /^auto-submitted:\s*auto-(?:replied|generated)/im.test(kopf) || AUTO_BETREFF.test(betreff);
  if (!auto || !von || /no-?reply|donotreply/i.test(von)) return null;
  const eigenerText = text.split(/\n\s*(?:>|-{3,}|_{5,}|Von:|From:|Am .{5,120} schrieb)/)[0].slice(0, 900);
  const tot = ADRESSE_TOT.test(eigenerText), weg = PERSON_WEG.test(eigenerText);
  if (!tot && !weg) return null;
  return { empfaenger: [von], grund: tot ? 'Automatische Antwort: Diese Adresse wird nicht mehr benutzt.' : 'Automatische Antwort: Die Person ist dort nicht mehr tätig.', originalId: null, art: 'antwort' };
}

module.exports = { erkennen, empfaengerAusText, grundAus };
