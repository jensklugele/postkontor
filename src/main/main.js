'use strict';
/* Die Hilfen für automatische Prüfungen gibt es nur beim Entwickeln. Im fertigen Programm sind sie tot, sonst ließe sich darüber fremder Code einschleusen. */
if (require('electron').app.isPackaged) for (const n of Object.keys(process.env)) if (/^POSTKONTOR_/i.test(n)) delete process.env[n];
/* Postkontor – Hauptprozess. Fenster, Datenbank, Konten, Abholen.
   Passwörter werden mit dem Schlüsselbund des Betriebssystems verschlüsselt (Windows DPAPI, macOS Schlüsselbund)
   und nie im Klartext gespeichert. Postkontor ändert im Postfach nichts: es liest nur. */
const { app, BrowserWindow, ipcMain, safeStorage, shell, Menu, dialog, protocol, powerMonitor, Notification } = require('electron');
const ANZEIGE = require('./anzeige');
protocol.registerSchemesAsPrivileged([{ scheme: 'postmail', privileges: { standard: true, secure: true, supportFetchAPI: false, corsEnabled: false } }]);
const path = require('node:path');
const fs = require('node:fs');
const DB = require('./datenbank');
const POST = require('./abholen');
const ABLAGE = require('./ablage');
const KI = require('./ki');
const SENDEN = require('./senden');
const BRUECKE = require('./kontor-bruecke');
const AKTIONEN = require('./aktionen');
const ANHANG = require('./anhang');
const SICHERUNG = require('./sicherung');
const { schloss: SCHLOSS_BAU } = require('./schloss');
const { SCHLUESSELDATEI, zustand: VERSCHLUSS_ZUSTAND } = require('./verschluss');
const { waechter: WAECHTER } = require('./waechter');
const { tresor: TRESOR_BAU } = require('./tresor');

let fenster = null, db = null, laeuft = false, umzug = false;
const EINST = () => ABLAGE.einstellungen(path.join(app.getPath('userData'), 'einstellungen.json'));
const STANDARD_ORDNER = () => path.join(app.getPath('userData'), 'Postkontor-Daten');
const ICO = path.join(__dirname, 'assets', 'Postkontor.ico');

/* Der gewählte Datenordner – oder der Standard im Benutzerprofil, solange keiner gewählt ist */
function datenOrdner() { return EINST().lesen().datenOrdner || STANDARD_ORDNER(); }

/* ---------- Schloss: die Mail-Datenbank liegt verschlüsselt auf der Festplatte ---------- */
let schlossHinweis = null;
function notfallcode(neuer) {
  const s = EINST().lesen().sicherung || {};
  if (neuer) { const c = SICHERUNG.rein(neuer).match(/.{6}/g).join('-'); if (!s.code || SICHERUNG.rein(entschluesseln(s.code)) !== SICHERUNG.rein(c)) EINST().schreiben({ sicherung: { ...s, code: verschluesseln(c), blatt: true } }); return SICHERUNG.rein(c); }
  if (s.code) return SICHERUNG.rein(entschluesseln(s.code));
  const c = SICHERUNG.neuerCode(); EINST().schreiben({ sicherung: { ...s, code: verschluesseln(c), blatt: false } }); return SICHERUNG.rein(c);
}
/* Kleines Fenster zum Eintippen des Notfallcodes. Es hat keinerlei Zugriff auf das Programm, die Eingabe kommt über den Fenstertitel zurück. */
function notfallcodeFragen({ falsch }) {
  return new Promise((ja) => {
    const f = new BrowserWindow({ width: 560, height: 400, resizable: false, minimizable: false, maximizable: false, title: 'Postkontor', backgroundColor: '#120b1c', autoHideMenuBar: true, webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false } });
    let wert = null; f.on('page-title-updated', (e, t) => { if (!t.startsWith('CODE:')) return; e.preventDefault(); if (t.length > 5) { try { wert = SICHERUNG.rein(t.slice(5)); } catch { f.webContents.executeJavaScript('nochmal()').catch(() => {}); return; } } f.close(); }); f.on('closed', () => ja(wert));
    f.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(`<!doctype html><html lang="de"><meta charset="utf-8"><title>Postkontor</title><style>body{font:16px/1.5 "Segoe UI",-apple-system,sans-serif;background:#120b1c;color:#efe8f7;margin:28px}h1{font-size:22px;margin:0 0 10px}label{display:block;margin:18px 0 6px}input{width:100%;box-sizing:border-box;font:18px Consolas,monospace;padding:10px;border-radius:8px;border:1px solid #7c4dbd;background:#1d1230;color:#fff;text-transform:uppercase}button{font:inherit;padding:9px 18px;border-radius:8px;border:1px solid #7c4dbd;background:transparent;color:#fff;margin:18px 8px 0 0}button[type=submit]{background:#7c3aed}#f{color:#ffb4b4;min-height:1.5em;margin:6px 0 0}</style><h1>Deine Mails sind verschlüsselt</h1>Sie gehören zu einem anderen Rechner oder zu einem neu eingerichteten Windows. Mit dem Notfallcode von deinem Notfallblatt lassen sie sich hier öffnen.<form><label for="c">Notfallcode</label><input id="c" autofocus autocomplete="off" spellcheck="false" placeholder="ABCDEF-GHJKMN-…"><p id="f" role="alert">${falsch ? 'Dieser Code passt nicht zu diesen Mails.' : ''}</p><button type="submit">Öffnen</button><button type="button" id="x">Abbrechen</button></form><script>let n=0;const s=t=>{document.title='CODE:'+t};function nochmal(){document.title='Postkontor';document.getElementById('f').textContent='Der Code hat fünf Gruppen mit je sechs Zeichen.'}document.forms[0].onsubmit=e=>{e.preventDefault();s(document.getElementById('c').value||'-')};document.getElementById('x').onclick=()=>s('')</script>`));
  });
}
const SCHLOSS = SCHLOSS_BAU({ packen: (t) => verschluesseln(t), auspacken: (t) => entschluesseln(t), verfuegbar: () => safeStorage.isEncryptionAvailable(), code: notfallcode, fragen: notfallcodeFragen });
/* Datenordner öffnen: Schlüssel holen, eine noch offene Datenbank einmalig verschlüsseln */
async function dbAuf(o) {
  const k = await SCHLOSS.fuer(o), db0 = path.join(o, 'datenbank'); if (!k) return DB.oeffnen({ ordner: db0 });
  try {
    const t = Date.now(), r = await SCHLOSS.umziehen(o, k, async (ort, key) => { const d = await DB.oeffnen({ ordner: ort, schluessel: key }); try { await d.zahlen(); } finally { await d.schliessen(); } });
    if (r) { schlossHinweis = 'Deine Mails liegen jetzt verschlüsselt auf der Festplatte.'; protokollZeile(`Mails verschlüsselt: ${r.dateien} Dateien, ${Math.round(r.bytes / 1048576)} MB in ${((Date.now() - t) / 1000).toFixed(0)} s`); }
  } catch (e) {
    /* Verschlüsseln ging nicht: Die Post muss trotzdem lesbar bleiben. Beim nächsten Start wird es wieder versucht. */
    if (VERSCHLUSS_ZUSTAND(db0) !== 'offen') throw e;
    protokollZeile('Mails verschlüsseln ging nicht: ' + e.message); schlossHinweis = 'Deine Mails konnten noch nicht verschlüsselt werden: ' + e.message;
    return DB.oeffnen({ ordner: db0 });
  }
  return DB.oeffnen({ ordner: db0, schluessel: k });
}
async function alteStaendeVerschliessen() {
  for (const o of new Set([datenOrdner(), STANDARD_ORDNER()])) { try { const k = await SCHLOSS.fuer(datenOrdner()); if (!k || !fs.existsSync(o)) continue; if (o !== datenOrdner() && !fs.existsSync(path.join(o, SCHLUESSELDATEI)) && VERSCHLUSS_ZUSTAND(path.join(o, 'datenbank')) !== 'leer') { await SCHLOSS.umziehen(o, await SCHLOSS.fuer(o), async (ort, key) => { const d = await DB.oeffnen({ ordner: ort, schluessel: key }); await d.schliessen(); }); protokollZeile('Früherer Datenordner verschlüsselt'); }
    const n = await SCHLOSS.nebenan(o, o === datenOrdner() ? k : await SCHLOSS.fuer(o)); if (n) protokollZeile(`${n} ältere${n === 1 ? 'r Stand' : ' Stände'} verschlüsselt`); } catch (e) { protokollZeile('Älteren Stand verschlüsseln ging nicht: ' + e.message); } }
}

async function datenbankOeffnen() {
  const o = datenOrdner();
  if (EINST().lesen().datenOrdner && !fs.existsSync(o)) {
    /* Gewählter Ordner fehlt (z. B. Laufwerk nicht da): NICHT still eine leere Datenbank anlegen */
    const w = dialog.showMessageBoxSync({ type: 'warning', title: 'Postkontor', buttons: ['Beenden', 'Leeren Ordner neu anlegen'], defaultId: 0, cancelId: 0,
      message: 'Der Datenordner von Postkontor ist nicht erreichbar.', detail: o + '\n\nIst das Laufwerk angeschlossen? Zum Schutz deiner Daten legt Postkontor dort nicht einfach neue, leere Daten an.' });
    if (w === 0) { app.quit(); return false; }
  }
  fs.mkdirSync(o, { recursive: true });
  try { db = await dbAuf(o); }
  catch (e) {
    dialog.showMessageBoxSync({ type: 'warning', title: 'Postkontor', buttons: ['Beenden'], message: 'Die Mails in diesem Ordner lassen sich nicht öffnen.', detail: e.message + '\n\n' + o + '\n\nEs wurde nichts gelöscht oder verändert.' });
    app.quit(); return false;
  }
  return true;
}

