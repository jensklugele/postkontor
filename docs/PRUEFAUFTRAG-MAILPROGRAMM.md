# Prüfauftrag: Was ein Mailprogramm heute können muss

Idee: Jens Kutzscher. Maßstab sind Outlook, Apple Mail und Thunderbird. Der Auftrag lässt sich so, wie er ist, an eine KI oder an einen Menschen geben.

## Der Auftrag

> Du leitest seit fünfzehn Jahren die Produktprüfung für Mailprogramme und kennst Outlook, Apple Mail und Thunderbird in- und auswendig. Vor dir liegt Postkontor. Benutzt wird es von einem Handwerksbetrieb mit drei Postfächern: Geschäft, Rechnungen, privat. Der Chef sitzt nicht gern am Rechner. Er will nichts suchen und nichts erklärt bekommen.
>
> Geh die Liste unten Punkt für Punkt durch. Prüfe jeden Punkt im laufenden Programm, nicht im Quelltext. Schreibe zu jedem Punkt: vorhanden, halb oder fehlt, und mit wie vielen Klicks man hinkommt. „Vorhanden“ gilt nur, wenn es bis zum Ende funktioniert: Ein Anhang, dessen Name nur dasteht, ist nicht vorhanden.
>
> Achte darauf, ob alles dort sitzt, wo man es von anderen Programmen kennt: links Postfächer und darunter ihre Ordner, in der Mitte die Liste, rechts die Mail, oben Schreiben sowie Senden und Empfangen. Was woanders liegt, braucht einen guten Grund.
>
> Beschönige nichts. Nenne zuerst, was im Alltag weh tut, dann den Rest. Erfinde keine Befunde: Was du nicht prüfen konntest, nennst du „nicht geprüft“.

## Die Liste und der Stand in 1.10.0

| Bereich | Unverzichtbar | Stand |
|---|---|---|
| **Aufbau** | Postfächer oben, Ordner darunter, Liste, Mail | vorhanden seit 1.8.0 |
| | Schreiben und Abholen sichtbar nebeneinander, F9 | vorhanden seit 1.8.0 |
| | Posteingang, Gesendet, Entwürfe, Archiv, Spam, Papierkorb, je Postfach oder zusammen | vorhanden |
| | Aussehen einstellbar | vorhanden seit 1.8.0 |
| **Lesen** | Gelesen, ungelesen, markiert, abgehakt | vorhanden |
| | Anhänge erkennen, öffnen, speichern | vorhanden seit 1.7.0 |
| | Bilder aus dem Netz erst nach Klick | vorhanden |
| | Drucken | vorhanden |
| | Unterhaltungen als Faden | vorhanden seit 1.9.0 |
| **Schreiben** | Antworten, allen antworten, weiterleiten mit Anhängen | vorhanden, Anhänge seit 1.8.0 |
| | Kopie und Blindkopie | vorhanden, Blindkopie seit 1.8.0 |
| | Schrift, Farben, Bilder, Signatur, Rechtschreibprüfung | vorhanden |
| | Dateien, Fotos und Ordner anhängen, auch durch Hineinziehen | vorhanden, Hineinziehen seit 1.8.0 |
| | Entwürfe speichern und weiterschreiben, nichts geht nach einem Absturz verloren | vorhanden seit 1.8.0 |
| | Dringend, Lesebestätigung | vorhanden |
| | Senden zurückholen | vorhanden seit 1.9.0 |
| | Später senden | **fehlt** |
| **Finden** | Suche in Betreff, Personen, Text und Namen der Anhänge | vorhanden, Text und Anhänge seit 1.8.0 |
| | Nur ungelesene, nur mit Anhang | vorhanden seit 1.8.0 |
| | Suche im Inhalt der Anhänge | **fehlt** |
| **Ordnung** | Verschieben, archivieren, löschen, mehrere auf einmal | vorhanden |
| | Zurückstellen bis zu einem Tag | vorhanden |
| | Eigene Regeln für eingehende Post | halb: Spam-Absender ja, freie Regeln nein |
| **Bescheid sagen** | Hinweis bei neuer Post, abschaltbar, ohne Inhalt bei gesperrtem Schirm | vorhanden seit 1.8.0 |
| | Meldung, wenn eine Mail nicht ankam | vorhanden |
| **Sicherheit** | Verschlüsselte Verbindung, Passwörter im Tresor des Rechners, Sperre | vorhanden |
| | Gefährliche Anhänge nicht direkt öffnen | vorhanden |
| | Warnung bei ausgetauschter Kontonummer | halb: im Text ja, in PDF nein |
| **Drumherum** | Adressbuch mit Vorschlägen beim Tippen | vorhanden |
| | Abwesenheitsnotiz | **fehlt**, geht bisher nur im Webmail des Anbieters |
| | Termine aus Mails in den Kalender | **fehlt** |
| | Update mit einem Klick | **fehlt** |

Alles, was noch fehlt, steht mit Reihenfolge in [WAS-NOCH-FEHLT.md](WAS-NOCH-FEHLT.md).
