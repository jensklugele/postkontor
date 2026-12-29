# Härteprüfung zu 1.12.0

Vorgabe von Jens: Das Mailprogramm soll zerlegt werden, mit Blick auf Sicherheit, Verschlüsselung und Daten. Grundlage ist der [Prüfauftrag](PRUEFAUFTRAG.md). Jeder Fund wurde zuerst nachgestellt und dann behoben. Die Beweise laufen seitdem bei jedem Test mit (`tests/haerte.test.mjs`).

## Behoben

**Rot**

- **Verschluckte Mail.** Trugen zwei verschiedene Mails dieselbe Kennung, zeigte Postkontor nur die erste. Jetzt zählen auch Absender, Betreff und Inhalt.
- **Betrug aus dem Spam geholt.** Wörter wie „dringend“ oder „Rechnung“ reichten, und ein Fremder lag rot markiert im Posteingang und galt danach als vertraut. Jetzt kommen nur Bekannte und eindeutige Handwerksarbeit heraus, mit einem Hinweis in der Mail. Vertraut wird niemandem mehr von selbst.

**Gelb**

- Geöffnete und gespeicherte Anhänge tragen jetzt den Vermerk „aus dem Internet“. Word und Excel nehmen dann die geschützte Ansicht.
- Steht im Text eines Links eine andere Adresse als sein Ziel, schreibt Postkontor das Ziel daneben und fragt vor dem Öffnen.
- Verschachteltes HTML konnte nach dem Säubern wieder gefährlich werden.
- Ein Neustart hob die Sperre nach falschen PINs auf.
- Reißt die Leitung mitten im Senden ab, rät Postkontor nicht mehr zum zweiten Senden.
- Gedruckte Mails und geöffnete Anhänge blieben im Zwischenordner liegen.
- Die Prüfhilfen für Entwickler waren auch im fertigen Programm erreichbar.
- Antworten verweisen jetzt mit der unveränderten Kennung auf die Ursprungsmail. Bisher konnten sie beim Empfänger aus der Unterhaltung fallen.
- Die Markierung in der Liste springt sofort zur angeklickten Mail.

## Offen

- **Die Mails liegen auf der Festplatte nicht eigens verschlüsselt.** Die PIN schützt das Fenster, nicht die Dateien. Dagegen hilft die Laufwerkverschlüsselung des Betriebssystems. Die Passwörter der Postfächer und die Sicherung außer Haus sind verschlüsselt.
- Ob eine Mail wirklich vom angegebenen Absender stammt (SPF, DKIM, DMARC), wertet Postkontor noch nicht aus.
- Kontonummern in PDF-Anhängen liest der Kontowächter noch nicht.

## Nicht geprüft

Echtes Windows und echter Mac, Postfächer mit mehr als zehntausend Mails, zwei Rechner gleichzeitig am selben Postfach.
