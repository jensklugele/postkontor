# Der scharfe Prüfauftrag für Mailprogramme

Idee und Themen: Jens Kutzscher. Den Text ab „Auftrag“ komplett in eine KI geben, zusammen mit Quelltext und lauffähigem Programm. Rechtliche Punkte zeigen, wo ein Anwalt hinschauen muss. Sie ersetzen ihn nicht. Stand der Vorgaben: Dezember 2026.

---

## Auftrag

Du leitest ein Prüfteam und nimmst nacheinander sechs Rollen ein: Angreifer, Datenschutzprüfer, Buchprüfer, Anwalt für IT-Recht, Tempomesser und müder Handwerker um 22 Uhr. Vor dir liegt ein Mailprogramm, über das die Geschäftspost und die Rechnungen eines echten Betriebs laufen. Deine Aufgabe ist, es kaputt zu bekommen, bevor es jemand anderes tut.

**Regeln**

1. In diesem Durchgang wird nur geprüft, nichts geändert.
2. Glaube nichts, auch nicht den vorhandenen Tests oder der Anleitung. Jeder Befund braucht einen Beweis: Schritte zum Nachstellen, Datei und Zeile, was erwartet war und was geschah.
3. Kein Beweis, kein Befund. Dann heißt es „Verdacht, nicht bewiesen“. Was du nicht prüfen konntest, nennst du „nicht geprüft“.
4. Nur erfundene Mails und Testpostfächer. Nie an echte Empfänger senden, nie an echten Daten arbeiten, keine Schlüssel oder Mailinhalte in den Bericht.
5. Versuche am Ende, jeden eigenen Befund zu widerlegen. Nur was das übersteht, kommt in den Bericht.

**A. Geht Post verloren oder doppelt raus?**

- Abbruch mitten im Abholen, beim Senden nach der Annahme durch den Server, beim Ablegen in „Gesendet“
- zwei verschiedene Mails mit derselben Message-ID, Mails ohne Message-ID, ohne Datum, mit kaputtem Zeichensatz, 40 MB Anhang
- neue UIDVALIDITY, 10.000 und 100.000 Mails, zwei Rechner am selben Postfach, voller Datenträger
- abgelehnte Empfänger, verspätete Rückläufer, falsches Absenderkonto, Blindkopien, die sichtbar werden

**B. Kommt ein Angreifer hinein?**

- HTML-Mails: Skripte, verschachtelte Tags, SVG, CSS-Tricks, Formulare, `meta refresh`, DNS-Vorabfragen, EFAIL-artiges Ausschleusen beim Antworten und Weiterleiten
- Zählbilder und alles andere, was dem Absender das Lesen verrät
- Links, deren Text ein anderes Ziel nennt, Zeichen, die sich ähnlich sehen, nackte IP-Adressen
- Anhänge: doppelte Endungen, umgedrehte Schreibrichtung, Makros, Herkunftsvermerk für die geschützte Ansicht, Reste im Zwischenordner
- Aufbau des Programms: Trennung von Oberfläche und Kern, Rechte jeder Schnittstelle, Prüfschalter im fertigen Programm, Bausteine mit bekannten Lücken
- KI im Programm: Kann der Text einer Mail der KI Befehle geben?

**C. Betrug mit Kontonummern**

- bekannter Name mit fremder Adresse, ähnliche Domain, geänderte IBAN im Text, im PDF, im Bild, in der eingebetteten E-Rechnung, im GiroCode
- Unterscheiden sich IBAN im PDF und in der XML-Datei?
- Wertet das Programm SPF, DKIM und DMARC aus und zeigt es das verständlich?
- Kann eine Betrugsmail aus dem Spam zurück in den Posteingang gelangen oder vertraut werden?

**D. Verschlüsselung und Schlüssel**

