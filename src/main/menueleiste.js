'use strict';
/* Postkontor – Menüleiste. Auf dem Mac gehört sie dazu: Ohne sie fehlen dort Kopieren, Einfügen, Beenden und Fenster als Tastenkürzel.
   Unter Windows und Linux bleibt es wie bisher beim Hamburger-Menü im Banner (null = keine Leiste). */
function vorlage(plattform, { name = 'Postkontor', tu = () => {} } = {}) {
  if (plattform !== 'darwin') return null;
  const trenner = { type: 'separator' };
  return [
    { label: name, submenu: [
      { role: 'about', label: `Über ${name}` }, trenner,
      { label: 'Einstellungen …', accelerator: 'Cmd+,', click: () => tu('einstellungen') }, trenner,
      { role: 'services', label: 'Dienste' }, trenner,
      { role: 'hide', label: `${name} ausblenden` }, { role: 'hideOthers', label: 'Andere ausblenden' }, { role: 'unhide', label: 'Alle einblenden' }, trenner,
      { role: 'quit', label: `${name} beenden` }] },
    { label: 'Ablage', submenu: [
      { label: 'Neue E-Mail', accelerator: 'Cmd+N', click: () => tu('neu') },
      { label: 'Jetzt abholen', accelerator: 'Cmd+Shift+N', click: () => tu('abholen') }, trenner,
      { label: 'Postkontor sperren', accelerator: 'Cmd+L', click: () => tu('sperren') }, trenner,
      { role: 'close', label: 'Fenster schließen' }] },
    { label: 'Bearbeiten', submenu: [
      { role: 'undo', label: 'Widerrufen' }, { role: 'redo', label: 'Wiederholen' }, trenner,
      { role: 'cut', label: 'Ausschneiden' }, { role: 'copy', label: 'Kopieren' }, { role: 'paste', label: 'Einsetzen' },
      { role: 'pasteAndMatchStyle', label: 'Ohne Format einsetzen' }, { role: 'selectAll', label: 'Alles auswählen' }] },
    { label: 'Darstellung', submenu: [
      { label: 'Startseite', accelerator: 'Cmd+Shift+H', click: () => tu('start') }, trenner,
      { role: 'resetZoom', label: 'Originalgröße' }, { role: 'zoomIn', label: 'Größer' }, { role: 'zoomOut', label: 'Kleiner' }, trenner,
      { role: 'togglefullscreen', label: 'Vollbild' }] },
    { role: 'windowMenu', label: 'Fenster', submenu: [
      { role: 'minimize', label: 'Im Dock ablegen' }, { role: 'zoom', label: 'Zoomen' }, trenner, { role: 'front', label: 'Alle nach vorne bringen' }] },
    { role: 'help', label: 'Hilfe', submenu: [{ label: 'Postkontor auf GitHub', click: () => tu('hilfe') }] }
  ];
}
/* Fensterrahmen je System: Mac mit Ampelknöpfen links, sonst gezeichnete Knöpfe rechts */
const rahmen = (plattform) => plattform === 'darwin'
  ? { titleBarStyle: 'hiddenInset', trafficLightPosition: { x: 18, y: 19 } }
  : { titleBarStyle: 'hidden', titleBarOverlay: { color: '#000000', symbolColor: '#c4b5fd', height: 52 } };
/* Wo Ollama je System liegt */
function ollamaOrte(plattform, env = {}, heim = '') {
  if (plattform === 'win32') return [`${env.LOCALAPPDATA || ''}\\Programs\\Ollama\\ollama.exe`, `${env.ProgramFiles || 'C:\\Program Files'}\\Ollama\\ollama.exe`];
  if (plattform === 'darwin') return ['/Applications/Ollama.app/Contents/Resources/ollama', `${heim}/Applications/Ollama.app/Contents/Resources/ollama`, '/opt/homebrew/bin/ollama', '/usr/local/bin/ollama'];
  return ['/usr/local/bin/ollama', '/usr/bin/ollama'];
}
module.exports = { vorlage, rahmen, ollamaOrte };
