# Die Mails liegen verschlüsselt auf der Festplatte (ab 1.13.0)

**Kurz gesagt:** Wer die Festplatte ausbaut, den Datenordner kopiert oder die Datensicherung in die Hand bekommt, sieht nur Zahlensalat.

## Wie es funktioniert
Postkontor speichert alle Mails in einer Datenbank. Zwischen Datenbank und Festplatte sitzt jetzt eine Schleuse: Jeder Block wird vor dem Schreiben verschlüsselt und erst im Arbeitsspeicher wieder lesbar. Das Verfahren heißt AES-256-XTS und ist dasselbe, das Betriebssysteme für ganze Laufwerke verwenden. Der Aufbau wird in den Tests Byte für Byte mit OpenSSL verglichen.

## Wo der Schlüssel liegt
In der Datei `datenbank-schluessel.json` neben den Mails, zweimal verpackt:
1. für deinen Benutzer auf diesem Rechner, über den Schlüsselbund des Betriebssystems. Davon merkst du nichts.
2. für den Notfallcode von deinem Notfallblatt. Den brauchst du auf einem neuen Rechner oder nach einer Neuinstallation.

Diese Datei gehört immer mit in die Datensicherung. Ohne sie helfen auch die Mails nicht weiter.

## Der Umzug
Beim ersten Start mit 1.13.0 verschlüsselt Postkontor den vorhandenen Bestand von selbst. Jede Datei wird danach zurückgelesen und verglichen, die neue Datenbank einmal geöffnet, und erst dann verschwindet die alte. Geht zwischendrin der Strom aus, macht der nächste Start vom letzten heilen Stand weiter.

## Was es nicht kann
- Wer an deinem angemeldeten Rechner sitzt, sieht deine Mails. Dafür gibt es die PIN und die Bildschirmsperre.
- Ein Schadprogramm, das unter deinem Benutzer läuft, kann alles, was du auch kannst.
- Gelöschte alte Dateien können auf der Festplatte noch eine Weile in Resten stehen. Gründlich hilft nur, zusätzlich das ganze Laufwerk zu verschlüsseln (BitLocker, FileVault).
- Veränderte Dateien fallen beim Lesen auf, werden aber nicht ausdrücklich als Manipulation gemeldet.
