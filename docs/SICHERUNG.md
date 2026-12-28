# Die Sicherung außer Haus

Es ist zwei Uhr nachts. Der Rechner ist aus, der Handwerker schläft. Was aber, wenn morgen früh kein Rechner mehr dasteht, weil jemand anderes ihn auch schön fand?

Dann sind die Mails trotzdem noch da. Einmal am Tag packt Postkontor die ganze Post in eine Kiste, schließt sie ab und schickt sie auf den eigenen Server in Deutschland. Der Server ist der Lagerist: Er stellt die Kiste ins Regal, aber er weiß nicht, was drin ist, und einen Schlüssel hat er nie gesehen.

```
A:\> SICHERN /POST
PACKE .............. OK
SCHLIESSE AB ....... OK
PROBIERE SCHLUESSEL  OK
SCHICKE LOS ........ OK
BITTE KEINE DISKETTE EINLEGEN. DIE ZEITEN SIND VORBEI.
```

## So ist es gebaut

- **Verschlüsselt wird zu Hause**, mit AES-256-GCM, bevor das erste Byte den Rechner verlässt.
- **Der Schlüssel** entsteht aus dem Notfallcode: 30 Zeichen, die Postkontor selbst auswürfelt. Er steht auf einem Notfallblatt zum Ausdrucken.
- **Erst die Probe, dann der Versand:** Postkontor schließt die Kiste vor dem Losschicken noch einmal auf und vergleicht den Inhalt.
- **Auf dem Server** bleiben die letzten acht Stände und dazu je Monat einer, sechs Monate lang.
- **Zurückholen** geht auf jedem Rechner mit Serveradresse und Notfallcode. Der bisherige Stand bleibt daneben liegen.

Die Passwörter der Postfächer sind auch in der Kiste noch einmal mit dem Schlüsselbund des alten Rechners verschlossen. Auf einem neuen Rechner gibt man sie deshalb einmal neu ein.

**Geht der Notfallcode verloren, hilft keiner.** Das ist kein Fehler, sondern der Sinn der Sache.

## Und die anderen Programme?

Kontor, Übergabekontor, Winterkontor und Müllkontor arbeiten mit einer gemeinsamen Datenbank. Der Server holt sie jede Nacht ab, mit den Tabellen und Fotos der Programme, und legt sie ebenfalls verschlüsselt ins Regal. Hier liegt der Schlüssel auf dem Server selbst, sonst könnte er nachts nicht allein arbeiten.
