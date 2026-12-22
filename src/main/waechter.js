/* Postkontor – Wächter: hält je Konto eine Verbindung zum Posteingang offen (IMAP IDLE).
   Der Server meldet neue Post dann von selbst, statt dass Postkontor alle paar Minuten fragt. Liest nur.
   Reißt die Verbindung ab, wird sie mit wachsender Pause neu aufgebaut. Das Abholen im Takt bleibt als Netz darunter. */
'use strict';

function waechter({ verbindung, neuePost, melden = () => {}, ruhe = 1000, pausen = [15, 30, 60, 120, 300, 600].map(s => s * 1000), pauseAnmeldung = 30 * 60 * 1000 }) {
  const posten = new Map();   // Konto-Kennung → { c, uhr, sammeln, versuch, aus }

  async function verbinden(p) {
    if (p.aus) return;
    const c = p.c = verbindung(p.konto, p.passwort, { maxIdleTime: 9 * 60 * 1000, autoIdleDelay: 1000 });
    let seit = 0, erledigt = false;
    const weg = (e) => {
      if (erledigt) return; erledigt = true; try { c.close(); } catch {}
      if (p.aus || p.c !== c) return;
      if (seit && Date.now() - seit > 5 * 60 * 1000) p.versuch = 0;
      const anmeldung = !!(e && e.authenticationFailed);
      const pause = anmeldung ? pauseAnmeldung : pausen[Math.min(p.versuch, pausen.length - 1)]; p.versuch++;
      if (p.versuch === 1 || anmeldung) melden(`Wächter ${p.konto.name}: ${anmeldung ? 'Anmeldung abgelehnt' : 'Verbindung weg'}, neuer Versuch in ${Math.round(pause / 1000)} s`);
      p.uhr = setTimeout(() => verbinden(p), pause);
    };
    c.on('close', () => weg());
    c.on('exists', (d) => { if (seit && d.count > d.prevCount) klingeln(p); });
    try {
      await c.connect();
      await c.mailboxOpen('INBOX', { readOnly: true });
      if (p.aus) { c.close(); return; }
      seit = Date.now();
      if (p.warDa) klingeln(p);   // während der Unterbrechung kann etwas gekommen sein
      p.warDa = true;
      c.idle().catch(() => {});
    } catch (e) { weg(e); }
  }
  /* Kommen mehrere Mails kurz nacheinander, wird einmal abgeholt */
  function klingeln(p) { clearTimeout(p.sammeln); p.sammeln = setTimeout(() => { if (!p.aus) neuePost(p.konto.id); }, ruhe); }

  function anhalten() {
    for (const p of posten.values()) { p.aus = true; clearTimeout(p.uhr); clearTimeout(p.sammeln); try { p.c && p.c.close(); } catch {} }
    posten.clear();
  }
  /* liste: [{ konto, passwort }] – ersetzt alle bisherigen Verbindungen */
  function starten(liste) {
    anhalten();
    for (const { konto, passwort } of liste) { const p = { konto, passwort, versuch: 0, aus: false }; posten.set(konto.id, p); verbinden(p); }
  }
  return { starten, anhalten };
}

module.exports = { waechter };