/* Speicherort wechseln: kopieren, am neuen Ort öffnen und prüfen, erst dann umstellen. Alter Ordner bleibt liegen. */
async function ordnerWechseln(gewaehlt, { vorhandeneNutzen = null } = {}) {
  if (laeuft) throw new Error('Gerade werden Mails abgeholt. Bitte kurz warten und dann noch einmal.');
  const alt = datenOrdner(), ziel = ABLAGE.zielOrdner(gewaehlt);
  if (ABLAGE.liegtIn(app.getAppPath(), ziel)) throw new Error('Dieser Ordner gehört zum Programm selbst. Bitte einen anderen wählen' + (process.platform === 'win32' ? ', z. B. D:\\kontor.' : ', z. B. einen Ordner in „Dokumente“.'));
  if (path.resolve(alt).toLowerCase() === path.resolve(ziel).toLowerCase()) return { ordner: ziel, unveraendert: true };
  const zielHatDaten = !ABLAGE.istLeerOderNeu(ziel);
  if (zielHatDaten && vorhandeneNutzen === null) {
    const w = dialog.showMessageBoxSync(fenster, { type: 'question', title: 'Postkontor', buttons: ['Abbrechen', 'Vorhandene Daten verwenden'], defaultId: 1, cancelId: 0,
      message: 'In diesem Ordner liegen schon Postkontor-Daten.', detail: ziel + '\n\nZum Beispiel nach einem Rechnerwechsel. Sollen diese verwendet werden? Die aktuellen Daten bleiben am alten Ort unverändert liegen.' });
    if (w === 0) return null;
    vorhandeneNutzen = true;
  }
  umzug = true;
  const zahlenVorher = await db.zahlen();
  await db.schliessen(); db = null;
  try {
    if (!zielHatDaten) ABLAGE.kopieren(alt, ziel);
    const neu = await dbAuf(ziel);
    const zahlenNachher = await neu.zahlen();
    if (!zielHatDaten && zahlenNachher.mails !== zahlenVorher.mails) { await neu.schliessen(); throw new Error('Die Kopie ist unvollständig. Es bleibt beim alten Ordner.'); }
    db = neu;
    EINST().schreiben({ datenOrdner: ziel });
    ABLAGE.schmuecken(ziel, ICO);
    return { ordner: ziel, alt, kopiert: !zielHatDaten, mails: zahlenNachher.mails };
  } catch (e) {
    if (!db) db = await dbAuf(alt);   // zurück zum alten Stand
    throw e;
  } finally { umzug = false; }
}

function verschluesseln(t) {
  if (!safeStorage.isEncryptionAvailable()) throw new Error('Auf diesem Rechner ist keine sichere Ablage für Passwörter verfügbar. Ohne sie speichert Postkontor kein Passwort.');
  return safeStorage.encryptString(String(t)).toString('base64');
}
function entschluesseln(b) { return safeStorage.decryptString(Buffer.from(b, 'base64')); }

