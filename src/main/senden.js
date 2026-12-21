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

function nachricht(konto, entwurf) {
  const an = adressenPruefen(entwurf.an, true);
  const cc = adressenPruefen(entwurf.cc, false);
  const betreff = String(entwurf.betreff || '').trim();
  if (!betreff) throw new Error('Bitte einen Betreff eintragen.');
  const text = String(entwurf.text || '').replace(/\r\n/g, '\n').trimEnd();
  if (!text.trim()) throw new Error('Die Mail ist leer.');
  const signatur = String(konto.signatur || '').trim();
  return {
    from: { name: konto.absendername || konto.name, address: konto.adresse },
    to: an, cc: cc || undefined, subject: betreff,
    text: mitSignatur(text, signatur),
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

async function gesendetAblegen(konto, passwort, roh) {
  if (/gmail|googlemail/i.test(konto.smtp_host || '')) return 'gmail-selbst';
  const t = nurTest(konto);
  const c = new ImapFlow({ host: konto.imap_host, port: Number(konto.imap_port) || 993, secure: !t, doSTARTTLS: t ? false : undefined,
    auth: { user: konto.benutzer, pass: passwort }, logger: false, tls: { rejectUnauthorized: true, minVersion: 'TLSv1.2' } });
  try {
    await c.connect();
    const ordner = await c.list();
    const gesendet = ordner.find(o => o.specialUse === '\\Sent') || ordner.find(o => /^(gesendet|gesendete objekte|sent|sent items|inbox\.sent)$/i.test(o.path));
    const ziel = gesendet ? gesendet.path : 'Gesendet';
    if (!gesendet) { try { await c.mailboxCreate(ziel); } catch {} }
    await c.append(ziel, roh, ['\\Seen']);
    await c.logout();
    return ziel;
  } catch (e) { try { c.close(); } catch {} return null; }
}

async function senden(konto, passwort, entwurf) {
  const msg = nachricht(konto, entwurf);
  const t = nurTest(konto);
  const port = Number(konto.smtp_port) || 465;
  const transport = nodemailer.createTransport({
    host: konto.smtp_host, port, secure: !t && port === 465, requireTLS: !t && port !== 465, ignoreTLS: t,
    auth: { user: konto.benutzer, pass: passwort }, tls: { rejectUnauthorized: true, minVersion: 'TLSv1.2' },
    connectionTimeout: 20000, greetingTimeout: 20000, socketTimeout: 60000
  });
  const roh = await new MailComposer(msg).compile().build();
  let info;
  try { info = await transport.sendMail({ envelope: { from: konto.adresse, to: [msg.to, msg.cc].filter(Boolean).join(', ').split(/,\s*/).map(a => (a.match(/<([^>]+)>/) || [null, a])[1].trim()) }, raw: roh }); }
  catch (e) {
    const s = String(e.response || e.message || e);
    if (/auth|535|534/i.test(s)) throw new Error('Der Mailserver hat die Anmeldung zum Senden abgelehnt. Passwort prüfen.');
    if (/ENOTFOUND|EAI_AGAIN|ECONNREFUSED|ETIMEDOUT/i.test(s)) throw new Error('Der Mailserver ist nicht erreichbar. Internet prüfen und noch einmal senden.');
    throw new Error('Senden fehlgeschlagen: ' + s.slice(0, 160));
  } finally { transport.close(); }
  const abgelegt = await gesendetAblegen(konto, passwort, roh);
  return { ok: true, messageId: info.messageId, abgelegt, an: msg.to };
}

/* Lesebestätigung (RFC 8098) – nur auf ausdrücklichen Klick, nie von selbst */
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
    ...(n.message_id && !String(n.message_id).startsWith('ohne-id:') ? [`In-Reply-To: ${n.message_id}`, `References: ${n.message_id}`] : []),
    'MIME-Version: 1.0', 'Auto-Submitted: auto-replied', 'X-Mailer: Postkontor (JK Soft)',
    `Content-Type: multipart/report; report-type=disposition-notification; boundary="${grenze}"`, '',
    `--${grenze}`, 'Content-Type: text/plain; charset=utf-8', 'Content-Transfer-Encoding: base64', '',
    Buffer.from(text, 'utf8').toString('base64').replace(/.{76}/g, '$&\r\n'), '',
    `--${grenze}`, 'Content-Type: message/disposition-notification', '',
    'Reporting-UA: Postkontor; JK Soft', `Final-Recipient: rfc822;${konto.adresse}`,
    ...(n.message_id && !String(n.message_id).startsWith('ohne-id:') ? [`Original-Message-ID: ${n.message_id}`] : []),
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

module.exports = { senden, nachricht, adressenPruefen, mitSignatur, lesebestaetigung, lesebestaetigungRoh };
