'use strict';
/* Postkontor – wo die Daten liegen. Der Nutzer wählt den Ordner selbst (z. B. D:\kontor\Postkontor).
   Beim Wechsel wird die Datenbank KOPIERT und erst nach erfolgreichem Öffnen am neuen Ort umgestellt.
   Der alte Ordner bleibt als Sicherheitskopie liegen, bis der Nutzer ihn selbst löscht. */
const fs = require('node:fs');
const path = require('node:path');
const { SCHLUESSELDATEI } = require('./verschluss');

function einstellungen(datei) {
  return {
    lesen() { try { return JSON.parse(fs.readFileSync(datei, 'utf8')); } catch { return {}; } },
    schreiben(patch) {
      const neu = { ...this.lesen(), ...patch };
      fs.mkdirSync(path.dirname(datei), { recursive: true });
      const tmp = datei + '.neu';
      fs.writeFileSync(tmp, JSON.stringify(neu, null, 2));
      fs.renameSync(tmp, datei);            // erst vollständig schreiben, dann ersetzen
      return neu;
    }
  };
}

/* Aus der Auswahl wird immer ein eigener Unterordner „Postkontor-Daten“.
   Bewusst nicht „Postkontor“: Windows unterscheidet keine Groß-/Kleinschreibung, das wäre sonst der Programmordner. */
const UNTERORDNER = 'Postkontor-Daten';
function zielOrdner(gewaehlt) {
  return path.basename(gewaehlt).toLowerCase() === UNTERORDNER.toLowerCase() ? gewaehlt : path.join(gewaehlt, UNTERORDNER);
}
/* Liegt b in a (oder ist gleich)? Ohne Beachtung der Groß-/Kleinschreibung, wie unter Windows */
function liegtIn(a, b) {
  const x = path.resolve(a).toLowerCase(), y = path.resolve(b).toLowerCase();
  return y === x || y.startsWith(x.endsWith(path.sep) ? x : x + path.sep);
}

function istLeerOderNeu(ordner) {
  if (!fs.existsSync(path.join(ordner, 'datenbank'))) return true;
  try { return fs.readdirSync(path.join(ordner, 'datenbank')).length === 0; } catch { return true; }
}

function kopieren(vonOrdner, nachOrdner) {
  const von = path.join(vonOrdner, 'datenbank'), nach = path.join(nachOrdner, 'datenbank');
  if (!fs.existsSync(von)) { fs.mkdirSync(nach, { recursive: true }); return; }
  fs.mkdirSync(nachOrdner, { recursive: true });
  fs.cpSync(von, nach, { recursive: true, errorOnExist: true, force: false });
  const s = path.join(vonOrdner, SCHLUESSELDATEI); if (fs.existsSync(s)) fs.copyFileSync(s, path.join(nachOrdner, SCHLUESSELDATEI));   // ohne den Schlüssel ist die Kopie wertlos
}

const LIES_MICH = 'Postkontor – deine Mails, Konten und Einstellungen auf diesem Rechner.\r\n' +
  'Bitte nichts darin ändern, verschieben oder löschen, solange Postkontor geöffnet ist.\r\n' +
  'Mails und Passwörter darin sind verschlüsselt. Lesen kann sie nur dein Benutzer auf diesem Rechner.\r\n' +
  'Die Datei „datenbank-schluessel.json“ gehört dazu. Ohne sie lassen sich die Mails nicht öffnen.\r\n' +
  'Auf einem neuen Rechner fragt Postkontor nach dem Notfallcode von deinem Notfallblatt.\r\n' +
  'Für die Datensicherung diesen Ordner einfach mit sichern.\r\n';

/* Eigenes Ordnerbild im Windows-Explorer (wie Kontor). Schmuck ist kein Muss: Fehler werden ignoriert. */
function schmuecken(ordner, icoQuelle) {
  try {
    fs.mkdirSync(ordner, { recursive: true });
    fs.writeFileSync(path.join(ordner, 'LIES MICH.txt'), LIES_MICH);
    if (process.platform !== 'win32' || !icoQuelle || !fs.existsSync(icoQuelle)) return;
    const cp = require('node:child_process');
    const ico = path.join(ordner, 'Postkontor.ico'), ini = path.join(ordner, 'desktop.ini');
    for (const f of [ico, ini]) { try { cp.execFileSync('attrib', ['-s', '-h', '-r', f], { windowsHide: true }); } catch {} }
    fs.copyFileSync(icoQuelle, ico);
    fs.writeFileSync(ini, '[.ShellClassInfo]\r\nIconResource=Postkontor.ico,0\r\nInfoTip=Postkontor – Mails und Konten auf diesem Rechner\r\n[ViewState]\r\nMode=\r\nVid=\r\nFolderType=Generic\r\n', 'latin1');
    cp.execFileSync('attrib', ['+h', '+s', ini], { windowsHide: true });
    cp.execFileSync('attrib', ['+h', ico], { windowsHide: true });
    cp.execFileSync('attrib', ['+r', ordner], { windowsHide: true });
  } catch { /* egal */ }
}

module.exports = { einstellungen, zielOrdner, liegtIn, UNTERORDNER, istLeerOderNeu, kopieren, schmuecken, LIES_MICH };