/* „imap://imap.ionos.de“, „imaps://imap.ionos.de:993/“ oder „ imap.ionos.de “ werden zu „imap.ionos.de“ */
function serverName(s) {
  return String(s || '').trim().replace(/\s*\(.*\)\s*$/, '').replace(/^[a-z]+:\/\//i, '').replace(/[/?#].*$/, '').replace(/:\d+$/, '').trim().toLowerCase();
}

function pruefeKonto(k) {
  k = { ...k, imap_host: serverName(k.imap_host), smtp_host: serverName(k.smtp_host) };
  const fehler = [];
  if (!k.name || !k.name.trim()) fehler.push('Name fehlt');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(k.adresse || '')) fehler.push('E-Mail-Adresse ungültig');
  if (!k.imap_host) fehler.push('IMAP-Server fehlt');
  if (!['geschaeftlich', 'privat'].includes(k.bereich)) fehler.push('Bereich wählen');
  if (!/^#[0-9a-f]{6}$/i.test(k.farbe || '')) fehler.push('Farbe ungültig');
  if (fehler.length) throw new Error(fehler.join(', '));
  const smtp_host = (k.smtp_host || '').trim() || String(k.imap_host).replace(/^imap\./i, 'smtp.');
  return { ...k, name: k.name.trim(), benutzer: (k.benutzer || k.adresse).trim(), imap_port: Number(k.imap_port) || 993, smtp_host, smtp_port: Number(k.smtp_port) || 465,
    signatur: String(k.signatur || '').slice(0, 4000), absendername: String(k.absendername || '').trim().slice(0, 120) };
}

function melden(kanal, daten) { if (fenster && !fenster.isDestroyed()) fenster.webContents.send(kanal, daten); }

/* Alle 10 Minuten abholen (dazwischen meldet der Wächter neue Post sofort). Jedes Abholen (auch per Knopf) startet die Uhr neu; die Zeitleiste im Banner zeigt sie an. */
const TAKT = Number(process.env.POSTKONTOR_TAKT_MS) || 10 * 60 * 1000;
let naechstes = 0, taktUhr = null;
function planen() {
  clearTimeout(taktUhr); naechstes = Date.now() + TAKT;
  taktUhr = setTimeout(() => { allesAbholen().catch(() => {}); }, TAKT);
  melden('post:takt', { naechstes, takt: TAKT });
}

/* Kurzes Protokoll jeder Abholung im Datenordner (die letzten 400 Zeilen), damit man sieht, was wirklich geladen wird */
function protokollZeile(text) {
  try { const datei = path.join(datenOrdner(), 'abholen-protokoll.txt'); let alt = []; try { alt = fs.readFileSync(datei, 'utf8').split('\n'); } catch {}
    fs.writeFileSync(datei, [...alt, `${new Date().toLocaleString('de-DE')}  ${text}`].slice(-400).join('\n')); } catch {}
}
function protokoll(ergebnisse) {
  try {
    const datei = path.join(datenOrdner(), 'abholen-protokoll.txt');
    const zeilen = [`${new Date().toLocaleString('de-DE')}`];
    for (const e of ergebnisse || []) {
      const summe = (e.ordner || []).reduce((s, o) => ({ g: s.g + o.geladen, v: s.v + o.verknuepft, ms: s.ms + o.ms }), { g: 0, v: 0, ms: 0 });
      zeilen.push(`  ${e.konto}: ${summe.g} neu geladen, ${summe.v} nur verknüpft, ${Math.round(summe.ms / 100) / 10} s${e.fehler ? ' · FEHLER ' + e.fehler : ''}${e.hinweis ? ' · ' + e.hinweis : ''}`);
      for (const o of e.ordner || []) if (o.geladen || o.verknuepft || o.ms > 3000) zeilen.push(`    ${o.ordner}: ab UID ${o.ab}, ${o.geladen} geladen, ${o.verknuepft} verknüpft, ${Math.round(o.ms / 100) / 10} s`);
    }
    let alt = []; try { alt = fs.readFileSync(datei, 'utf8').split('\n'); } catch {}
    fs.writeFileSync(datei, [...alt, ...zeilen].slice(-400).join('\n'));
  } catch { /* Protokoll ist nur zur Kontrolle */ }
}

/* Eigene Einordnungsregeln aus dem Datenordner (einordnung.txt) übernehmen */
async function regelnLaden() {
  try { const datei = path.join(datenOrdner(), 'einordnung.txt'); if (fs.existsSync(datei)) await db.regelnUebernehmen(fs.readFileSync(datei, 'utf8')); } catch {}
}
/* Eine Wahrheit: Kunden und Verwaltungen werden in Kontor gepflegt, das Adressbuch richtet sich danach.
   Ohne Verbindung bleibt einfach der letzte Stand stehen. */
let kontorAbgleichLaeuft = null, kontorStand = null;
function kontorAdressen() {
  if (!db || umzug) return Promise.resolve(null);
  return kontorAbgleichLaeuft ||= (async () => {
    const e = EINST().lesen().kontor || null;
    const liste = await BRUECKE.adressbuch(e && e.adresse && e.schluessel ? { adresse: e.adresse, schluessel: entschluesseln(e.schluessel) } : null);
    if (!liste) return { verbunden: false };
    const r = await db.kontakteAusKontor(liste);
    kontorStand = Date.now();
    if (r.neu || r.geaendert || r.weg) protokollZeile(`Adressbuch aus Kontor: ${r.neu} neu, ${r.geaendert} geändert, ${r.weg} entfernt`);
    return { verbunden: true, ...r };
  })().finally(() => { kontorAbgleichLaeuft = null; });
}
/* ---------- Sicherung außer Haus: einmal am Tag, verschlüsselt, auf den eigenen Server ---------- */
let sichertGerade = null;
function sicherungZugang() {
  const e = EINST().lesen(), k = e.kontor; if (!k || !k.adresse || !k.schluessel) return null;
  let code; if (e.sicherung && e.sicherung.code) code = entschluesseln(e.sicherung.code);
  else { code = SICHERUNG.neuerCode(); EINST().schreiben({ sicherung: { ...(e.sicherung || {}), code: verschluesseln(code), blatt: false } }); }
  return { adresse: k.adresse, schluessel: entschluesseln(k.schluessel), code };
}
function sicherungMerken(patch) { EINST().schreiben({ sicherung: { ...(EINST().lesen().sicherung || {}), ...patch } }); melden('post:sicherung', sicherungStand()); }
function sicherungStand() {
  const e = EINST().lesen(), s = e.sicherung || {};
  return { verbunden: !!(e.kontor && e.kontor.adresse && e.kontor.schluessel), laeuft: !!sichertGerade, zuletzt: s.zuletzt || null, bytes: s.bytes || 0, anzahl: s.anzahl || 0, fehler: s.fehler || null, blatt: !!s.blatt };
}
function jetztSichern(vonHand = false) {
  if (sichertGerade) return sichertGerade;
  const s = EINST().lesen().sicherung || {};
  /* Von selbst nur, wenn der Server verbunden ist und gerade niemand am Rechner sitzt: Beim Packen steht die Datenbank ein paar Sekunden still.
     Ist seit 30 Stunden nichts gesichert, wird nicht länger gewartet. */
  const verbunden = !!((EINST().lesen().kontor || {}).adresse && (EINST().lesen().kontor || {}).schluessel);
  const ruhe = powerMonitor.getSystemIdleTime() >= 120 || Date.now() - (s.zuletzt || 0) > 30 * 3600e3;
  if (!vonHand && (!verbunden || !ruhe)) return Promise.resolve(null);
  if (!db || umzug || (!vonHand && (Date.now() - (s.zuletzt || 0) < 20 * 3600e3 || Date.now() - (s.versuch || 0) < 3600e3))) return Promise.resolve(null);
  return sichertGerade = (async () => {
    const z = sicherungZugang(); if (!z) throw new Error('Dafür braucht Postkontor die Verbindung zum eigenen Server („Verbindung zu Kontor …“).');
    sicherungMerken({ versuch: Date.now() });
    const r = await SICHERUNG.sichern(await db.paket(), z);
    protokollZeile(`Sicherung außer Haus: ${Math.round(r.bytes / 1048576)} MB verschlüsselt abgelegt (${r.anzahl} Stände)`);
    sichertGerade = null; sicherungMerken({ zuletzt: Date.now(), bytes: r.bytes, anzahl: r.anzahl, fehler: null });
    return r;
  })().catch((e) => { sichertGerade = null; protokollZeile('Sicherung außer Haus ging nicht: ' + e.message); sicherungMerken({ fehler: e.message }); throw e; });
}
/* Zurückholen: Die Sicherung kommt in einen eigenen Ordner und wird erst geöffnet und gezählt. Der jetzige Stand bleibt daneben liegen. */
async function sicherungZurueck({ adresse, code, name }) {
  if (laeuft) throw new Error('Gerade werden Mails abgeholt. Bitte kurz warten und dann noch einmal.');
  const daten = await SICHERUNG.holen({ adresse, code, name });
  const o = datenOrdner(), ziel = path.join(o, 'datenbank'), neu = path.join(o, 'datenbank-aus-sicherung-' + Date.now());
  const schluessel = await SCHLOSS.fuer(o), probe = await DB.oeffnen({ ordner: neu, paket: daten, schluessel }); const mails = (await probe.zahlen()).mails; await probe.schliessen();
  umzug = true; WACHE.anhalten();
  const alt = path.join(o, 'datenbank-vor-zurueckholen-' + Date.now());
  try {
    await db.schliessen(); db = null;
    fs.renameSync(ziel, alt);
    try { fs.renameSync(neu, ziel); } catch (e) { fs.renameSync(alt, ziel); throw e; }
    db = await dbAuf(o);
  } catch (e) { if (!db) db = await dbAuf(o); throw e; }
  finally { umzug = false; wacheStellen().catch(() => {}); }
  EINST().schreiben({ sicherung: { ...(EINST().lesen().sicherung || {}), code: verschluesseln(SICHERUNG.rein(code)), blatt: true } });
  await SCHLOSS.codeGeaendert(o).catch((e) => protokollZeile('Notfallcode für die Datenbank: ' + e.message));
  protokollZeile(`Sicherung zurückgeholt: ${mails} Mails, bisheriger Stand liegt in ${path.basename(alt)}`);
  return { mails };
}
/* Aufträge, die warten müssen, weil gerade schon abgeholt wird: „voll“ oder je Konto die Ordner */
let wartend = { voll: false, teile: new Map() };
/* Solange Mails eintreffen, die Liste alle anderthalb Sekunden auffrischen, statt erst ganz am Schluss */
let frischZuletzt = 0, frischUhr = null;
function frischMelden() {
  if (frischUhr) return;
  frischUhr = setTimeout(() => { frischUhr = null; frischZuletzt = Date.now(); melden('post:neue-mails', {}); }, Math.max(0, 1500 - (Date.now() - frischZuletzt)));
}
/* Ohne Angabe: alle Konten und Ordner. Mit teil = { kontoId, nur: [Ordner] }: leise nur diese Ordner
   (der Server hat neue Post gemeldet, oder es wurde gerade gesendet). */
async function allesAbholen(teil = null) {
  if (umzug || !db) return { laeuft: true };
  if (laeuft) {
    if (!teil) { if (laeuft === 'teil') wartend.voll = true; }
    else { const s = wartend.teile.get(teil.kontoId) || new Set(); teil.nur.forEach(o => s.add(o)); wartend.teile.set(teil.kontoId, s); }
    return { laeuft: true };
  }
  laeuft = teil ? 'teil' : 'voll';
  const ergebnisse = [];
  try {
    await regelnLaden();
    if (!teil) { planen(); melden('post:abholen-start', {}); kontorAdressen().catch((e) => protokollZeile('Adressbuch aus Kontor ging nicht: ' + e.message)); }
    /* Alle Konten gleichzeitig: Ein langsames Postfach hält die anderen nicht mehr auf */
    ergebnisse.push(...await Promise.all((await db.konten()).filter(k => !teil || k.id === teil.kontoId).map(async (k) => {
      try {
        const voll = await db.kontoMitPasswort(k.id);
        if (!voll.passwort) return { konto: k.name, fehler: 'Kein Passwort hinterlegt.' };
        let pw; try { pw = entschluesseln(voll.passwort); } catch { return { konto: k.name, fehler: 'Passwort kann auf diesem Rechner nicht entschlüsselt werden. Bitte neu eingeben.' }; }
        if (!teil) melden('post:fortschritt', { konto: k.name, kontoId: k.id, farbe: k.farbe, geholt: 0, gesamt: 0 });
        return await POST.abholen(db, voll, pw, (f) => { if (!teil) melden('post:fortschritt', { ...f, farbe: k.farbe }); if (f.neu) frischMelden(); }, { nur: teil && teil.nur });
      } catch (e) { return { konto: k.name, fehler: POST.meldung(e) }; }
    })));
    /* Gemerkte Spam-Absender: ihre neuen Mails wandern von selbst in den Spam-Ordner (auch auf dem Server) */
    let aussortiert = 0;
    for (const id of await db.spamImPosteingang()) { try { await aktionAusfuehren(id, 'spam'); aussortiert++; } catch {} }
    if (aussortiert) melden('post:aussortiert', { anzahl: aussortiert });
    /* Wichtiges aus dem Spam zurückholen: in den Posteingang, rot als dringend */
    let gerettet = 0;
    try {
      for (const r of await db.spamRetten()) {
        try { await aktionAusfuehren(r.id, 'verschieben', { kontoId: r.konto_id, pfad: 'INBOX' }); await db.ausSpamMerken(r.id); if (!r.privat && !r.fremd) await db.dringendSetzen(r.id); await db.spamRegelWeg(r.von); gerettet++; }   // der Absender wird nicht von selbst vertraut
        catch (e) { protokollZeile(`Aus dem Spam holen ging nicht (Mail ${r.id}): ${e.message}`); }
      }
    } catch (e) { protokollZeile('Spam-Prüfung ging nicht: ' + e.message); }
    if (gerettet) { protokollZeile(`${gerettet} wichtige Mails aus dem Spam in den Posteingang geholt`); melden('post:gerettet', { anzahl: gerettet }); }
  } finally {
    laeuft = false; const w = wartend; wartend = { voll: false, teile: new Map() };
    setImmediate(async () => {
      if (w.voll) await allesAbholen().catch(() => {});
      for (const [kontoId, nur] of w.teile) await allesAbholen({ kontoId, nur: [...nur] }).catch(() => {});
    });
  }
  if (!teil || teil.nur.includes('INBOX')) neuePostMelden().catch((e) => protokollZeile('Hinweis: ' + e.message));
  if (teil) { const neu = ergebnisse.reduce((s, e) => s + (e.neu || 0), 0); melden('post:neue-mails', { fertig: true, neu, eingang: teil.nur.includes('INBOX') }); if (neu || ergebnisse.some(e => e.fehler)) protokoll(ergebnisse); }
  else { melden('post:abholen-ende', ergebnisse); protokoll(ergebnisse); setTimeout(() => jetztSichern().catch(() => {}), 60000); }
  return { ergebnisse };
}

/* Hinweis bei neuer Post, aber nur, wenn man gerade nicht hinschaut. Ist Postkontor gesperrt oder verschwommen, stehen weder Absender noch Betreff darin. */
let postSeit = null;
async function neuePostMelden() {
  if (!db || !fenster || fenster.isDestroyed()) return; const seit = postSeit; postSeit = new Date(); if (!seit) return;
  const neu = await db.neuImEingang(seit); if (!neu.length || fenster.isFocused() || EINST().lesen().postHinweis === false) return;
  if (process.platform === 'win32') fenster.flashFrame(true); else if (app.dock) app.dock.bounce('informational');
  if (!Notification.isSupported()) return;
  const zu = await fenster.webContents.executeJavaScript("document.body.matches('.schleier, .gesperrt') || document.documentElement.classList.contains('verhext')").catch(() => true), eine = neu.length === 1;
  const h = new Notification({ title: eine ? (zu ? 'Neue Mail' : String(neu[0].von || 'Neue Mail')) : `${neu.length} neue Mails`, body: zu ? 'Postkontor' : eine ? String(neu[0].betreff || '(ohne Betreff)') : neu.slice(0, 3).map(n => n.von).join(', '), silent: true });
  HINWEISE.add(h); h.on('close', () => HINWEISE.delete(h));
  h.on('click', () => { HINWEISE.delete(h); if (fenster.isMinimized()) fenster.restore(); fenster.show(); fenster.focus(); if (eine) melden('post:zeigen', neu[0].id); }); h.show();
}
const HINWEISE = new Set();

/* Der Wächter hält zu jedem Posteingang eine Verbindung offen; meldet der Server neue Post, wird sie gleich geholt */
const WACHE = WAECHTER({ verbindung: POST.verbindung, melden: (t) => protokollZeile(t), neuePost: (kontoId) => { allesAbholen({ kontoId, nur: ['INBOX'] }).catch(() => {}); } });
async function wacheStellen() {
  if (!db || process.env.POSTKONTOR_OHNE_WACHE) return;
  const liste = [];
  for (const k of await db.konten()) { const konto = await db.kontoMitPasswort(k.id); if (konto && konto.passwort) { try { liste.push({ konto, passwort: entschluesseln(konto.passwort) }); } catch {} } }
  WACHE.starten(liste);
}

/* Gesendete Mail: sofort in „Gesendet“ zeigen, die Kopie auf dem Server im Hintergrund ablegen (bis zu drei Versuche) */
const ABLAGEN = new Set();
async function nachDemSenden(k, passwort, roh) {
  const ordner = await db.gesendetOrdner(k.id);
  if (ordner) { await db.gesendetVormerken(k.id, ordner, await POST.zerlegen(roh, { flags: new Set(['\\Seen']), size: roh.length, internalDate: new Date() })); melden('post:neue-mails', {}); }
  const lauf = (async () => {
    let ziel = null;
    for (const pause of [0, 5000, 20000]) { if (pause) await new Promise(r => setTimeout(r, pause)); ziel = await SENDEN.gesendetAblegen(k, passwort, roh, ordner); if (ziel) break; }
    if (!ziel) { protokollZeile(`Kopie in „Gesendet“ ging nicht (${k.name})`); melden('post:hinweis', { text: 'Die Mail ist verschickt, aber die Kopie konnte nicht auf dem Mailserver in „Gesendet“ abgelegt werden.' }); return; }
    if (ziel === 'gmail-selbst') await new Promise(r => setTimeout(r, 3000));
    const pfad = ordner || (ziel === 'gmail-selbst' ? null : ziel);
    if (db && pfad) await allesAbholen({ kontoId: k.id, nur: [pfad] });
  })().catch((e) => protokollZeile('Ablegen in „Gesendet“: ' + e.message));
  ABLAGEN.add(lauf); lauf.finally(() => ABLAGEN.delete(lauf));
  return !!ordner;
}

/* Mistral räumt im Hintergrund auf: Mails in privaten Postfächern, die geschäftlich sind, wandern ins Geschäftliche.
   Läuft nur, wenn Mistral bereit ist und gerade nicht für etwas anderes gebraucht wird. Mistral wird nur geweckt,
   wenn wirklich Mails warten, liest höchstens 15 am Stück, legt sich dann schlafen (Grafikkarte frei, Rechner kühlt ab)
   und schaut nach drei Minuten Ruhe wieder nach. */
let sortiertGerade = false, sortierPech = 0;
/* Aufräumen nur von Hand: Jens schaltet Mistral über den Knopf unten ein. Ist alles einsortiert, geht Mistral von selbst schlafen. */
let aufraeumenAn = false;
async function aufraeumenStand() { melden('post:mistral-aufraeumen', { an: aufraeumenAn, offen: db ? await db.wartetAufMistral() : 0, dienst: !!EINST().lesen().mistralDienst }); }
async function mistralSortiert() {
  if (!aufraeumenAn || sortiertGerade || !db || umzug) return;
  const st = await KI.status();
  if (!st.laeuft || !st.modelle.mistral) {
    protokollZeile(`Mistral sortiert nicht: ${!st.laeuft ? 'Ollama antwortet nicht' : 'Modell mistral-nemo fehlt'}`);
    /* Nicht auf „räumt auf“ hängen bleiben: noch ein paar Versuche, dann ehrlich abschalten */
    if (++sortierPech < 4) setTimeout(() => mistralSortiert().catch(() => {}), 15000);
    else { sortierPech = 0; aufraeumenAn = false; dienstPauseBis = Date.now() + 30 * 60000; aufraeumenStand().catch(() => {}); melden('post:hinweis', { text: 'Mistral antwortet nicht mehr. Bitte noch einmal wecken.' }); }
    return;
  }
  sortierPech = 0;
  sortiertGerade = true; let gesch = 0, fertig = 0, gesehen = 0, wichtig = 0; const gefunden = [];
  try {
    /* Erst einordnen (geschäftlich oder privat), dann die Durchsicht: ein Satz, die Art und was wichtig ist */
    const liste = await db.unsortiert(15), durch = await db.ungesehen(15), alle = liste.length + durch.length;
    if (!alle) { aufraeumenAn = false; await KI.schlafen('mistral'); return; }   // alles erledigt: Mistral geht schlafen
    protokollZeile(`Mistral liest: ${liste.length} zum Einordnen, ${durch.length} zur Durchsicht`);
    melden('post:ki-sortier-stand', { laeuft: true, fertig: 0, gesamt: alle });
    for (const m of liste) {
      if (kiLauf || !aufraeumenAn) break;                // der Mensch hat Vorrang, oder Jens hat angehalten
      melden('post:ki-sortier-stand', { laeuft: true, fertig, gesamt: alle, aktuell: m.id });
      try { const r = await KI.bereich('mistral', m, AbortSignal.timeout(90000)); await db.kiBereichSetzen(m.id, r.bereich); fertig++; if (r.bereich !== 'privat') { gesch++; gefunden.push(m.id); } }
      catch (e) { protokollZeile('Mistral-Fehler: ' + (e && e.message || e)); break; }
      melden('post:ki-sortier-stand', { laeuft: true, fertig, gesamt: alle });
    }
    let pech = 0;
    for (const m of durch) {
      if (kiLauf || !aufraeumenAn || umzug) break;
      melden('post:ki-sortier-stand', { laeuft: true, fertig, gesamt: alle, aktuell: m.id });
      try { const d = await KI.durchsicht('mistral', m, kiProfil(), AbortSignal.timeout(90000)); await db.durchsichtSetzen(m.id, d); fertig++; gesehen++; if (d.wichtig) wichtig++; pech = 0; melden('post:ki-durchsicht', { id: m.id, ...d }); }
      catch (e) { protokollZeile('Mistral-Fehler: ' + (e && e.message || e)); if (++pech >= 2) break; await db.durchsichtSetzen(m.id, { art: 'info' }); }   // eine einzelne schwierige Mail hält den Rest nicht auf
    }
  } finally {
    sortiertGerade = false; melden('post:ki-sortier-stand', { laeuft: false });
    if (fertig) protokollZeile(`Mistral: ${fertig} gelesen, ${gesch} ins Geschäftliche, ${gesehen} durchgesehen, ${wichtig} wichtig`);
    if (!kiLauf && !aufraeumenAn) await KI.schlafen('mistral');   // Grafikkarte frei
    aufraeumenStand().catch(() => {});
  }
  if (fertig) melden('post:ki-sortiert', { gelesen: fertig, geschaeftlich: gesch, gefunden, gesehen, wichtig });
  if (aufraeumenAn) setTimeout(() => mistralSortiert().catch(() => {}), 4000);   // kurz durchatmen, dann die nächsten
}
/* Mistral im Dienst: Einmal geweckt, passt sie weiter auf. Kommt neue Post, wacht sie kurz auf, liest und legt sich wieder hin,
   die Grafikkarte ist dazwischen frei. „Schlafen legen“ beendet den Dienst. */
let dienstPauseBis = 0;
async function mistralDienst() {
  if (!EINST().lesen().mistralDienst || aufraeumenAn || sortiertGerade || kiLauf || !db || umzug || laeuft || Date.now() < dienstPauseBis) return;
  if (!(await db.wartetAufMistral())) return;
  try { await mistralWecken(); } catch (e) { dienstPauseBis = Date.now() + 30 * 60000; protokollZeile('Mistral im Dienst: wecken ging nicht: ' + e.message); return; }
  aufraeumenAn = true; aufraeumenStand().catch(() => {}); mistralSortiert().catch(() => {});
}

async function aktionAusfuehren(id, art, wert) {
  {
    if (!['papierkorb', 'archiv', 'spam', 'markieren', 'gelesen', 'verschieben'].includes(art)) throw new Error('Unbekannte Aktion.');
    let fo = await db.fundorte(id);
    /* Verschieben gilt für das gewählte Konto: wert = { kontoId, pfad } */
    if (art === 'verschieben') { fo = fo.filter(f => f.konto_id === Number(wert && wert.kontoId)); wert = String(wert && wert.pfad || ''); if (!fo.length || !wert) throw new Error('Bitte einen Ordner wählen.'); }
    const liste = [];
    for (const f of fo) {
      const k = await db.kontoMitPasswort(f.konto_id);
      if (k && k.passwort) liste.push({ ...f, konto: k, passwort: entschluesseln(k.passwort) });
    }
    const erg = liste.length ? await AKTIONEN.ausfuehren(POST.verbindung, liste, art, wert) : { ok: [], fehler: ['Für dieses Konto ist kein Passwort hinterlegt.'] };
    if (!erg.ok.length) throw new Error(erg.fehler.join(' · ') || 'Aktion nicht möglich.');
    let rest = null;
    if (art === 'markieren') await db.markieren(id, wert);
    else if (art === 'gelesen') await db.gelesen(id, !!wert);
    else rest = await db.ablegen(id, art === 'verschieben' ? null : art, erg.ok);
    let gemerkt = null;
    if (art === 'spam') { const n = await db.nachricht(id); if (n && n.von_adresse && await db.absenderMerken(n.von_adresse, 'spam')) gemerkt = n.von_adresse.toLowerCase(); }
    return { ok: true, rest, fehler: erg.fehler, gemerkt };
  }
}

function ipc() {
  ipcMain.handle('post:mistral-aufraeumen', async (_e, an) => {
    if (an === undefined) return { an: aufraeumenAn, offen: await db.wartetAufMistral(), dienst: !!EINST().lesen().mistralDienst };
    protokollZeile(an ? 'Mistral: von Hand geweckt' : 'Mistral: von Hand schlafen gelegt');
    if (!an) { EINST().schreiben({ mistralDienst: false }); aufraeumenAn = false; if (!sortiertGerade) await KI.schlafen('mistral'); }
    else {
      sortierPech = 0;
      try { await mistralWecken(); } catch (e) { protokollZeile('Mistral wecken ging nicht: ' + e.message); throw e; }
      EINST().schreiben({ mistralDienst: true }); dienstPauseBis = 0;
    }
    const offen = await db.wartetAufMistral();
    /* Wartet Post, macht Mistral Kehraus und geht danach schlafen. Sonst bleibt sie fünf Minuten wach und hilft beim Lesen und Schreiben. */
    if (an && offen) { aufraeumenAn = true; mistralSortiert().catch(() => {}); }
    await aufraeumenStand(); return { an: aufraeumenAn, offen, dienst: !!an, nichtsZuTun: !!an && !offen };
  });
  ipcMain.handle('post:nicht-wichtig', async (_e, id) => { await db.nichtWichtig(Number(id)); return true; });
  /* Doppelte Mails: zählen, und nur auf Jens' Klick in den Papierkorb legen (30 Tage zurückholbar) */
  ipcMain.handle('post:doppelte', async (_e, art) => {
    let ids;
    try { ids = await db.doppelte(); } catch (e) { protokollZeile('Doppelte suchen ging nicht: ' + e.message); throw e; }
    if (art !== 'loeschen') { protokollZeile(`Doppelte Mails erkannt: ${ids.length}`); return { anzahl: ids.length }; }
    protokollZeile(`Doppelte Mails löschen: ${ids.length} Kopien gehen in den Papierkorb`);
    let weg = 0; const fehler = [];
    for (const id of ids) {
      try { await Promise.race([aktionAusfuehren(id, 'papierkorb'), new Promise((_, n) => setTimeout(() => n(new Error('Server antwortet nicht')), 30000))]); weg++; }
      catch (e) { fehler.push(e.message); protokollZeile(`Doppelte: Mail ${id} ging nicht: ${e.message}`); }
      melden('post:doppelte-stand', { weg, gesamt: ids.length });
    }
    protokollZeile(`Doppelte Mails in den Papierkorb: ${weg} von ${ids.length}`);
    return { weg, fehler: fehler.slice(0, 3) };
  });
  ipcMain.handle('post:vorlagen', () => POST.VORLAGEN);
  ipcMain.handle('post:konten', () => db.konten());
  ipcMain.handle('post:konto-testen', async (_e, k) => {
    let pw = k.passwort;
    if (!pw && k.id) { const v = await db.kontoMitPasswort(k.id); if (v && v.passwort) pw = entschluesseln(v.passwort); }
    if (!pw) return { ok: false, fehler: 'Bitte Passwort eingeben.' };
    return POST.testen(pruefeKonto(k), pw);
  });
  ipcMain.handle('post:konto-speichern', async (_e, k) => {
    const sauber = pruefeKonto(k);
    sauber.passwort = k.passwort ? verschluesseln(k.passwort) : null;
    const id = await db.kontoSpeichern(sauber); wacheStellen().catch(() => {}); return id;
  });
  ipcMain.handle('post:konto-loeschen', async (_e, id) => { const r = await db.kontoLoeschen(Number(id)); wacheStellen().catch(() => {}); return r; });
  ipcMain.handle('post:liste', (_e, f) => db.liste(f || {}));
  ipcMain.handle('post:ordnerliste', () => db.ordnerListe());
  ipcMain.handle('post:sichten', (_e, f) => db.sichten(f || {}));
  ipcMain.handle('post:zurueckstellen', (_e, id, bis) => db.zurueckstellen(Number(id), bis || null));
  /* Sicherung außer Haus: stand | jetzt | blatt (Notfallblatt speichern) | liste | zurueck */
  ipcMain.handle('post:sicherung', async (_e, a = {}) => {
    if (a.art === 'stand') return sicherungStand();
    if (a.art === 'jetzt') { await jetztSichern(true); return sicherungStand(); }
    if (a.art === 'blatt') {
      const z = sicherungZugang(); if (!z) throw new Error('Erst die Verbindung zum eigenen Server einrichten.');
      const r = await dialog.showSaveDialog(fenster, { title: 'Notfallblatt speichern', defaultPath: path.join(app.getPath('desktop'), 'Postkontor-Notfallblatt.txt'), filters: [{ name: 'Text', extensions: ['txt'] }] });
      if (r.canceled || !r.filePath) return null;
      fs.writeFileSync(r.filePath, '\ufeff' + SICHERUNG.notfallblatt(z)); sicherungMerken({ blatt: true }); shell.openPath(r.filePath); return { datei: r.filePath };
    }
    if (a.art === 'liste') return SICHERUNG.liste({ adresse: a.adresse, code: a.code });
    if (a.art === 'zurueck') return sicherungZurueck(a);
    if (a.art === 'adresse') return (EINST().lesen().kontor || {}).adresse || '';
    throw new Error('Unbekannt.');
  });
  ipcMain.handle('post:nachricht', async (_e, id) => { const n = await db.nachricht(Number(id)); if (n && !n.gelesen) await db.gelesen(n.id, true); return n; });
  /* Kontowächter: läuft neben dem Öffnen her, damit keine Mail auf ihn warten muss */
  ipcMain.handle('post:kontowaechter', async (_e, a = {}) => a.art === 'bestaetigen' ? db.bankverbindungBestaetigen(Number(a.id)) : db.kontowaechter(Number(a.id)));
  ipcMain.handle('post:unterhaltung', (_e, id) => db.unterhaltung(Number(id)));
  ipcMain.handle('post:fremdbilder', async (_e, id) => { const n = await db.nachricht(Number(id)); return n && n.html ? ANZEIGE.zaehleFremdbilder(n.html) : 0; });
  /* Drucken: die Mail als sauberes PDF mit Kopf (Von, An, Datum, Betreff) erzeugen und im PDF-Programm öffnen.
     Dort gibt es die Seitenansicht und den Druckknopf. Fremde Bilder werden dabei nicht geladen. */
  ipcMain.handle('post:drucken', async (_e, id) => {
    const n = await db.nachricht(Number(id)); if (!n) throw new Error('Mail nicht gefunden.');
    const esc = (s) => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const inhalt = n.html ? ANZEIGE.saeubern(n.html) : `<pre style="white-space:pre-wrap;font:inherit">${esc(n.text)}</pre>`;
    const datum = n.datum ? new Date(n.datum).toLocaleString('de-DE', { dateStyle: 'full', timeStyle: 'short' }) : '';
    const doc = `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:">
<style>body{font:11pt/1.5 Arial,Helvetica,sans-serif;color:#111;margin:0} .kopf{border-bottom:1.5pt solid #6d28d9;padding-bottom:8pt;margin-bottom:14pt}
.kopf h1{font-size:15pt;margin:0 0 6pt} .kopf div{font-size:9.5pt;color:#444} img{max-width:100%;height:auto} table{max-width:100%}</style></head><body>
<div class="kopf"><h1>${esc(n.betreff || '(ohne Betreff)')}</h1><div><b>Von:</b> ${esc(n.von_name ? n.von_name + ' <' + n.von_adresse + '>' : n.von_adresse)}</div>
<div><b>An:</b> ${esc(n.an)}${n.cc ? ' · <b>Kopie:</b> ' + esc(n.cc) : ''}</div><div><b>Datum:</b> ${esc(datum)}</div></div>${inhalt}</body></html>`;
    const w = new BrowserWindow({ show: false, webPreferences: { javascript: false, sandbox: true, partition: 'druck' } });
    try {
      w.webContents.session.webRequest.onBeforeRequest((d, cb) => cb({ cancel: !/^(data|about):/.test(d.url) }));
      await w.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(doc));
      const pdf = await w.webContents.printToPDF({ pageSize: 'A4', printBackground: true, margins: { top: 0.6, bottom: 0.6, left: 0.7, right: 0.7 } });
      const dir = path.join(ANHANG_ORDNER, require('node:crypto').randomUUID()); fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
      const datei = path.join(dir, `Postkontor-Druck-${n.id}.pdf`); fs.writeFileSync(datei, pdf);
      const fehler = await shell.openPath(datei); if (fehler) throw new Error(fehler);
      return true;
    } finally { w.destroy(); }
  });
  const orteMitPasswort = async (id) => { const orte = []; for (const f of await db.fundorte(id)) { const k = await db.kontoMitPasswort(f.konto_id); if (k && k.passwort) orte.push({ ...f, konto: k, passwort: entschluesseln(k.passwort) }); } return orte; };
  /* Anhang ansehen oder speichern: Die Datei wird erst jetzt aus dem Postfach geholt */
  const ANHANG_ORDNER = path.join(app.getPath('temp'), 'Postkontor-Anhaenge');
  /* Beim Start und beim Beenden leeren, damit keine Mailinhalte im Zwischenordner liegen bleiben */
  const leeren = () => { try { fs.rmSync(ANHANG_ORDNER, { recursive: true, force: true }); } catch { /* noch in Benutzung */ }
    try { for (const f of fs.readdirSync(app.getPath('temp'))) if (/^Postkontor-Druck-\d+\.pdf$/.test(f)) fs.rmSync(path.join(app.getPath('temp'), f), { force: true }); } catch {} };
  leeren(); app.on('will-quit', leeren);
  ipcMain.handle('post:anhang', async (_e, { id, nummer, art } = {}) => {
    const n = await db.nachricht(Number(id)), a = n && (n.anhaenge || [])[Number(nummer)]; if (!a) throw new Error('Anhang nicht gefunden.');
    if (art !== 'speichern' && !ANHANG.darfOeffnen(a.name)) throw new Error('Diese Art Datei öffnet Postkontor nicht direkt, weil sie ein Programm enthalten kann. Du kannst sie speichern.');
    let ziel = null;
    if (art === 'speichern') {
      const r = await dialog.showSaveDialog(fenster, { title: 'Anhang speichern', defaultPath: path.join(app.getPath('downloads'), ANHANG.sichererName(a.name)) });
      if (r.canceled || !r.filePath) return { abgebrochen: true }; ziel = r.filePath;
    }
    const d = await ANHANG.holen(POST.verbindung, await orteMitPasswort(n.id), Number(nummer), a);
    if (!ziel) { const dir = path.join(ANHANG_ORDNER, require('node:crypto').randomUUID()); fs.mkdirSync(dir, { recursive: true }); ziel = path.join(dir, d.name); }
    fs.writeFileSync(ziel, d.inhalt); ANHANG.herkunftMerken(ziel);
    if (art !== 'speichern') { const fehler = await shell.openPath(ziel); if (fehler) throw new Error('Auf diesem Rechner ist kein Programm für diese Datei eingerichtet. Du kannst sie speichern.'); }
    return { name: path.basename(ziel), gespeichert: art === 'speichern' };
  });
  ipcMain.handle('post:post-hinweis', (_e, an) => { if (an !== undefined) EINST().schreiben({ postHinweis: !!an }); return EINST().lesen().postHinweis !== false; });
  ipcMain.handle('post:ungelesen', (_e, id) => db.gelesen(Number(id), false));
  /* Aktionen, die auch auf dem Server gelten: papierkorb | archiv | spam | markieren | gelesen */
  ipcMain.handle('post:bearbeitet', async (_e, id, wert) => { await db.bearbeitetSetzen(Number(id), !!wert); return !!wert; });
  ipcMain.handle('post:offen', async (_e, id, wert) => { await db.offenSetzen(Number(id), !!wert); return !!wert; });
  ipcMain.handle('post:aktion', async (_e, id, art, wert) => aktionAusfuehren(Number(id), art, wert));
  ipcMain.handle('post:absender', async (_e, a = {}) => {
    if (a.art === 'liste') return db.absenderListe(a.regel || 'spam');
    /* Kein Spam: zurück in den Posteingang und den Absender nie wieder in den Spam legen */
    if (a.art === 'keinspam') {
      const n = await db.nachricht(Number(a.id)); if (!n) return null;
      await db.spamRegelWeg(n.von_adresse);
      for (const f of await db.fundorte(n.id)) { try { await aktionAusfuehren(n.id, 'verschieben', { kontoId: f.konto_id, pfad: 'INBOX' }); } catch (e) { protokollZeile('Kein Spam: ' + e.message); } }
      const privat = (await db.absenderListe('privat')).some(x => x.adresse === String(n.von_adresse || '').toLowerCase());
      if (!privat) await db.absenderMerken(n.von_adresse, 'geschaeftlich');
      protokollZeile(`Kein Spam: ${n.von_adresse} kommt nie wieder in den Spam`);
      return { ok: true, adresse: n.von_adresse };
    }
    if (a.art === 'geschaeftlich' || a.art === 'privat' || a.art === 'rechnung') {
      const n = await db.nachricht(Number(a.id)); if (!n) return null;
      await db.bereichHand(n.id, a.art);
      const r = await db.geschaeftlichSetzen(n.von_adresse, a.art === 'privat' ? false : a.art === 'rechnung' ? 'rechnung' : true);
      return { ...(r || { regel: [] }), bereich: a.art };
    }
    if (a.art === 'vergessen') { await db.absenderVergessen(a.adresse); return true; }
    throw new Error('Unbekannt.');
  });
  /* Adressbuch: liste | speichern | loeschen | vorschlaege | thunderbird (Übernahme, bleibt auf dem Rechner) */
  ipcMain.handle('post:kontakte', async (_e, a = {}) => {
    if (a.art === 'liste') return db.kontakte(a.suche || '');
    /* Kontakte aus Kontor werden nur dort geändert, sonst gäbe es wieder zwei Wahrheiten */
    if (a.art === 'speichern' || a.art === 'loeschen') {
      const alt = await db.kontakt(a.art === 'speichern' ? (a.kontakt || {}).adresse : a.adresse);
      if (alt && alt.quelle === 'kontor') throw new Error('Dieser Kontakt kommt aus Kontor. Bitte dort beim Kunden ändern, dann stimmt er überall.');
    }
    if (a.art === 'kontor') return kontorAdressen();
    if (a.art === 'speichern') return db.kontaktSpeichern(a.kontakt || {});
    if (a.art === 'loeschen') { await db.kontaktLoeschen(a.adresse); return true; }
    if (a.art === 'vorschlaege') return db.vorschlaege(a.text || '');
    if (a.art === 'thunderbird') {
      const TB = require('./thunderbird');
      const dateien = TB.adressbuecher();
      if (!dateien.length) return { gefunden: false, neu: 0, gelesen: 0 };
      const liste = await TB.lesen(dateien);
      return { gefunden: true, gelesen: liste.length, neu: await db.kontakteUebernehmen(liste) };
    }
    throw new Error('Unbekannt.');
  });
  ipcMain.handle('post:zahlen', () => db.zahlen());
  ipcMain.handle('post:abholen', () => allesAbholen());
  /* Anhänge: Dateien werden nur über das Auswahlfenster gewählt. Die Oberfläche bekommt Kennungen, nie selbst gewählte Pfade. */
  const ANHAENGE = new Map();
  const anhangMerken = (pfad, name) => { const st = fs.statSync(pfad); const id = require('node:crypto').randomUUID(); ANHAENGE.set(id, { pfad, name, groesse: st.size }); return { id, name, groesse: st.size }; };
  ipcMain.handle('post:anhaenge-waehlen', async (_e, art = 'dateien') => {
    const bilder = { name: 'Bilder und Fotos', extensions: ['jpg', 'jpeg', 'png', 'gif', 'webp', 'heic', 'bmp', 'tif', 'tiff'] };
    if (art === 'ordner') {
      const r = await dialog.showOpenDialog(fenster, { title: 'Ordner anhängen', buttonLabel: 'Ordner anhängen', properties: ['openDirectory'] });
      if (r.canceled || !r.filePaths[0]) return [];
      const wurzel = r.filePaths[0], basis = path.basename(wurzel), aus = [];
      (function lauf(d, tiefe) {
        for (const n of fs.readdirSync(d, { withFileTypes: true })) {
          if (aus.length >= 60 || n.name.startsWith('.') || /^(desktop\.ini|thumbs\.db)$/i.test(n.name)) continue;
          const p = path.join(d, n.name);
          if (n.isDirectory() && tiefe < 3) lauf(p, tiefe + 1);
          else if (n.isFile()) aus.push(anhangMerken(p, path.join(basis, path.relative(wurzel, p)).split(path.sep).join(' › ')));
        }
      })(wurzel, 0);
      return aus;
    }
    const r = await dialog.showOpenDialog(fenster, { title: art === 'fotos' ? 'Fotos anhängen' : 'Dateien anhängen', buttonLabel: 'Anhängen', properties: ['openFile', 'multiSelections'],
      filters: art === 'fotos' ? [bilder] : [{ name: 'Alle Dateien', extensions: ['*'] }, bilder, { name: 'PDF und Dokumente', extensions: ['pdf', 'docx', 'doc', 'xlsx', 'xls', 'odt', 'ods', 'txt'] }] });
    if (r.canceled) return [];
    return r.filePaths.map(p => anhangMerken(p, path.basename(p)));
  });
  /* Dateien, die in das Schreibfenster gezogen wurden. Den Pfad ermittelt die Brücke aus der echten Datei, die Oberfläche kann keinen erfinden. */
  ipcMain.handle('post:anhang-gezogen', (_e, pfad) => { const p = String(pfad || ''); if (!p || !path.isAbsolute(p) || !fs.existsSync(p)) return null; if (!fs.statSync(p).isFile()) throw new Error('Ganze Ordner bitte über den Knopf „Ordner“ anhängen.'); return anhangMerken(p, path.basename(p)); });
  /* Anhänge einer Mail für das Schreibfenster holen: beim Weiterleiten und wenn ein Entwurf weitergeschrieben wird */
  ipcMain.handle('post:anhaenge-uebernehmen', async (_e, id) => {
    const n = await db.nachricht(Number(id)); if (!n || !(n.anhaenge || []).length) return [];
    const dir = path.join(ANHANG_ORDNER, require('node:crypto').randomUUID()); fs.mkdirSync(dir, { recursive: true });
    return (await ANHANG.holen(POST.verbindung, await orteMitPasswort(n.id), null)).map((d, i) => { const p = path.join(dir, `${i + 1}`); fs.mkdirSync(p); const ziel = path.join(p, d.name); fs.writeFileSync(ziel, d.inhalt); return anhangMerken(ziel, d.name); });
  });
  /* Entwurf speichern: landet im Ordner „Entwürfe“ auf dem Mailserver. Die vorige Fassung wandert in den Papierkorb. */
  ipcMain.handle('post:entwurf', async (_e, entwurf) => {
    entwurf.anhaenge = (entwurf.anhangIds || []).map(id => ANHAENGE.get(id)).filter(Boolean);
    const k = await db.kontoMitPasswort(Number(entwurf.kontoId)); if (!k || !k.passwort) throw new Error('Für dieses Konto ist kein Passwort hinterlegt.');
    const r = await SENDEN.entwurfAblegen(k, entschluesseln(k.passwort), entwurf, await db.ordnerMitArt(k.id, 'entwuerfe'));
    await db.merkerSetzen('schreibsicherung', null);
    if (entwurf.entwurfId) await aktionAusfuehren(Number(entwurf.entwurfId), 'papierkorb').catch((e) => protokollZeile('Alter Entwurf: ' + e.message));
    await allesAbholen({ kontoId: k.id, nur: [r.ordner] }); return true;
  });
  /* Sicherheitsnetz: Was gerade geschrieben wird, liegt alle paar Sekunden auf diesem Rechner. Nach einem Absturz ist nichts weg. */
  ipcMain.handle('post:schreibsicherung', async (_e, a) => { if (a === undefined) { const w = await db.merkerLesen('schreibsicherung'); try { return w ? JSON.parse(w) : null; } catch { return null; } }
    await db.merkerSetzen('schreibsicherung', a ? JSON.stringify(a).slice(0, 8e6) : null); return true; });
  ipcMain.handle('post:senden', async (_e, entwurf) => {
    if (entwurf) entwurf.anhaenge = (entwurf.anhangIds || []).map(id => ANHAENGE.get(id)).filter(Boolean);
    const k = await db.kontoMitPasswort(Number(entwurf && entwurf.kontoId));
    if (!k) throw new Error('Bitte das Konto wählen, von dem gesendet wird.');
    if (!k.smtp_host) throw new Error('Für dieses Konto ist kein Postausgangsserver eingetragen.');
    if (!k.passwort) throw new Error('Für dieses Konto ist kein Passwort hinterlegt.');
    const passwort = entschluesseln(k.passwort);
    const { roh, ...erg } = await SENDEN.verschicken(k, passwort, entwurf);
    await db.merkerSetzen('schreibsicherung', null).catch(() => {});
    if (entwurf.entwurfId) aktionAusfuehren(Number(entwurf.entwurfId), 'papierkorb').then(() => melden('post:neue-mails', {})).catch((e) => protokollZeile('Gesendeter Entwurf: ' + e.message));
    /* Ab hier ist die Mail draußen: Ein Fehler beim Ablegen darf nicht wie ein Sendefehler aussehen, sonst geht sie zweimal raus */
    let sichtbar = false; try { sichtbar = await nachDemSenden(k, passwort, roh); } catch (e) { protokollZeile('Nach dem Senden: ' + e.message); }
    if (erg.abgelehnt.length) { try { await db.unzustellbarMerken(erg.messageId, erg.abgelehnt, 'Der Mailserver hat diese Adresse sofort abgelehnt.'); } catch (e) { protokollZeile('Nicht angekommen merken: ' + e.message); } }
    return { ...erg, sichtbar };
  });
  /* Nicht angekommen: Sammelstelle über alle Konten */
  ipcMain.handle('post:unzustellbar', async (_e, a = {}) => {
    if (a.art === 'erledigt') { await db.unzustellbarErledigt(a.empfaenger, a.schluessel, a.wert !== false); return true; }
    const n = await db.unzustellbarNachtragen(); if (n) protokollZeile(`Nicht angekommen: ${n} Meldungen im Bestand gefunden`);
    return db.unzustellbarListe(!!a.erledigt);
  });
  ipcMain.handle('post:lesebestaetigung', async (_e, id, senden) => {
    const n = await db.nachricht(Number(id));
    if (!n || !n.lesebestaetigung_an || n.lesebestaetigung) return { ok: false };
    if (!senden) { await db.lesebestaetigungErledigt(n.id, 'abgelehnt'); return { ok: true, abgelehnt: true }; }
    const kid = n.wege && n.wege[0] && n.wege[0].konto_id;
    const k = kid && await db.kontoMitPasswort(kid);
    if (!k || !k.passwort || !k.smtp_host) throw new Error('Für dieses Konto ist kein Versand eingerichtet.');
    const erg = await SENDEN.lesebestaetigung(k, entschluesseln(k.passwort), n);
    await db.lesebestaetigungErledigt(n.id, 'gesendet');
    return erg;
  });
  ipcMain.handle('post:wetter', () => wetter());
  /* Tresor vor „Für Kontor“ */
  const TRESOR = TRESOR_BAU(() => EINST().lesen().tresor, (v) => EINST().schreiben({ tresor: v }));
  ipcMain.handle('post:tresor', (_e, a = {}) => {
    if (a.art === 'stand') return { gesetzt: TRESOR.gesetzt(), pin: TRESOR.istPin() };
    if (a.art === 'pruefen') return TRESOR.pruefen(a.pw);
    if (a.art === 'setzen') return TRESOR.setzen(a.pw, a.alt);
    throw new Error('Unbekannt.');
  });
  /* Bild des eigenen Fensters für den Bildschirmschoner. Bleibt im Arbeitsspeicher, wird nirgends abgelegt */
  ipcMain.handle('post:fensterbild', async () => { if (!fenster || fenster.isMinimized() || !fenster.isVisible()) return null; const b = await fenster.capturePage(); return b.isEmpty() ? null : b.toDataURL(); });
  ipcMain.handle('post:takt', () => ({ naechstes, takt: TAKT }));
  ipcMain.handle('post:ordner', () => ({ ordner: datenOrdner(), gewaehlt: !!EINST().lesen().datenOrdner }));
  ipcMain.handle('post:ordner-oeffnen', () => shell.openPath(datenOrdner()));
  ipcMain.handle('post:ordner-waehlen', async () => {
    const r = await dialog.showOpenDialog(fenster, { title: 'Wo soll Postkontor deine Mails speichern?', buttonLabel: 'Diesen Ordner nehmen',
      properties: ['openDirectory', 'createDirectory'], defaultPath: fs.existsSync('D:\\kontor') ? 'D:\\kontor' : app.getPath('documents') });
    if (r.canceled || !r.filePaths[0]) return null;
    return ordnerWechseln(r.filePaths[0]);
  });
}

