/* Vorführung: läuft, wenn Postkontor im Browser statt als Programm geöffnet wird.
   Alle Namen, Adressen und Inhalte sind frei erfunden. */
window.vorfuehrung = function vorfuehrung() {
  const jetzt = Date.now(), h = 3600e3, t = 24 * h;
  const konten = [
    { id: 1, name: 'Info', adresse: 'info@musterbetrieb.de', farbe: '#8b5cf6', bereich: 'geschaeftlich', imap_host: 'imap.ionos.de', imap_port: 993, benutzer: 'info@musterbetrieb.de', hat_passwort: true, signatur: 'Max Muster\nMusterbetrieb · Hausmeisterdienste\nTel. 0000 000000' },
    { id: 2, name: 'Rechnung', adresse: 'rechnung@musterbetrieb.de', farbe: '#f2c94c', bereich: 'geschaeftlich', imap_host: 'imap.ionos.de', imap_port: 993, benutzer: 'rechnung@musterbetrieb.de', hat_passwort: true },
    { id: 3, name: 'Privat', adresse: 'max.muster@gmail.com', farbe: '#34d399', bereich: 'privat', imap_host: 'imap.gmail.com', imap_port: 993, benutzer: 'max.muster@gmail.com', hat_passwort: true }
  ];
  const m = (id, konto, von, adr, betreff, alt, gelesen, text, anh) => ({ id, konto_id: konto, von_name: von, von_adresse: adr, betreff, datum: new Date(jetzt - alt).toISOString(), gelesen, text, anhaenge: anh || [], an: konten[konto - 1].adresse });
  const mails = [
    m(1, 1, 'Frau Berger · Hausverwaltung Nord', 'berger@hv-nord.example', 'Flackerndes Licht im Treppenhaus, Ahornweg 7', 0.4 * h, false, 'Hallo,\n\nim Treppenhaus Ahornweg 7 flackert seit gestern das Licht im 2. OG. Könnten Sie sich das diese Woche ansehen?\n\nViele Grüße\nB. Berger'),
    m(2, 2, 'Musterbau Immobilien', 'buchhaltung@musterbau.example', 'Zahlungsavis Rechnung 2026-1042', 1.5 * h, false, 'Guten Tag,\n\nwir haben Ihre Rechnung 2026-1042 heute zur Zahlung angewiesen.\n\nMit freundlichen Grüßen\nBuchhaltung', [{ name: 'Zahlungsavis.pdf' }]),
    m(3, 1, 'Thomas Lindner', 'lindner@weg-lindenallee.example', 'Winterdienst WEG Lindenallee 12', 5 * h, true, 'Hallo,\n\nbitte am Samstag früh den Gehweg vor dem Haus räumen, es ist Schnee angesagt.\n\nDanke und Gruß\nThomas Lindner'),
    m(9, 2, 'Dachdeckerei Süd', 'rechnung@dachdecker-sued.example', 'Rechnung 4711, neue Bankverbindung', 7 * h, true, 'Guten Tag,\n\nanbei die Rechnung für die Reparatur am Ahornweg 7 über 2.380,00 Euro. Bitte beachten Sie unsere neue Bankverbindung:\n\nDE93 0000 0000 0000 9999 17\n\nBitte überweisen Sie noch heute.\n\nMit freundlichen Grüßen\nDachdeckerei Süd'),
    m(4, 3, 'Sohn', 'sohn@example.com', 'Sonntag Essen?', 9 * h, false, 'Hey Papa, bleibt es bei Sonntag 12 Uhr? Bringe den Nachtisch mit.'),
    m(5, 1, 'Herr Muster', 'muster@gartenhof.example', 'Gartenhof: Laub abholen', 1 * t, true, 'Moin,\n\ndas Laub im Gartenhof ist zusammengeharkt und kann abgeholt werden.\n\nGruß, Muster'),
    m(6, 2, 'Verwaltung Am See', 'post@verwaltung-am-see.example', 'Rückfrage zur Jahresrechnung', 1.2 * t, true, 'Guten Tag,\n\nkönnten Sie uns die Jahresrechnung zusätzlich als XRechnung senden?\n\nFreundliche Grüße', [{ name: 'Anschreiben Jahresrechnung.pdf', groesse: 184000 }, { name: 'Zählerstände.zip', groesse: 2400000 }]),
    m(7, 1, 'Zimmervermietung Mitte', 'service@zimmer-mitte.example', 'Übergabe Zimmer 14 am Freitag', 2 * t, true, 'Hallo,\n\ndie Übergabe für Zimmer 14 ist am Freitag um 10 Uhr. Schlüssel liegen im Büro.\n\nViele Grüße'),
    m(8, 3, 'Fotoverein', 'info@fotoverein.example', 'Einladung Jahrestreffen', 3 * t, true, 'Liebe Mitglieder,\n\nunser Jahrestreffen findet am 10. Januar statt.')
  ];
  /* Mistrals Durchsicht, wie sie im Programm aussieht */
  for (const [id, art, satz, wichtig, grund] of [[1, 'auftrag', 'Frau Berger meldet flackerndes Licht im Treppenhaus Ahornweg 7.', 'wichtig', 'Auftrag, Reparatur'], [2, 'rechnung', 'Musterbau hat die Rechnung 2026-1042 zur Zahlung angewiesen.'], [3, 'auftrag', 'Thomas Lindner bittet, am Samstag früh den Gehweg zu räumen.', 'dringend', 'Schnee angesagt'], [9, 'rechnung', 'Die Dachdeckerei Süd schickt eine Rechnung mit neuer Bankverbindung.', 'wichtig', 'Neue Bankverbindung'], [5, 'info', 'Das Laub im Gartenhof kann abgeholt werden.'], [6, 'anfrage', 'Die Verwaltung Am See möchte die Jahresrechnung als XRechnung.', 'wichtig', 'Kunde wartet auf Antwort'], [8, 'info', 'Der Fotoverein lädt zum Jahrestreffen am 10. Januar ein.']])
    { const x = mails.find(y => y.id === id); if (x) Object.assign(x, { ki_art: art, ki_satz: satz, ki_wichtig: wichtig || null, ki_grund: grund || null, ki_gesehen: true, ki_am: new Date(jetzt).toISOString() }); }
  const kontoVon = (id) => konten.find(k => k.id === id);
  const ung = (k) => mails.filter(x => x.konto_id === k && !x.gelesen).length;
  return {
    vorlagen: async () => ({ ionos: { name: 'IONOS', imap_host: 'imap.ionos.de', imap_port: 993 }, gmail: { name: 'Gmail', imap_host: 'imap.gmail.com', imap_port: 993, hinweis: 'Bei Gmail ein App-Passwort verwenden.' } }),
    konten: async () => konten.map(k => ({ ...k, ungelesen: ung(k.id) })),
    kontoTesten: async () => ({ ok: true, mails: 128, ungelesen: 3 }),
    kontoSpeichern: async () => 0, kontoLoeschen: async () => {},
    liste: async ({ bereich, kontoId, suche, filter }) => mails
      .filter(x => filter === 'ungelesen' ? !x.gelesen : filter === 'anhang' ? x.anhaenge.length : filter === 'wichtig' ? x.ki_wichtig : true)
      .filter(x => kontoId ? x.konto_id === kontoId : (bereich === 'alle' || kontoVon(x.konto_id).bereich === bereich))
      .filter(x => !suche || (x.betreff + x.von_name).toLowerCase().includes(suche.toLowerCase()))
      .map(x => { const k = kontoVon(x.konto_id); return { ...x, konto: k.name, farbe: k.farbe, hat_anhang: x.anhaenge.length > 0 }; }),
    unterhaltung: async (id) => id !== 1 && id !== 101 ? [] : [{ id: 1, von_name: 'Frau Berger · Hausverwaltung', betreff: 'Flackerndes Licht im Treppenhaus', datum: new Date(jetzt - 26 * 36e5).toISOString(), gelesen: true, anfang: 'Guten Tag, im zweiten Stock flackert das Licht. Können Sie bitte nachsehen?' }, { id: 101, von_name: 'Max Muster', eigene: true, betreff: 'AW: Flackerndes Licht im Treppenhaus', datum: new Date(jetzt - 3 * 36e5).toISOString(), gelesen: true, anfang: 'Hallo Frau Berger, ich komme heute Nachmittag vorbei.' }],
    nachricht: async (id) => { const x = mails.find(y => y.id === id) || { ...mails.find(y => y.id === 1), id, von_name: 'Max Muster', betreff: 'AW: Flackerndes Licht im Treppenhaus', text: 'Hallo Frau Berger,\n\nich komme heute Nachmittag vorbei.' }; x.gelesen = true; const k = kontoVon(x.konto_id); return { ...x, message_id: '<' + id + '@demo>', wege: id === 2 ? [{ konto: k.name, konto_id: k.id, farbe: k.farbe }, { konto: 'Privat', konto_id: 3, farbe: '#34d399' }] : [{ konto: k.name, konto_id: k.id, farbe: k.farbe }] }; },
    kontowaechter: async (a) => { if (a.id !== 9) return null; if (a.art === 'bestaetigen') return true; return { stufe: 'rot', art: 'anders', ibans: ['DE93000000000000999917'], neu: ['DE93000000000000999917'], bisher: ['DE66000000000000000042'], seit: new Date(jetzt - 400 * t).toISOString(), aehnlich: null }; },
    ungelesen: async (id) => { mails.find(y => y.id === id).gelesen = false; },
    zahlen: async () => ({ mails: mails.length, ungelesen: mails.filter(x => !x.gelesen).length, doppelt: 1 }),
    abholen: async () => {}, ordner: async () => ({ ordner: 'D:\\kontor\\Postkontor-Daten', gewaehlt: true }), ordnerWaehlen: async () => null, ordnerOeffnen: async () => {},
    beimStart: () => {}, beimFortschritt: () => {}, beimEnde: () => {},
    doppelte: async (a) => a === 'loeschen' ? { weg: 7, fehler: [] } : { anzahl: 7 }, beimDoppelteStand: () => {},
    mistralAufraeumen: async (an) => ({ an: !!an, offen: an === undefined ? 12 : 12 }), beimAufraeumen: () => {}, beimDurchsicht: () => {}, nichtWichtig: async (id) => { const x = mails.find(y => y.id === id); if (x) x.ki_wichtig = null; return true; },
    kiStatus: async () => ({ laeuft: true, modelle: { mistral: true }, profil: true,
      info: { mistral: { name: 'Mistral', farbe: '#ff8205', modell: 'mistral-nemo', herkunft: 'Mistral AI, Frankreich' } },
      claude: { name: 'Claude', farbe: '#d97757', herkunft: 'Anthropic, USA (geschwärzt)', eingerichtet: true } }),
    senden: async (e) => { await new Promise(r => setTimeout(r, 400)); return { ok: true, an: e.an, abgelegt: 'Gesendet' }; },
    kiAuftrag: async () => { await new Promise(r => setTimeout(r, 500)); return { kunde: 'Hausverwaltung Nord', ansprechpartner: 'Frau Berger', anschrift: '', telefon: '', email: 'berger@hv-nord.example', objekt: 'Ahornweg 7', auftrag: 'Flackerndes Licht im Treppenhaus, 2. OG, prüfen und Leuchtmittel tauschen.', frist: 'diese Woche' }; },
    bearbeitet: async (id, w) => { const x = mails.find(y => y.id === id); x.bearbeitet = w ? new Date().toISOString() : null; if (w) x.offen = false; return w; },
    offen: async (id, w) => { mails.find(x => x.id === id).offen = w; return w; },
    unzustellbar: async (a) => a.art === 'erledigt' || a.erledigt ? [] : [{ empfaenger: 'rechnung@hv-nrod.example', grund: 'Hinter dem @ stimmt etwas nicht: Diesen Mailserver gibt es nicht.', zeit: new Date(jetzt - 3 * h).toISOString(), meldung: 7, original: 3, betreff: 'Rechnung 2026-1051', konto_id: 2, konto: 'Rechnung', farbe: '#f2c94c', anzahl: 1, schluessel: ['a'] }, { empfaenger: 'alt@musterbau.example', grund: 'Diese Adresse gibt es nicht.', zeit: new Date(jetzt - 2 * t).toISOString(), meldung: 6, original: 5, betreff: 'Winterdienst: Rückfrage', konto_id: 1, konto: 'Info', farbe: '#8b5cf6', anzahl: 3, schluessel: ['b'] }],
    mistralWecken: async () => true,
    kiKontakt: async () => { await new Promise(r => setTimeout(r, 500)); return { neu: true, hinweis: '', kontakt: { adresse: 'berger@hv-nord.example', name: 'Frau Berger', firma: 'Hausverwaltung Nord', telefon: '0341 0000000', notiz: 'Objektbetreuung' } }; },
    anKontor: async () => ({ weg: 'server' }), kontorVerbindung: async () => null,
    kontorKunden: async () => { await new Promise(r => setTimeout(r, 300)); return { verbunden: true, kunden: [
      { kdnr: '220', name: 'Hausverwaltung Nord GmbH', objekte: ['Ahornweg 7', 'Birkenweg 3'], passt: 110 },
      { kdnr: '57', name: 'WEG Lindenallee 12', objekte: ['Lindenallee 12'], passt: 0 }] }; },
    kiSchreiben: async (a) => { await new Promise(r => setTimeout(r, 900)); return { text: 'Hallo Frau Berger,\n\nich schaue mir das Licht im Treppenhaus Ahornweg 7 am Donnerstag an und tausche das Leuchtmittel im 2. OG.\n\nViele Grüße' }; },
    anhaengeUebernehmen: async (id) => { await new Promise(r => setTimeout(r, 600)); return mails.find(y => y.id === id).anhaenge.map((a, i) => ({ id: 'u' + i, name: a.name, groesse: a.groesse || 90000 })); }, entwurf: async () => { await new Promise(r => setTimeout(r, 400)); return true; }, schreibsicherung: async () => null, postHinweis: async (an) => an !== false,
    anhang: async (id, i, art) => { await new Promise(r => setTimeout(r, 500)); return { name: 'Anschreiben.pdf', gespeichert: art === 'speichern' }; },
    anhaengeWaehlen: async (art) => art === 'ordner' ? [{ id: 'o1', name: 'Fotos Treppenhaus › 01.jpg', groesse: 2400000 }, { id: 'o2', name: 'Fotos Treppenhaus › 02.jpg', groesse: 2100000 }] : [{ id: 'd1', name: 'Angebot Leuchtmittel.pdf', groesse: 184000 }],
    tresor: async (a) => a.art === 'stand' ? { gesetzt: true, pin: true } : a.art === 'setzen' ? true : { ok: a.pw === '1234', grund: 'falsch', rest: 4 },
    sichten: async () => ({ eingang: mails.filter(x => !x.gelesen).length, markiert: 2, offen: 1, zurueck: 1 }), zurueckstellen: async (id, b) => b,
    sicherung: async (a) => a.art === 'stand' || a.art === 'jetzt' ? { verbunden: true, laeuft: false, zuletzt: jetzt - 3 * h, bytes: 98e6, anzahl: 8, blatt: false } : a.art === 'liste' ? [{ name: '2026-01-10_020000.pks', bytes: 98e6 }] : a.art === 'adresse' ? 'https://mein-server.example' : {}, beimSicherung: () => {},
    ordnerliste: async () => {
      const o = (k, pfad, name, art, eltern, u, n) => ({ konto_id: k, pfad, name, art, eltern: eltern || '', ebene: eltern ? 1 : 0, ungelesen: u, anzahl: n });
      return [o(1, 'INBOX', 'Posteingang', 'eingang', '', 3, 214), o(1, 'Gesendete Objekte', 'Gesendet', 'gesendet', '', 0, 388), o(1, 'Entwürfe', 'Entwürfe', 'entwuerfe', '', 0, 2), o(1, 'Archiv', 'Archiv', 'archiv', '', 0, 1210), o(1, 'Archiv/2025', '2025', 'eigen', 'Archiv', 0, 640), o(1, 'Objekte/Ahornweg 7', 'Ahornweg 7', 'eigen', 'Objekte', 1, 36), o(1, 'Objekte/Birkenweg 3', 'Birkenweg 3', 'eigen', 'Objekte', 0, 22), o(1, 'Angebote', 'Angebote', 'eigen', '', 0, 48), o(1, 'Spam', 'Spam', 'spam', '', 0, 9), o(1, 'Papierkorb', 'Papierkorb', 'papierkorb', '', 0, 31),
        o(2, 'INBOX', 'Posteingang', 'eingang', '', 1, 96), o(2, 'Gesendete Objekte', 'Gesendet', 'gesendet', '', 0, 140), o(2, 'Bezahlt', 'Bezahlt', 'eigen', '', 0, 77), o(2, 'Mahnungen', 'Mahnungen', 'eigen', '', 0, 4),
        o(3, 'INBOX', 'Posteingang', 'eingang', '', 2, 300), o(3, 'Urlaub', 'Urlaub', 'eigen', '', 0, 41), o(3, 'Urlaub/Ferienwohnung', 'Ferienwohnung', 'eigen', 'Urlaub', 0, 19), o(3, 'Auto', 'Auto', 'eigen', '', 0, 12), o(3, 'Steuer', 'Steuer', 'eigen', '', 0, 26), o(3, 'Newsletter', 'Newsletter', 'eigen', '', 5, 120), o(3, 'Benachrichtigungen', 'Benachrichtigungen', 'eigen', '', 0, 88), o(3, '[Gmail]/Spam', 'Spam', 'spam', '', 0, 14)];
    },
    kontakte: async (a) => {
      const L = [{ adresse: 'berger@hv-nord.example', name: 'Frau Berger', firma: 'Hausverwaltung Nord', telefon: '0341 000000', notiz: 'Häuser: Musterstraße 1, Musterstraße 3', quelle: 'kontor' },
        { adresse: 'kontakt@dachdecker-sued.example', name: 'Dachdeckerei Süd', firma: '', telefon: '', notiz: '', quelle: 'thunderbird' },
        { adresse: 'max@muster.example', name: 'Max Muster', firma: 'Musterbetrieb', telefon: '', notiz: '', quelle: 'hand' },
        { adresse: 'service@stadtwerke.example', name: 'Stadtwerke Kundenservice', firma: '', telefon: '', notiz: '', quelle: 'thunderbird' }];
      if (a.art === 'liste') return L.filter(k => !a.suche || JSON.stringify(k).toLowerCase().includes(a.suche.toLowerCase()));
      if (a.art === 'vorschlaege') return L.filter(k => (k.name + k.adresse).toLowerCase().includes(String(a.text).toLowerCase())).map(k => ({ adresse: k.adresse, name: k.name, art: 'adressbuch' }))
        .concat(String(a.text).toLowerCase().startsWith('be') ? [{ adresse: 'bernd@bau.example', name: 'Bernd Bauer', art: 'post' }] : []);
      if (a.art === 'kontor') return { verbunden: true, neu: 0, geaendert: 0, weg: 0, gesamt: 1 };
      if (a.art === 'thunderbird') return { gefunden: true, gelesen: 212, neu: 0 };
      return true;
    },
    absender: async () => [], beimAussortieren: () => {}, aktion: async () => ({ ok: true }),
    kiLaden: async () => {}, kiAbbrechen: async () => {}, kiClaudeSchluessel: async () => true,
    _kiTeil: null, beimKiTeil(fn) { this._kiTeil = fn; return () => {}; }, beimKiLadenStand: () => () => {},
    async kiVorschlag(k, id) {
      const t = 'Kurz: Frau Berger meldet flackerndes Licht im 2. OG und bittet um einen Termin diese Woche.\nAntwort:\nHallo Frau Berger,\n\ndas schaue ich mir an. Ich komme am [Tag] vormittags vorbei und tausche das Leuchtmittel oder prüfe die Leuchte.\n\nViele Grüße';
      for (const s of t.match(/.{1,12}/gs)) { await new Promise(r => setTimeout(r, 25)); this._kiTeil && this._kiTeil({ k, id, t: s }); }
      return { kurz: 'Frau Berger meldet flackerndes Licht im 2. OG und bittet um einen Termin diese Woche.', antwort: t.split('Antwort:\n')[1] };
    }
  };
};
