'use strict';
/* Postkontor – Hauptprozess. Fenster, Datenbank, Konten, Abholen.
   Passwörter werden mit dem Schlüsselbund des Betriebssystems verschlüsselt (Windows DPAPI, macOS Schlüsselbund)
   und nie im Klartext gespeichert. Postkontor ändert im Postfach nichts: es liest nur. */
const { app, BrowserWindow, ipcMain, safeStorage, shell, Menu } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const DB = require('./datenbank');
const POST = require('./abholen');

let fenster = null, db = null, laeuft = false;

function datenOrdner() {
  const o = path.join(app.getPath('userData'), 'Postkontor-Daten');
  fs.mkdirSync(o, { recursive: true });
  return o;
}

function verschluesseln(t) {
  if (!safeStorage.isEncryptionAvailable()) throw new Error('Auf diesem Rechner ist keine sichere Ablage für Passwörter verfügbar. Ohne sie speichert Postkontor kein Passwort.');
  return safeStorage.encryptString(String(t)).toString('base64');
}
function entschluesseln(b) { return safeStorage.decryptString(Buffer.from(b, 'base64')); }

function pruefeKonto(k) {
  const fehler = [];
  if (!k.name || !k.name.trim()) fehler.push('Name fehlt');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(k.adresse || '')) fehler.push('E-Mail-Adresse ungültig');
  if (!k.imap_host) fehler.push('IMAP-Server fehlt');
  if (!['geschaeftlich', 'privat'].includes(k.bereich)) fehler.push('Bereich wählen');
  if (!/^#[0-9a-f]{6}$/i.test(k.farbe || '')) fehler.push('Farbe ungültig');
  if (fehler.length) throw new Error(fehler.join(', '));
  return { ...k, name: k.name.trim(), benutzer: (k.benutzer || k.adresse).trim(), imap_port: Number(k.imap_port) || 993, smtp_port: Number(k.smtp_port) || 465 };
}

function melden(kanal, daten) { if (fenster && !fenster.isDestroyed()) fenster.webContents.send(kanal, daten); }

async function allesAbholen() {
  if (laeuft) return { laeuft: true };
  laeuft = true; melden('post:abholen-start', {});
  const ergebnisse = [];
  try {
    for (const k of await db.konten()) {
      const voll = await db.kontoMitPasswort(k.id);
      if (!voll.passwort) { ergebnisse.push({ konto: k.name, fehler: 'Kein Passwort hinterlegt.' }); continue; }
      let pw; try { pw = entschluesseln(voll.passwort); } catch { ergebnisse.push({ konto: k.name, fehler: 'Passwort kann auf diesem Rechner nicht entschlüsselt werden. Bitte neu eingeben.' }); continue; }
      ergebnisse.push(await POST.abholen(db, voll, pw, (f) => melden('post:fortschritt', f)));
    }
  } finally { laeuft = false; }
  melden('post:abholen-ende', ergebnisse);
  return { ergebnisse };
}

function ipc() {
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
    return db.kontoSpeichern(sauber);
  });
  ipcMain.handle('post:konto-loeschen', (_e, id) => db.kontoLoeschen(Number(id)));
  ipcMain.handle('post:liste', (_e, f) => db.liste(f || {}));
  ipcMain.handle('post:nachricht', async (_e, id) => { const n = await db.nachricht(Number(id)); if (n && !n.gelesen) await db.gelesen(n.id, true); return n; });
  ipcMain.handle('post:ungelesen', (_e, id) => db.gelesen(Number(id), false));
  ipcMain.handle('post:zahlen', () => db.zahlen());
  ipcMain.handle('post:abholen', () => allesAbholen());
  ipcMain.handle('post:ordner', () => datenOrdner());
}

function fensterOeffnen() {
  fenster = new BrowserWindow({
    width: 1440, height: 900, minWidth: 980, minHeight: 620, backgroundColor: '#0b0a0d', title: 'Postkontor',
    icon: path.join(__dirname, '..', 'renderer', 'assets', 'postkontor.png'),
    webPreferences: { preload: path.join(__dirname, '..', 'preload', 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: true }
  });
  fenster.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));
  /* Links aus Mails nie im Programm öffnen, sondern im Browser – und nur http(s) */
  fenster.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/i.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  fenster.webContents.on('will-navigate', (e) => e.preventDefault());
  /* Nur für automatische Prüfungen: Bild der Oberfläche speichern und beenden */
  if (process.env.POSTKONTOR_PRUEFBILD) fenster.webContents.once('did-finish-load', () => setTimeout(async () => {
    fs.writeFileSync(process.env.POSTKONTOR_PRUEFBILD, (await fenster.capturePage()).toPNG()); app.quit();
  }, 2500));
}

app.whenReady().then(async () => {
  Menu.setApplicationMenu(null);
  db = await DB.oeffnen({ ordner: path.join(datenOrdner(), 'datenbank') });
  ipc();
  fensterOeffnen();
  setInterval(() => { allesAbholen().catch(() => {}); }, 5 * 60 * 1000);
});
app.on('window-all-closed', async () => { try { await db.schliessen(); } catch {} app.quit(); });
