'use strict';
/* Postkontor – Mails senden. Wird NUR durch den Klick auf „Senden“ ausgelöst, nie von selbst.
   Versand per SMTP über das gewählte Konto; danach eine Kopie in den Ordner „Gesendet“ (außer Gmail, das macht es selbst). */
const nodemailer = require('nodemailer');
const MailComposer = require('nodemailer/lib/mail-composer');
const { ImapFlow } = require('imapflow');

function nurTest(konto) { return process.env.POSTKONTOR_TEST_OHNE_TLS === '1' && konto.smtp_host === 'localhost'; }

function adressenPruefen(feld, pflicht) {
  const liste = String(feld || '').split(/[,;]+/).map(s => s.trim()).filter(Boolean);
  if (pflicht && !liste.length) throw new Error('Bitte einen Empfänger eintragen.');
  for (const a of liste) {
    const reine = (a.match(/<([^>]+)>/) || [null, a])[1].trim();
    if (!/^[^@\s<>]+@[^@\s<>]+\.[^@\s<>]+$/.test(reine)) throw new Error(`„${a}“ ist keine gültige E-Mail-Adresse.`);
  }
  return liste.join(', ');
}

/* HTML aus dem Schreibfenster: Die Oberfläche säubert schon, hier wird zur Sicherheit noch einmal alles Gefährliche entfernt */
function htmlSaeubern(html) {
  return String(html || '')
    .replace(/<(script|style|iframe|object|embed|form|textarea|select|button|noscript|template)\b[\s\S]*?<\/\1\s*>/gi, '')
    .replace(/<\/?(script|style|iframe|object|embed|form|input|button|textarea|select|link|meta|base|noscript|template)\b[^>]*>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|src)\s*=\s*("|')\s*(javascript|vbscript|file):[^"']*\2/gi, '$1=$2#$2');
}
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/* Eingefügte Bilder (data:-Adressen) werden zu Anhängen mit cid, damit sie überall angezeigt werden */
function bilderAlsAnhang(html) {
  const anhaenge = []; let n = 0;
  const neu = html.replace(/src\s*=\s*("|')data:(image\/(?:png|jpeg|gif|webp));base64,([A-Za-z0-9+/=\s]+)\1/gi, (_, q, typ, b64) => {
    const cid = `bild${++n}.${Date.now()}@postkontor`;
    anhaenge.push({ cid, filename: `bild-${n}.${typ.split('/')[1].replace('jpeg', 'jpg')}`, content: Buffer.from(b64.replace(/\s+/g, ''), 'base64'), contentType: typ, contentDisposition: 'inline' });
    return `src=${q}cid:${cid}${q}`;
  });
  return { html: neu, anhaenge };
}

const GRENZE = 24 * 1024 * 1024;   // viele Anbieter nehmen nicht mehr als 25 MB

/* nurEntwurf: zum Ablegen in „Entwürfe“. Da darf noch alles fehlen, und die Signatur kommt erst beim Senden dazu. */
function nachricht(konto, entwurf, nurEntwurf = false) {
  const bcc = nurEntwurf ? String(entwurf.bcc || '').trim() : adressenPruefen(entwurf.bcc, false);
  const an = nurEntwurf ? String(entwurf.an || '').trim() : adressenPruefen(entwurf.an, !bcc);
  const cc = nurEntwurf ? String(entwurf.cc || '').trim() : adressenPruefen(entwurf.cc, false);
  const betreff = String(entwurf.betreff || '').trim();
  if (!betreff && !nurEntwurf) throw new Error('Bitte einen Betreff eintragen.');
  const text = String(entwurf.text || '').replace(/\r\n/g, '\n').trimEnd();
  if (!nurEntwurf && !text.trim() && !/<img/i.test(String(entwurf.html || '')) && !(entwurf.anhaenge || []).length) throw new Error('Die Mail ist leer.');
  const signatur = nurEntwurf ? '' : String(konto.signatur || '').trim();
  let html, bilder = [];
  if (entwurf.html && String(entwurf.html).trim()) {
    const sauber = htmlSaeubern(entwurf.html);
    const sigHtml = signatur ? `<div class="pk-signatur" style="color:#555">-- <br>${esc(signatur).replace(/\n/g, '<br>')}</div>` : '';
    const mitSig = !sigHtml ? sauber : sauber.includes('<div class="pk-zitat"') ? sauber.replace('<div class="pk-zitat"', sigHtml + '<br><div class="pk-zitat"') : sauber + '<br>' + sigHtml;
    const b = bilderAlsAnhang(mitSig); bilder = b.anhaenge;
    html = `<!DOCTYPE html><html><head><meta charset="utf-8"></head><body style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#111">${b.html}</body></html>`;
  }
  const dateien = (entwurf.anhaenge || []).map(a => ({ filename: a.name, path: a.pfad }));
  const groesse = (entwurf.anhaenge || []).reduce((s, a) => s + (Number(a.groesse) || 0), 0) + bilder.reduce((s, a) => s + a.content.length, 0);
  if (groesse > GRENZE) throw new Error(`Die Anhänge sind zusammen ${Math.round(groesse / 1048576)} MB groß. Viele Postfächer nehmen höchstens 25 MB an. Bitte weniger oder kleinere Dateien anhängen.`);
  return {
    from: { name: konto.absendername || konto.name, address: konto.adresse },
    to: an || undefined, cc: cc || undefined, bcc: bcc || undefined, subject: betreff,
    text: mitSignatur(text, signatur),
    html, attachments: [...bilder, ...dateien].length ? [...bilder, ...dateien] : undefined,
    inReplyTo: entwurf.inReplyTo || undefined,
    references: entwurf.references || entwurf.inReplyTo || undefined,
    headers: { 'X-Mailer': 'Postkontor (JK Soft)',
      ...(entwurf.dringend ? { 'X-Priority': '1 (Highest)', 'X-MSMail-Priority': 'High', Importance: 'High', Priority: 'urgent' } : {}),
      ...(entwurf.lesebestaetigung ? { 'Disposition-Notification-To': konto.adresse } : {}) }
  };
}

/* Signatur gehört über das Zitat der Ursprungsmail, nicht darunter */
function mitSignatur(text, signatur) {
  if (!signatur) return text;
  const m = text.match(/\n\n(Am [^\n]{0,160} schrieb [^\n]{0,200}:\n>)/);
  if (!m) return `${text}\n\n-- \n${signatur}`;
  const i = m.index;
  return `${text.slice(0, i).trimEnd()}\n\n-- \n${signatur}${text.slice(i)}`;
}

/* Die Kopie für „Gesendet“ und Entwürfe behalten die Blindkopie-Zeile, die verschickte Mail nie */
async function bauen(msg, mitBcc = false) { const m = new MailComposer(msg).compile(); if (mitBcc) m.keepBcc = true; return m.build(); }

/* Entwurf auf dem Mailserver ablegen, damit er auch am Handy und im Webmail liegt */
async function entwurfAblegen(konto, passwort, entwurf, ziel = null) {
  const roh = await bauen(nachricht(konto, entwurf, true), true), t = process.env.POSTKONTOR_TEST_OHNE_TLS === '1' && konto.imap_host === 'localhost';
  const c = new ImapFlow({ host: konto.imap_host, port: Number(konto.imap_port) || 993, secure: !t, doSTARTTLS: t ? false : undefined,
    auth: { user: konto.benutzer, pass: passwort }, logger: false, tls: { rejectUnauthorized: true, minVersion: 'TLSv1.2' } });
  c.on('error', () => {});
  try {
    await c.connect();
    if (!ziel) { const l = await c.list(), o = l.find(x => x.specialUse === '\\Drafts') || l.find(x => /^(entw(ü|ue)rfe|drafts|inbox[./](drafts|entw(ü|ue)rfe))$/i.test(x.path)); ziel = o ? o.path : 'Entwürfe'; if (!o) await c.mailboxCreate(ziel).catch(() => {}); }
    const r = await c.append(ziel, roh, ['\\Draft', '\\Seen']); if (!r) throw new Error('Der Mailserver hat den Entwurf nicht angenommen.');
    await c.logout(); return { ordner: ziel, roh };
  } catch (e) { try { c.close(); } catch {} throw new Error('Entwurf konnte nicht gespeichert werden: ' + String(e.responseText || e.message || e).slice(0, 160)); }
}

/* ziel: bekannter Ordner „Gesendet“; ohne Angabe wird er auf dem Server gesucht */
async function gesendetAblegen(konto, passwort, roh, ziel = null) {
  if (/gmail|googlemail/i.test(konto.smtp_host || '')) return 'gmail-selbst';
  const t = nurTest(konto);
  const c = new ImapFlow({ host: konto.imap_host, port: Number(konto.imap_port) || 993, secure: !t, doSTARTTLS: t ? false : undefined,
    auth: { user: konto.benutzer, pass: passwort }, logger: false, tls: { rejectUnauthorized: true, minVersion: 'TLSv1.2' } });
  c.on('error', () => {});
  try {
    await c.connect();
    if (!ziel) {
    const ordner = await c.list();
    const gesendet = ordner.find(o => o.specialUse === '\\Sent') || ordner.find(o => /^(gesendet|gesendete objekte|sent|sent items|inbox\.sent)$/i.test(o.path));
    ziel = gesendet ? gesendet.path : 'Gesendet';
    if (!gesendet) { try { await c.mailboxCreate(ziel); } catch {} }
    }
    if (!(await c.append(ziel, roh, ['\\Seen']))) throw new Error('Kopie abgelehnt');
    await c.logout();
    return ziel;
  } catch (e) { try { c.close(); } catch {} return null; }
}

/* Verschickt die Mail und ist fertig, sobald der Mailserver sie angenommen hat. Die Kopie in „Gesendet“ legt gesendetAblegen ab. */
async function verschicken(konto, passwort, entwurf) {
  const msg = nachricht(konto, entwurf);
  const t = nurTest(konto);
  const port = Number(konto.smtp_port) || 465;
  const transport = nodemailer.createTransport({
    host: konto.smtp_host, port, secure: !t && port === 465, requireTLS: !t && port !== 465, ignoreTLS: t,
    auth: { user: konto.benutzer, pass: passwort }, tls: { rejectUnauthorized: true, minVersion: 'TLSv1.2' },
    connectionTimeout: 20000, greetingTimeout: 20000, socketTimeout: 60000
  });
  /* Versand und Kopie brauchen dieselbe Kennung, sonst gäbe es die Mail zweimal */
  msg.messageId = `<${require('node:crypto').randomUUID()}@${String(konto.adresse).split('@')[1] || 'postkontor'}>`; msg.date = new Date();
  const roh = await bauen(msg), kopie = msg.bcc ? await bauen(msg, true) : null;
  let info;
  try { info = await transport.sendMail({ envelope: { from: konto.adresse, to: [msg.to, msg.cc, msg.bcc].filter(Boolean).join(', ').split(/,\s*/).map(a => (a.match(/<([^>]+)>/) || [null, a])[1].trim()) }, raw: roh }); }
  catch (e) {
    const s = String(e.response || e.message || e);
    if (/auth|535|534/i.test(s)) throw new Error('Der Mailserver hat die Anmeldung zum Senden abgelehnt. Passwort prüfen.');
    /* Riss die Leitung, als die Mail schon unterwegs war, kann sie angekommen sein. Dann nicht zum zweiten Mal senden auffordern. */
    if (e.command === 'DATA' && !e.responseCode) throw new Error('Die Verbindung ist mitten im Senden abgerissen. Die Mail kann trotzdem angekommen sein. Bitte erst in „Gesendet“ oder beim Empfänger nachsehen, bevor du sie noch einmal schickst.');
    if (/ENOTFOUND|EAI_AGAIN|ECONNREFUSED|ETIMEDOUT/i.test(s)) throw new Error('Der Mailserver ist nicht erreichbar. Internet prüfen und noch einmal senden.');
    throw new Error('Senden fehlgeschlagen: ' + s.slice(0, 160));
  } finally { transport.close(); }
  /* Einzelne Empfänger können sofort abgelehnt werden, während die Mail an die anderen rausgeht */
  const abgelehnt = (info.rejected || []).map(a => String(a.address || a));
  const mid = /^message-id:\s*(<[^>\s]+>)/im.exec(roh.subarray(0, 20000).toString('latin1'));
  return { ok: true, messageId: mid ? mid[1] : info.messageId, an: msg.to || msg.bcc, abgelehnt, roh: kopie || roh };
}
async function senden(konto, passwort, entwurf) {
  const { roh, ...r } = await verschicken(konto, passwort, entwurf);
  return { ...r, abgelegt: await gesendetAblegen(konto, passwort, roh) };
}

/* Lesebestätigung (RFC 8098) – nur auf ausdrücklichen Klick, nie von selbst */
/* Kennung genau so, wie sie in der Mail stand: Groß- und Kleinschreibung zählt */
const echt = (n) => String(n.kennung_echt || n.message_id).replace(/#pk-[0-9a-f]+$/, '').replace(/[\r\n]/g, '');
function lesebestaetigungRoh(konto, n, jetzt = new Date()) {
  const an = String(n.lesebestaetigung_an || '').trim();
  const reine = (an.match(/<([^>]+)>/) || [null, an])[1].trim();
  if (!/^[^@\s<>]+@[^@\s<>]+\.[^@\s<>]+$/.test(reine)) throw new Error('Die Adresse für die Lesebestätigung ist ungültig.');
  const grenze = 'pk-mdn-' + jetzt.getTime().toString(36);
  const betreff = 'Gelesen: ' + String(n.betreff || '').replace(/[\r\n]+/g, ' ').slice(0, 180);
  const kodiert = (s) => /^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${Buffer.from(s, 'utf8').toString('base64')}?=`;
  const name = konto.absendername || konto.name || '';
  const wann = jetzt.toLocaleString('de-DE', { dateStyle: 'long', timeStyle: 'short' });
  const text = `Ihre Nachricht\r\n\r\n  An: ${konto.adresse}\r\n  Betreff: ${n.betreff || ''}\r\n\r\nwurde am ${wann} angezeigt.`;
  const zeilen = [
    `From: ${name ? kodiert(name) + ' ' : ''}<${konto.adresse}>`, `To: <${reine}>`, `Subject: ${kodiert(betreff)}`,
    `Date: ${jetzt.toUTCString().replace('GMT', '+0000')}`, `Message-ID: <${grenze}@postkontor>`,
    ...(n.message_id && !String(n.message_id).startsWith('ohne-id:') ? [`In-Reply-To: ${echt(n)}`, `References: ${echt(n)}`] : []),
    'MIME-Version: 1.0', 'Auto-Submitted: auto-replied', 'X-Mailer: Postkontor (JK Soft)',
    `Content-Type: multipart/report; report-type=disposition-notification; boundary="${grenze}"`, '',
    `--${grenze}`, 'Content-Type: text/plain; charset=utf-8', 'Content-Transfer-Encoding: base64', '',
    Buffer.from(text, 'utf8').toString('base64').replace(/.{76}/g, '$&\r\n'), '',
    `--${grenze}`, 'Content-Type: message/disposition-notification', '',
    'Reporting-UA: Postkontor; JK Soft', `Final-Recipient: rfc822;${konto.adresse}`,
    ...(n.message_id && !String(n.message_id).startsWith('ohne-id:') ? [`Original-Message-ID: ${echt(n)}`] : []),
    'Disposition: manual-action/MDN-sent-manually; displayed', '', `--${grenze}--`, ''];
  return { roh: zeilen.join('\r\n'), an: reine };
}

async function lesebestaetigung(konto, passwort, n) {
  const { roh, an } = lesebestaetigungRoh(konto, n);
  const t = nurTest(konto); const port = Number(konto.smtp_port) || 465;
  const transport = nodemailer.createTransport({ host: konto.smtp_host, port, secure: !t && port === 465, requireTLS: !t && port !== 465, ignoreTLS: t,
    auth: { user: konto.benutzer, pass: passwort }, tls: { rejectUnauthorized: true, minVersion: 'TLSv1.2' }, connectionTimeout: 20000, greetingTimeout: 20000, socketTimeout: 60000 });
  try { await transport.sendMail({ envelope: { from: konto.adresse, to: [an] }, raw: roh }); }
  catch (e) { throw new Error('Lesebestätigung nicht gesendet: ' + String(e.response || e.message || e).slice(0, 160)); }
  finally { transport.close(); }
  return { ok: true, an };
}

module.exports = { entwurfAblegen, senden, verschicken, gesendetAblegen, nachricht, adressenPruefen, mitSignatur, lesebestaetigung, lesebestaetigungRoh, htmlSaeubern, bilderAlsAnhang };