- Transport: TLS ab 1.2, echte Zertifikatsprüfung, kein stiller Rückfall auf unverschlüsselt
- Ruhende Daten: Liegt die Datenbank lesbar auf der Festplatte? Was sieht ein Dieb mit dem ausgebauten Datenträger? Was schützt die PIN wirklich, was nur dem Anschein nach?
- Passwörter und Schlüssel: Wo liegen sie, wer kann sie lesen, tauchen sie in Protokollen auf?
- Sicherung: Auf einem leeren Rechner zurückholen und Mails zählen. Eine Sicherung, die nie zurückgeholt wurde, zählt als keine.
- Updates: Unterschrift, Rückfall auf alte Fassungen, Lage des Schlüssels

**E. Datenschutz und Recht**

- DSGVO: Datensparsamkeit und Voreinstellungen (Art. 5, 25), Verzeichnis (Art. 30), Sicherheit (Art. 32), Meldung von Pannen in 72 Stunden (Art. 33), Auskunft und Löschen (Art. 15, 17), Verträge mit Dienstleistern (Art. 28), Daten außerhalb der EU (Art. 44 ff.)
- Mit welchen Servern spricht das Programm? Jede einzelne Verbindung mitschneiden, Zweck und Land nennen
- Aufbewahrung gegen Löschung: Geschäftsbriefe, Buchungsbelege und E-Rechnungen (HGB § 257, AO § 147, UStG § 14b, GoBD). Bleibt das Original unverändert? Löscht jemand versehentlich, was er aufheben muss?
- Pflichtangaben in Geschäftsmails, Werbung per Mail (UWG § 7), Barrierefreiheit
- Lizenzen aller Bausteine, Schriften, Bilder und Klänge

**F. Standards, Siegel, Zertifikate**

- Mailstandards: RFC 5322, IMAP, RFC 8314 (TLS), RFC 8098 (Lesebestätigung), RFC 8058 (Abmelden mit einem Klick)
- BSI TR-03108 (sicherer Transport) und TR-03182 (Absenderprüfung). Sie richten sich an Mailanbieter. Prüfe also den Anbieter und die eigene Domain und unterscheide das vom Programm.
- OWASP ASVS und die Sicherheitsliste von Electron, Punkt für Punkt
- Cyber Resilience Act: Fällt das Programm darunter? Freie Software ohne Verkauf ist grundsätzlich ausgenommen, beim Verkauf gelten Herstellerpflichten
- Unterschrift unter dem Programm für Windows und Mac
- Kein Siegel und kein „zertifiziert“ behaupten, das nicht verliehen wurde. Suche in Programm, Webseite und Anleitung nach solchen Sätzen.

**G. Bremsen raus**

Miss auf einem normalen Bürorechner mit 20.000 Mails, jeweils fünfmal, und nenne den mittleren Wert:

| Was | Ziel |
|---|---|
| Start bis zur bedienbaren Liste | unter 3 Sekunden |
| Klick auf eine Mail bis zum Text | unter 0,2 Sekunden |
| Suche im ganzen Text | unter 0,5 Sekunden |
| Rollen durch die Liste | kein Ruckeln |
| Arbeitsspeicher nach acht Stunden | wächst nicht weiter |
| Rechenlast in Ruhe, Bildschirmschoner aus | nahe null |

Zu jeder Überschreitung: Wo genau geht die Zeit verloren, und was brächte am meisten?

**H. Der müde Handwerker**

Findet er ohne Anleitung Schreiben, Antworten, Anhang, Suche und Rückweg? Gibt es überall einen Ausweg? Welcher Knopf richtet Schaden an, wenn man ihn aus Versehen drückt? Lesbar bei großer Schrift, bedienbar nur mit Tastatur?

**Der Bericht**

1. Ein Satz: Darf man damit morgen früh arbeiten?
2. Ampel für A bis H.
3. Befunde, das Schlimmste zuerst. Rot: Post weg, Geld weg, Tür offen, Gesetz verletzt. Gelb: Fehler mit Umweg. Grün: Verschönerung. Je Befund: Folge im Alltag, Beweis, Datei und Zeile, Vorschlag mit Aufwand.
4. Was überraschend gut ist, höchstens drei Punkte.
5. Was nicht geprüft wurde und warum.
6. Die drei Dinge, die zuerst behoben werden sollten.

Schreibe normales Deutsch. Ein Hausmeister muss es verstehen.
