'use strict';
/* Brücke zur Oberfläche: nur fest benannte Funktionen, kein Zugriff auf Node. */
const { contextBridge, ipcRenderer } = require('electron');
const auf = (kanal) => (fn) => { const h = (_e, d) => fn(d); ipcRenderer.on(kanal, h); return () => ipcRenderer.removeListener(kanal, h); };
contextBridge.exposeInMainWorld('post', {
  vorlagen: () => ipcRenderer.invoke('post:vorlagen'),
  konten: () => ipcRenderer.invoke('post:konten'),
  kontoTesten: (k) => ipcRenderer.invoke('post:konto-testen', k),
  kontoSpeichern: (k) => ipcRenderer.invoke('post:konto-speichern', k),
  kontoLoeschen: (id) => ipcRenderer.invoke('post:konto-loeschen', id),
  liste: (f) => ipcRenderer.invoke('post:liste', f),
  nachricht: (id) => ipcRenderer.invoke('post:nachricht', id),
  lesebestaetigung: (id, senden) => ipcRenderer.invoke('post:lesebestaetigung', id, !!senden),
  wetter: () => ipcRenderer.invoke('post:wetter'),
  fremdbilder: (id) => ipcRenderer.invoke('post:fremdbilder', id),
  aktion: (id, art, wert) => ipcRenderer.invoke('post:aktion', id, art, wert),
  ungelesen: (id) => ipcRenderer.invoke('post:ungelesen', id),
  zahlen: () => ipcRenderer.invoke('post:zahlen'),
  abholen: () => ipcRenderer.invoke('post:abholen'),
  ordner: () => ipcRenderer.invoke('post:ordner'),
  ordnerWaehlen: () => ipcRenderer.invoke('post:ordner-waehlen'),
  ordnerOeffnen: () => ipcRenderer.invoke('post:ordner-oeffnen'),
  beimStart: auf('post:abholen-start'),
  beimFortschritt: auf('post:fortschritt'),
  beimEnde: auf('post:abholen-ende'),
  beimOrdnerNeu: auf('post:ordner-neu'),
  senden: (e) => ipcRenderer.invoke('post:senden', e),
  kiStatus: () => ipcRenderer.invoke('post:ki-status'),
  kiLaden: (k) => ipcRenderer.invoke('post:ki-laden', k),
  kiVorschlag: (k, id) => ipcRenderer.invoke('post:ki-vorschlag', { k, id }),
  kiAuftrag: (k, id) => ipcRenderer.invoke('post:ki-auftrag', { k, id }),
  anKontor: (id, angaben) => ipcRenderer.invoke('post:an-kontor', { id, angaben }),
  kontorVerbindung: (v) => ipcRenderer.invoke('post:kontor-verbindung', v),
  kiAbbrechen: () => ipcRenderer.invoke('post:ki-abbrechen'),
  kiClaudeSchluessel: (s) => ipcRenderer.invoke('post:ki-claude-schluessel', s),
  beimKiTeil: auf('post:ki-teil'),
  beimKiLadenStand: auf('post:ki-laden-stand')
});