/* ---------- Wetter (Open-Meteo, ohne Konto, keine persönlichen Daten; nur der Ort wird abgefragt) ---------- */
let wetterSpeicher = null;
async function wetter() {
  if (wetterSpeicher && Date.now() - wetterSpeicher.zeit < 20 * 60000) return wetterSpeicher.daten;
  const ort = EINST().lesen().wetterOrt || { name: 'Leipzig', lat: 51.34, lon: 12.37 };
  try {
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${Number(ort.lat)}&longitude=${Number(ort.lon)}&current=temperature_2m,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min&timezone=Europe%2FBerlin&forecast_days=1`, { signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error(String(r.status));
    const j = await r.json();
    const daten = { ort: ort.name, temp: Math.round(j.current.temperature_2m), code: j.current.weather_code, tag: !!j.current.is_day,
      max: Math.round(j.daily.temperature_2m_max[0]), min: Math.round(j.daily.temperature_2m_min[0]) };
    wetterSpeicher = { zeit: Date.now(), daten };
    return daten;
  } catch { return wetterSpeicher ? wetterSpeicher.daten : null; }
}

/* ---------- KI-Helfer ---------- */
/* Ist Ollama installiert, läuft aber nicht, startet Postkontor es leise im Hintergrund (höchstens alle 60 s ein Versuch). */
let ollamaVersuch = 0;
const SYSTEM = require('./menueleiste.js');
function ollamaPfad() {
  return SYSTEM.ollamaOrte(process.platform, process.env, app.getPath('home')).find(o => { try { return fs.existsSync(o); } catch { return false; } }) || null;
}
async function ollamaStatus() {
  const s = await KI.status();
  const exe = ollamaPfad();
  if (!s.laeuft && exe && Date.now() - ollamaVersuch > 60000) {
    ollamaVersuch = Date.now();
    try { require('node:child_process').spawn(exe, ['serve'], { detached: true, stdio: 'ignore', windowsHide: true }).unref(); } catch {}
  }
  return { ...s, installiert: s.laeuft || !!exe, wach: s.laeuft && await KI.wach('mistral') };
}
/* Mistral wirklich aufstehen lassen: Läuft Ollama nicht, wird es gestartet und abgewartet, dann das Modell geladen.
   Klappt etwas nicht, kommt der Grund im Klartext zurück. */
let weckt = null;
function mistralWecken() {
  return weckt || (weckt = (async () => {
    let s = await KI.status();
    if (!s.laeuft) {
      if (process.platform !== 'linux' && !ollamaPfad()) throw new Error('Das Programm Ollama ist auf diesem Rechner nicht zu finden.');
      ollamaVersuch = 0;
      for (let i = 0; i < 20 && !s.laeuft; i++) { await ollamaStatus(); await new Promise(r => setTimeout(r, 1500)); s = await KI.status(); }
      if (!s.laeuft) throw new Error('Ollama startet nicht. ' + (process.platform === 'darwin' ? 'Bitte Ollama einmal im Ordner „Programme“ öffnen' : 'Bitte Ollama einmal über das Startmenü öffnen') + ' und dann noch einmal wecken.');
    }
    if (!s.modelle.mistral) throw new Error('Das Modell mistral-nemo fehlt noch. Ein Klick auf „Mistral laden“ holt es.');
    await KI.wecken('mistral');
  })().finally(() => { weckt = null; }));
}
let kiLauf = null;
function kiProfil() {
  try { return fs.readFileSync(path.join(datenOrdner(), 'ki-profil.txt'), 'utf8').slice(0, 4000); } catch { return ''; }
}
function kiIpc() {
  ipcMain.handle('post:ki-status', async () => ({ ...(await ollamaStatus()), info: Object.fromEntries(Object.entries(KI.MODELLE).map(([k, v]) => [k, { name: v.name, farbe: v.farbe, modell: v.modell, herkunft: v.herkunft }])), profil: !!kiProfil() }));
  ipcMain.handle('post:mistral-wecken', async () => { await mistralWecken(); return true; });
  ipcMain.handle('post:ki-laden', async (_e, k) => {
    await KI.laden(k, (f) => melden('post:ki-laden-stand', { k, ...f }));
    return KI.status();
  });
  ipcMain.handle('post:ki-vorschlag', async (_e, { k, id }) => {
    if (kiLauf) kiLauf.abort();
    const n = await db.nachricht(Number(id)); if (!n) throw new Error('Mail nicht gefunden');
    if (!n.text && n.html) n.text = String(n.html).replace(/<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/gi, '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s{2,}/g, ' ');
    kiLauf = new AbortController(); const sig = kiLauf.signal;
    const teil = (t) => melden('post:ki-teil', { k, id, t });
    try {
      if (!KI.MODELLE[k]) throw new Error('Unbekannter Helfer.');
      return await KI.vorschlag(k, n, kiProfil(), teil, sig);
    } finally { kiLauf = null; }
  });
  ipcMain.handle('post:ki-auftrag', async (_e, { k, id }) => {
    const n = await db.nachricht(Number(id)); if (!n) throw new Error('Mail nicht gefunden');
    if (!n.text && n.html) n.text = String(n.html).replace(/<[^>]+>/g, ' ').replace(/\s{2,}/g, ' ');
    return KI.auftrag('mistral', n);
  });
  /* In Kontakte: Mistral liest die Signatur, der Absender kommt gleich ins Adressbuch. Ist Mistral aus, wenigstens Name und Adresse. */
  ipcMain.handle('post:ki-kontakt', async (_e, { id }) => {
    const n = await db.nachricht(Number(id)); if (!n || !n.von_adresse) throw new Error('Diese Mail hat keinen Absender, den man übernehmen könnte.');
    if (!n.text && n.html) n.text = String(n.html).replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<(br|\/p|\/div|\/tr|\/li)\b[^>]*>/gi, '\n').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/[ \t]{2,}/g, ' ');
    if (kiLauf) kiLauf.abort();
    const lauf = kiLauf = new AbortController(); let k, hinweis = '';
    try { await mistralWecken(); k = await KI.kontakt('mistral', n, AbortSignal.any([lauf.signal, AbortSignal.timeout(90000)])); }
    catch (e) {
      if (lauf.signal.aborted) throw new Error('Abgebrochen. Es wurde nichts gespeichert.');
      k = KI.kontaktLesen('', n); hinweis = 'Mistral war nicht erreichbar. Übernommen sind nur Name und Adresse.'; protokollZeile('Kontakt auslesen: ' + e.message);
    } finally { if (kiLauf === lauf) kiLauf = null; }
    if (lauf.signal.aborted) throw new Error('Abgebrochen. Es wurde nichts gespeichert.');
    return { ...(await db.kontaktErgaenzen(k)), hinweis };
  });
  ipcMain.handle('post:an-kontor', async (_e, { id, angaben }) => {
    const n = await db.nachricht(Number(id)); if (!n) throw new Error('Mail nicht gefunden');
    const e = EINST().lesen().kontor || null;
    const einst = e && e.adresse && e.schluessel ? { adresse: e.adresse, schluessel: entschluesseln(e.schluessel) } : null;
    return BRUECKE.senden(einst, angaben || {}, n, datenOrdner());
  });
  ipcMain.handle('post:kontor-kunden', async (_e, angaben) => {
    const e = EINST().lesen().kontor || null;
    const einst = e && e.adresse && e.schluessel ? { adresse: e.adresse, schluessel: entschluesseln(e.schluessel) } : null;
    return BRUECKE.kundenSuchen(einst, angaben || {});
  });
  ipcMain.handle('post:kontor-verbindung', (_e, v) => {
    if (v === undefined) { const e = EINST().lesen().kontor; return e && e.adresse ? { adresse: e.adresse, eingerichtet: !!e.schluessel } : null; }
    if (!v || !v.adresse) { EINST().schreiben({ kontor: null }); return null; }
    const adresse = String(v.adresse).trim().replace(/\/+$/, '');
    if (!/^https:\/\/[^\s/]+/i.test(adresse)) throw new Error('Die Adresse muss mit https:// beginnen.');
    const alt = EINST().lesen().kontor || {};
    EINST().schreiben({ kontor: { adresse, schluessel: v.schluessel ? verschluesseln(String(v.schluessel).trim()) : alt.schluessel || null } });
    return { adresse, eingerichtet: true };
  });
  /* Mistral im Schreibfenster: verbessern, kürzen, freundlicher, förmlicher oder aus Stichworten schreiben */
  ipcMain.handle('post:ki-schreiben', async (_e, a = {}) => {
    if (kiLauf) kiLauf.abort();
    kiLauf = new AbortController(); const sig = kiLauf.signal;
    try { return await KI.schreiben('mistral', a, kiProfil(), (t) => melden('post:ki-schreib-teil', { t }), sig); }
    finally { kiLauf = null; }
  });
  ipcMain.handle('post:ki-abbrechen', () => { if (kiLauf) kiLauf.abort(); return true; });
}

/* Einmalige Übergabe der Kontor-Verbindung: liegt „kontor-verbindung.json“ im Datenordner, wird sie
   verschlüsselt übernommen und die Datei danach gelöscht (der Schlüssel liegt dann nirgends mehr im Klartext). */
function verbindungUebernehmen() {
  const datei = path.join(datenOrdner(), 'kontor-verbindung.json');
  if (!fs.existsSync(datei)) return;
  try {
    const v = JSON.parse(fs.readFileSync(datei, 'utf8'));
    const adresse = String(v.adresse || '').trim().replace(/\/+$/, '');
    const schluessel = String(v.schluessel || '').trim();
    if (!/^https:\/\/[^\s/]+/i.test(adresse) || schluessel.length < 32) throw new Error('unvollständig');
    EINST().schreiben({ kontor: { adresse, schluessel: verschluesseln(schluessel) } });
    fs.rmSync(datei, { force: true });
  } catch (e) { console.error('Kontor-Verbindung nicht übernommen:', e.message); }
}

function fensterOeffnen() {
  fenster = new BrowserWindow({
    width: 1440, height: 900, minWidth: 980, minHeight: 620, backgroundColor: '#0b0a0d', title: 'Postkontor',
    /* keine graue Windows-Leiste: eigener Banner, die Fensterknöpfe zeichnet Windows passend dunkel darüber */
    ...SYSTEM.rahmen(process.platform),
    icon: path.join(__dirname, '..', 'renderer', 'assets', 'postkontor.png'),
    webPreferences: { preload: path.join(__dirname, '..', 'preload', 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: true }
  });
  fenster.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));
  /* Links aus Mails nie im Programm öffnen, sondern im Browser – und nur http(s) */
  fenster.webContents.setWindowOpenHandler(({ url }) => {
    if (!/^https?:/i.test(url)) return { action: 'deny' };
    /* Gibt sich ein Link als etwas anderes aus, wird vorher gefragt. Alle ehrlichen Links gehen wie gewohnt sofort auf. */
    const grund = ANZEIGE.linkVerdacht(url);
    if (!grund) shell.openExternal(url);
    else setImmediate(() => { if (dialog.showMessageBoxSync(fenster, { type: 'warning', title: 'Postkontor', buttons: ['Nicht öffnen', 'Trotzdem öffnen'], defaultId: 0, cancelId: 0, message: 'Dieser Link führt woanders hin.', detail: grund }) === 1) shell.openExternal(url); });
    return { action: 'deny' };
  });
  /* Kamera, Mikrofon, Standort und Ähnliches braucht Postkontor nicht */
  fenster.webContents.session.setPermissionRequestHandler((_w, was, ja) => ja(was === 'clipboard-sanitized-write'));
  fenster.webContents.on('will-navigate', (e) => e.preventDefault());
  /* Rechtsklick: Ausschneiden, Kopieren, Einfügen, Alles markieren und Rechtschreibvorschläge */
  fenster.webContents.on('context-menu', (_e, p) => {
    const f = p.editFlags || {}; const m = [];
    for (const w of (p.dictionarySuggestions || []).slice(0, 5)) m.push({ label: w, click: () => fenster.webContents.replaceMisspelling(w) });
    if (p.misspelledWord) m.push({ label: 'Zum Wörterbuch hinzufügen', click: () => fenster.webContents.session.addWordToSpellCheckerDictionary(p.misspelledWord) }, { type: 'separator' });
    if (p.isEditable) m.push({ label: 'Rückgängig', role: 'undo', enabled: f.canUndo }, { label: 'Wiederholen', role: 'redo', enabled: f.canRedo }, { type: 'separator' },
      { label: 'Ausschneiden', role: 'cut', enabled: f.canCut });
    if (p.isEditable || p.selectionText) m.push({ label: 'Kopieren', role: 'copy', enabled: f.canCopy });
    if (p.isEditable) m.push({ label: 'Einfügen', role: 'paste', enabled: f.canPaste }, { label: 'Als reinen Text einfügen', role: 'pasteAndMatchStyle', enabled: f.canPaste });
    if (p.isEditable || p.selectionText) m.push({ type: 'separator' }, { label: 'Alles markieren', role: 'selectAll' });
    if (p.linkURL && /^https?:/i.test(p.linkURL)) m.push({ type: 'separator' }, { label: 'Link-Adresse kopieren', click: () => require('electron').clipboard.writeText(p.linkURL) });
    if (m.length) Menu.buildFromTemplate(m).popup({ window: fenster });
  });
  fenster.webContents.session.setSpellCheckerLanguages(['de-DE']);
  /* F9: Bildschirmfoto von Postkontor in den Datenordner (bildschirm.png), damit Claude es sich ansehen kann. Bleibt auf dem Rechner. */
  fenster.webContents.on('before-input-event', async (e, ein) => {
    if (ein.type !== 'keyDown' || ein.key !== 'F9') return;
    e.preventDefault();
    try { const bild = await fenster.webContents.capturePage(); fs.writeFileSync(path.join(datenOrdner(), 'bildschirm.png'), bild.toPNG());
      melden('post:hinweis', { text: 'Bildschirmfoto gespeichert (bildschirm.png im Postkontor-Datenordner).' }); protokollZeile('Bildschirmfoto gespeichert'); }
    catch (err) { protokollZeile('Bildschirmfoto ging nicht: ' + err.message); }
  });
  /* Nur für automatische Prüfungen: Bild der Oberfläche speichern und beenden */
  if (process.env.POSTKONTOR_PRUEF_KLICK) fenster.webContents.once('did-finish-load', () => setTimeout(() => fenster.webContents.executeJavaScript(process.env.POSTKONTOR_PRUEF_KLICK).catch((e) => console.log("PRUEF-FEHLER", e.message)), 1200));
  if (process.env.POSTKONTOR_PRUEFBILD) fenster.webContents.once('did-finish-load', () => setTimeout(async () => {
    fs.writeFileSync(process.env.POSTKONTOR_PRUEFBILD, (await fenster.capturePage()).toPNG()); app.quit();
  }, Number(process.env.POSTKONTOR_PRUEF_WARTEN || 2500)));
}

/* Abgeschotteter Rahmen für HTML-Mails: postmail://mail/<id>?bilder=1 */
function anzeigeProtokoll() {
  protocol.handle('postmail', async (req) => {
    const u = new URL(req.url);
    const id = Number(u.pathname.replace(/\D+/g, ''));
    const n = id && db ? await db.nachricht(id) : null;
    if (!n || !n.html) return new Response('Nicht gefunden', { status: 404 });
    const { doc, csp } = ANZEIGE.seite(n.html, { bilder: u.searchParams.get('bilder') === '1' });
    return new Response(doc, { headers: { 'content-type': 'text/html; charset=utf-8', 'content-security-policy': csp, 'x-content-type-options': 'nosniff', 'cache-control': 'no-store' } });
  });
}

/* Postkontor läuft auf jedem Rechner nur einmal: zwei Programme in derselben Datenbank würden sie beschädigen.
   Ein zweiter Start holt nur das offene Fenster nach vorn. */
const ERSTER = app.requestSingleInstanceLock();
if (!ERSTER) app.quit();
app.on('second-instance', () => { if (fenster && !fenster.isDestroyed()) { if (fenster.isMinimized()) fenster.restore(); fenster.show(); fenster.focus(); } });

if (process.platform === 'win32') app.setAppUserModelId(process.execPath);      // sonst zeigt Windows keine Hinweise
app.whenReady().then(async () => {
  if (!ERSTER) return;
  const leiste = SYSTEM.vorlage(process.platform, { tu: (was) => {
    if (was === 'hilfe') return shell.openExternal('https://github.com/jensklugele/postkontor');
    if (fenster && !fenster.isDestroyed()) { fenster.show(); melden('post:menue', was); }
  } });
  Menu.setApplicationMenu(leiste ? Menu.buildFromTemplate(leiste) : null);
  anzeigeProtokoll();
  if (!(await datenbankOeffnen())) return;
  verbindungUebernehmen();
  if (EINST().lesen().claude) EINST().schreiben({ claude: null });   // Claude ist nicht mehr dabei: gespeicherten Schlüssel löschen
  ipc();
  kiIpc();
  fensterOeffnen();
  /* Ist noch kein Speicherort gewählt und gibt es D:\\kontor (wie bei Kontor), zieht Postkontor einmalig selbst nach D:\\kontor\\Postkontor-Daten um */
  const vorschlag = process.env.POSTKONTOR_VORSCHLAG || (process.platform === 'win32' ? 'D:\\kontor' : null);
  if (!EINST().lesen().datenOrdner && vorschlag && fs.existsSync(vorschlag)) fenster.webContents.once('did-finish-load', () => setTimeout(async () => {
    try { const r = await ordnerWechseln(vorschlag, { vorhandeneNutzen: true }); melden('post:ordner-neu', r); }
    catch (e) { melden('post:ordner-neu', { fehler: e.message }); }
  }, 600));
  /* Nur für automatische Prüfungen: Ordnerwechsel ohne Auswahlfenster durchspielen */
  if (process.env.POSTKONTOR_PRUEF_UMZUG) setTimeout(async () => {
    try { const r = await ordnerWechseln(process.env.POSTKONTOR_PRUEF_UMZUG); console.log('UMZUG', JSON.stringify(r)); } catch (e) { console.log('UMZUG-FEHLER', e.message); }
  }, 800);
  fenster.webContents.once('did-finish-load', () => setTimeout(() => { if (schlossHinweis) melden('post:hinweis', { text: schlossHinweis }); }, 1500));
  setTimeout(() => alteStaendeVerschliessen(), 20000);
  setInterval(() => mistralDienst().catch(() => {}), 45000);
  planen();
  /* Zurückgestellte Mails kommen zur gewählten Zeit wieder herein */
  let zuletztDa = Date.now();
  setInterval(async () => { if (!db || umzug) return; const ab = zuletztDa; zuletztDa = Date.now(); try { const n = await db.wiederDa(ab); if (n) { melden('post:neue-mails', { fertig: true, neu: 0 }); melden('post:hinweis', { text: n === 1 ? 'Eine zurückgestellte Mail ist wieder da.' : n + ' zurückgestellte Mails sind wieder da.' }); } } catch {} }, 30000);
  /* Beim Einschalten gleich einmal abholen, danach im Takt (alle 10 Minuten) */
  if (!process.env.POSTKONTOR_PRUEFBILD) {
    setTimeout(() => { allesAbholen().catch(() => {}); wacheStellen().catch(() => {}); }, 2500);
    /* Nach dem Ruhezustand sind die offenen Verbindungen tot: neu aufbauen und gleich nachsehen */
    powerMonitor.on('resume', () => setTimeout(() => { allesAbholen().catch(() => {}); wacheStellen().catch(() => {}); }, 4000));
  }
});
app.on('window-all-closed', async () => { if (!fenster) return; /* nur das Fenster für den Notfallcode */ aufraeumenAn = false; WACHE.anhalten(); try { await Promise.race([Promise.allSettled([...ABLAGEN]), new Promise(r => setTimeout(r, 10000))]); } catch {} try { await KI.schlafen('mistral'); } catch {} try { if (db) await db.schliessen(); } catch {} app.quit(); });
