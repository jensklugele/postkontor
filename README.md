<div align="center">

<picture><source media="(prefers-reduced-motion: reduce)" srcset="bilder/ruhig/banner.svg"><img src="bilder/banner.svg" alt="Postkontor. Das Mailprogramm aus dem Hausmeisterbüro." width="100%"></picture>

# Postkontor

**Das Mailprogramm aus dem Hausmeisterbüro.**

Drei Postfächer, eine Ansicht, eine KI im eigenen Rechner. Die Post bleibt zu Hause.<br><sub>Version 1 · täglich im Einsatz · Open Source (Apache-2.0) · mit Windows-Setup</sub>

</div>

<p align="center"><b>Deutsch</b> · <a href="README.en.md">English</a></p>

<p align="center"><a href="https://github.com/jensklugele/jensklugele">Startseite</a> · <a href="https://github.com/jensklugele/kontor-frei">Kontor</a> · <b>Postkontor</b> · <a href="https://github.com/jensklugele/uebergabe-app">Übergabekontor</a> · <a href="https://github.com/jensklugele/hausmeister-hero">Hausmeister Hero</a></p>

---

<p align="center"><picture><source media="(prefers-reduced-motion: reduce)" srcset="bilder/film-start-de.jpg"><img src="bilder/postkontor-film-de.webp" alt="Rundgang durch Postkontor: der ganze Bildschirm, dann nah heran an Postfächer, Mailliste und Anhang, vier Farbwelten, eine Mail schreiben, und beim Senden fliegt ein Papierkranich als Rakete in ein schwarzes Loch" width="100%"></picture></p>
<p align="center"><sub>Ein Rundgang in vierzig Sekunden (<a href="bilder/postkontor-film-de.mp4">als Video in voller Schärfe</a>). Alle Namen und Inhalte sind erfunden.</sub></p>

## Der Moment nach dem Senden

<p align="center"><picture><source media="(prefers-reduced-motion: reduce)" srcset="bilder/postflug.jpg"><img src="bilder/postflug.webp" alt="Ein Papierkranich fliegt aus dem Server, wird zur Rakete aus feinen Linien und verschwindet in einem schwarzen Loch" width="100%"></picture></p>

Wer schreibt schon gern Mails? In Postkontor schreibt man die nächste manchmal nur, um noch einmal zuzusehen. Aus dem kleinen Server unten links steigt ein Papierkranich auf. Im Flug löst er sich in feine Linien auf, wird zur Rakete, zündet und bricht auf, die Weiten des Weltraums zu erforschen. Vor ihm reißt ein schwarzes Loch auf, schluckt ihn und zieht sich zu einem Punkt zusammen. Weg ist die Post.

Das ist nicht nur Zierde. Verwandeln darf sich der Kranich erst, wenn die Mail wirklich raus ist. Klappt es nicht, fliegt er zurück in den Server, und das Schreibfenster geht zum Nachbessern wieder auf. Man sieht also immer, was mit der Mail passiert ist. Und wer es eilig hat, klickt einmal.

## Worum es geht

Ich bin Hausmeister in Leipzig und führe einen kleinen Betrieb. Bei mir kommt fast alles per Mail: Aufträge von Hausverwaltungen, Mängelmeldungen von Mietern, Rechnungen, Behördenpost und dazwischen die private Post. Das verteilt sich auf drei Postfächer, und über Weiterleitungen landet vieles im falschen. Jeden Tag ging Zeit drauf fürs Sortieren, Suchen und Hin- und Herschieben.

Die bekannten Mailprogramme haben mir dabei nicht geholfen. Sie sind unübersichtlich, oder sie schicken die Daten über fremde Server. Also habe ich mir mein eigenes Mailprogramm entwickeln lassen. Ich bin dabei nicht der Programmierer, sondern die Kreativabteilung: Ich habe die Ideen und erkläre im Gespräch, was ich brauche, und Claude von Anthropic schreibt den Code. Herausgekommen ist Postkontor.

Postkontor ist der Bruder von [Kontor](https://github.com/jensklugele/kontor-frei), meinem Rechnungsprogramm, und sieht auch so aus: Schwarz, Lila, Weiß, große klare Schrift.

## Was Postkontor im Alltag macht

**Alles an einem Platz.** Die geschäftliche Post, die Rechnungspost und das private Gmail stehen in einer Liste, jedes Postfach in seiner Farbe: Lila fürs Geschäft, Goldgelb für Rechnungen, Grün für Privates. Kommt dieselbe Mail auf zwei Wegen an, steht sie trotzdem nur einmal da.

**Geschäftlich bleibt geschäftlich.** Landet eine Geschäftsmail über eine Weiterleitung im privaten Postfach, merkt Postkontor das und legt sie ins Geschäftliche. Was dann noch übrig ist, liest Mistral im Hintergrund durch und trennt Geschäftliches, Rechnungen und Privates. Wer selbst auf „Geschäftlich“ oder „Privat“ drückt, hat immer das letzte Wort, und Postkontor merkt sich das für die nächsten Mails vom selben Absender.

**Neue Post ist sofort da.** Postkontor hält zu jedem Posteingang eine Leitung offen. Kommt eine Mail an, meldet sich der Server von selbst, und kurz darauf steht sie in der Liste. Auch was ich verschicke, liegt sofort in „Gesendet“. Der Wechsel zwischen Geschäftlich und Privat geht ohne Wartezeit, und wenn niemand am Programm sitzt, halten die Zierbewegungen an, damit der Rechner leise bleibt.

**Ordner und Labels sind sofort da.** Alle Ordner und Gmail-Labels erscheinen in Postkontor, gefüllt und sortiert. Ein Knopf öffnet den Labels-Raum, in dem alle Ordner als farbige Kacheln über den ganzen Bildschirm gehen.

**Schreiben wie gewohnt, nur schneller.** Schrift, Farben, Bilder und Anhänge, auch ganze Ordner. Beim Tippen schlägt das Adressbuch die richtigen Leute vor. Kunden und Verwaltungen kommen dabei von selbst aus Kontor: einmal dort geändert, stimmt es auch hier. Wer keine Lust auf lange Sätze hat, schreibt ein paar Stichworte, und Mistral macht daraus eine fertige Mail.

**Neue Ansprechpartner mit einem Klick.** Unter jeder Mail steht „Zu Kontakten hinzufügen“. Mistral liest Name, Firma und Telefon aus der Signatur und legt den Absender im Adressbuch an. Übernommen wird nur, was wirklich in der Mail steht. Beim Schreiben geht das genauso, direkt neben dem Empfänger.

<p align="center"><img src="bilder/kontakt-aus-mail.png" alt="Eine Mail in Postkontor, darüber der eben gespeicherte Kontakt mit Name, Firma und Telefon" width="100%"></p>

**Gelesen ist noch nicht erledigt.** Eine Mail, um die ich mich noch kümmern muss, bekommt mit einem Klick in der Liste eine gelbe Laserkante, die langsam um sie herumläuft. Sie bleibt, bis die Sache erledigt ist.

<p align="center"><img src="bilder/noch-zu-erledigen.png" alt="Zwei Mails in der Liste mit gelber Laserkante: gelesen, aber noch zu erledigen" width="100%"></p>

**Und bearbeitet heißt bearbeitet.** Ist eine Sache wirklich erledigt, setze ich den grünen Haken. Dann klappt die Mail auf weniger als die halbe Höhe zusammen, der Absender steht nur noch blass da, dahinter „wurde bearbeitet“. So muss ich sie nicht immer wieder aufmachen, um zu sehen, dass sie fertig ist. Ein zweiter Klick holt sie zurück.

<p align="center"><img src="bilder/bearbeitet.png" alt="Mailliste in Postkontor: abgehakte Mails sind auf eine blasse Zeile zusammengeklappt, dahinter steht: wurde bearbeitet" width="100%"></p>

**Was nicht ankommt, fällt auf.** Ein Tippfehler in der Adresse, ein Postfach, das es nicht mehr gibt, und schon wartet man auf eine Antwort, die nie kommt. Postkontor sammelt solche Meldungen aus allen Konten hinter einem Knopf, der rot leuchtet, sobald etwas offen ist. Dort steht der Grund in einfachen Worten, und mit einem Klick geht die Mail mit der richtigen Adresse noch einmal raus.

<p align="center"><img src="bilder/nicht-angekommen.png" alt="Sammelstelle Nicht angekommen mit Empfänger, Grund und den Knöpfen zum Ansehen und noch einmal Senden" width="100%"></p>

**Falsche Kontonummern fallen auf.** Betrüger verschicken gern Rechnungen, die echt aussehen, nur die Kontonummer ist ihre eigene. Der Kontowächter merkt sich, welches Konto zu welchem Absender gehört. Kommt plötzlich ein anderes, steht groß in der Mail: erst anrufen, dann überweisen. Und mit dem Knopf „Kontoschutz“ warnt man die eigenen Kunden vor demselben Trick. Herrliche Zuarbeit dazu kam von André. Die ganze Geschichte, auch was der Wächter noch nicht kann, steht [hier](docs/KONTOWAECHTER.md).

<p align="center"><img src="bilder/kontowaechter.png" alt="Rote Warnung in einer Mail: andere Kontonummer als bisher, erst anrufen, nicht überweisen" width="100%"></p>

**Aus der Mail direkt in die Rechnung.** Ein Klick auf „Für Kontor“, und Postkontor holt Kunde, Objekt und Auftrag aus der Mail und schickt sie als Arbeitsnotiz an mein Rechnungsprogramm.

Unterm Strich: Das Sortieren von Hand fällt weg, das Postfach bleibt aufgeräumt, und die Zeit ist wieder für die eigentliche Arbeit da.

**Die ersten Tests im echten Betrieb** sind ermutigend. Ein voller Briefkasten mit allem, was der Alltag so hergibt, also Post aus drei Postfächern, doppelt angekommene Mails und Geschäftsbriefe, die über eine Weiterleitung im privaten Postfach gelandet waren, wurde von Postkontor und Mistral sauber auseinandergenommen. Doppeltes ist verschwunden, Falschgelandetes liegt dort, wo es hingehört, und die Ordner sind gefüllt. Dazu lernt Postkontor mit: Wer schon einmal an die Geschäftsadresse geschrieben hat, wird auch über das private Postfach als Geschäftskontakt erkannt. Für die erste große Fassung läuft das erstaunlich rund.

> „Ich kannte so etwas in dieser Form bisher nicht: lokal auf dem eigenen Rechner, ohne Cloud und genau auf einen Handwerksbetrieb zugeschnitten. Vielleicht gibt es das irgendwo schon, mir ist es jedenfalls noch nicht begegnet.“
>
> <sub>Jens Kutzscher, Hausmeisterservice Kutzscher, Leipzig</sub>

## Mistral: die KI im eigenen Rechner

Der Helfer in Postkontor heißt **Mistral NeMo** und kommt von Mistral AI aus Frankreich. Es ist ein offenes Sprachmodell, das über Ollama direkt auf meinem Büro-PC läuft. Keine Mail und kein Kundenname verlässt dafür den Rechner, und es kostet nichts pro Anfrage.

Was Mistral macht:

| | |
|---|---|
| **Lesen** | lange Mails in einem Satz zusammenfassen und eine Antwort vorschlagen, im Ton des Absenders |
| **Schreiben** | aus Stichworten eine Mail machen, verbessern, kürzen, freundlicher oder förmlicher formulieren |
| **Aufräumen** | im Hintergrund erkennen, was geschäftlich, eine Rechnung oder privat ist |
| **Für Kontor** | Kunde, Ansprechpartner, Objekt, Auftrag und Frist aus einer Auftragsmail herauslesen |

Wichtig dabei: Mistral entscheidet nichts allein. Gesendet wird nur auf Klick, an Kontor geht nur, was ich vorher gesehen habe, und meine eigene Einordnung gilt immer vor der der KI.

Am meisten überrascht hat mich, wie schnell das geht. Kein Rechenzentrum, sondern ein normaler Büro-PC mit einer Grafikkarte, wie man sie auch zum Spielen kauft:

<picture><source media="(prefers-reduced-motion: reduce)" srcset="bilder/ruhig/dos-mistral.svg"><img src="bilder/dos-mistral.svg" alt="Grüner DOS-Bildschirm: Mistral NeMo läuft vollständig auf der eigenen Grafikkarte, kein Internet nötig, null Mails verlassen den Rechner" width="100%"></picture>

Das Modell passt komplett in den Speicher der Grafikkarte. Zusammenfassungen und Antwortvorschläge kommen in wenigen Sekunden, und das Aufräumen läuft nebenher, ohne dass die Arbeit stockt. Oben im Programm steht immer, was Mistral gerade tut: „bereit“, „liest“ oder „sortiert 12 von 40“.

## Postkontor und Kontor

Im Hausmeisteralltag ist fast jeder Auftrag eine Mail. Früher hieß das: Mail lesen, Kunde suchen, Adresse abtippen, Objekt notieren und später daraus eine Rechnung machen. Heute läuft es so:

1. Die Mail kommt an, Mistral liest auf dem eigenen Rechner mit.
2. Ein Klick auf „Für Kontor“, und Kunde, Ansprechpartner, Anschrift, Objekt, Auftrag und Frist stehen bereit.
3. Postkontor schaut in der Kundendatenbank von Kontor nach. Ist der Kunde bekannt, steht er mit seiner Kundennummer da. Ist er neu, wird er als neuer Kunde vorgeschlagen.
4. Kurz prüfen, Tresor-PIN eingeben, und die Arbeitsnotiz geht verschlüsselt über den eigenen Server in Deutschland an Kontor.
5. In Kontor wird daraus der Rechnungsentwurf. Neue Kunden legt Kontor erst an, wenn ich das bestätige.

Ist das Internet einmal weg, wartet die Notiz und wird von selbst nachgereicht.

<p align="center"><img src="bilder/kundenabgleich.png" alt="Für Kontor: Der Kunde wurde in Kontor gefunden und ist mit Kundennummer vorausgewählt" width="560"></p>

## Glas, Metall und fünf Farbwelten

<p align="center"><img src="bilder/themen.png" alt="Postkontor in verschiedenen Farbwelten, Formen und Metallen" width="100%"></p>

Die Flächen in Postkontor sehen aus wie dunkles Glas. Dahinter bewegt sich ganz ruhig eine Bahn aus feinen Fäden, und was gerade ausgewählt ist, bekommt eine Kante aus Gold und Silber. Unter „Aussehen“ im Menü stehen fünf Farbwelten zur Wahl: Kontor in Lila, Gold und Silber, Stahl, Mitternacht und Germaine, tiefschwarz mit scharfen Kanten. Bei jeder lassen sich Form und Metall frei wählen: rund, sanft oder kantig, dazu Gold, Bronze, Kupfer, Silber oder alle zusammen. Kanten, Glas und Abstände lassen sich dort ebenfalls einstellen.

Oben lief bis Version 1.7.0 eine kleine Zahnradmaschine. Sie war hübsch, stand aber genau dort, wo man den Knopf zum Abholen sucht. Jetzt sitzt er da, wo er hingehört: gleich neben „E-Mail schreiben“.

## Wenn niemand hinschaut

<p align="center"><img src="bilder/schoner.webp" alt="Bildschirmschoner: Lichtwesen aus feinen Fäden spielen mit der Oberfläche von Postkontor" width="100%"></p>

Nach einer Minute Ruhe erwachen im Fenster Wesen aus Licht. **Emmi**, das M aus der Oberfläche, macht gern etwas kaputt. **Fussel**, ein Ball aus Fäden, bringt alles wieder in Ordnung. Sie spielen Fußball mit den Knöpfen, wollen den Kranich fangen, streiten und vertragen sich. Sie zerlegen dabei wirklich das Bild, das gerade auf dem Schirm steht: Jeder Buchstabe der Mailliste fällt einzeln herunter. Räumt keiner auf, zieht die Schlange aus Metallfäden durch, und wo sie vorbeikommt, setzt sich alles wieder zusammen. Dazwischen kommt Besuch: Wal, Raumschiff, eine Flaschenpost, manchmal ein Polarlicht. Wer nicht möchte, dass dabei Mails zu sehen sind, stellt auf „Verdeckt“, dann stehen dort nur Striche. Eine Bewegung mit der Maus, und alles steht wieder an seinem Platz.

**Zum Vorführen gibt es die Hexe.** Ein Klick auf das Zeichen oben links, und Postkontor ist verhext: Statt der echten Post stehen da Mails vom Grafen Nebelburg und der Drachenhort-Bank. Verschickt oder gelöscht wird dabei nichts, und zurück geht es nur mit der PIN.

<p align="center"><img src="bilder/hexe-tresor.png" alt="Die Hexe verzaubert Postkontor mit erfundenen Mails, daneben die Tresortür mit Tastenfeld" width="100%"></p>

## Was sonst noch alles drinsteckt

Neben den großen Sachen sind es oft die kleinen Dinge, die den Tag angenehmer machen.

**Beim Lesen** zeigt Postkontor fremde Mails in einem abgeschotteten Fenster, damit nichts Schädliches durchkommt, und Bilder von fremden Servern lädt es erst, wenn man das will. Datum und Uhrzeit stehen gut sichtbar oben, und bei dringenden Mails oder einer Bitte um Lesebestätigung gibt es einen klaren Hinweis.

**Beim Aufräumen** fährt mit einem Knopf eine Leiste heraus, mit der man eine Mail löscht, archiviert, verschiebt, markiert, ausdruckt oder als Spam meldet. Wer einmal als Spam gemeldet wurde, landet beim nächsten Mal von selbst im Spam-Ordner. Gesucht wird auf Wunsch über alle Ordner gleichzeitig, und zwar in Betreff, Absender, Text und den Namen der Anhänge.

**Zusammengehörendes bleibt zusammen.** Unter einer Mail steht die ganze Unterhaltung: wer wann was geschrieben hat, die eigenen Antworten eingeschlossen. Ein Klick springt hin.

**Zu früh auf Senden gedrückt?** Fünf Sekunden lang kreist der Kranich noch über dem Bildschirm. Ein Klick auf „Zurückholen“ oder die Escape-Taste, und er kehrt um. Die Mail ist dann nie draußen gewesen.

**Beim Schreiben** bekommt jedes Postfach seine eigene Signatur. Angefangene Mails liegen als Entwurf im Postfach, Anhänge gehen beim Weiterleiten mit, und eine Blindkopie sieht außer dem Absender niemand. Eine Mail lässt sich als dringend markieren oder mit Bitte um Lesebestätigung verschicken, und das Adressbuch aus Thunderbird holt man mit einem Klick herüber.

**Für die Sicherheit** ist der Weg zu Kontor mit einem Tresor geschützt, derselben Stahltür mit vier Ziffern wie in Kontor. Nach fünf falschen Versuchen macht sie Pause, jedes Mal länger. Schaut eine Weile niemand auf den Bildschirm, kommt der Bildschirmschoner, ohne ihn verschwimmt alles, und nach fünf Minuten sperrt sich das Programm. In jedem Fenster gibt es ein kleines Häuschen und „Abbrechen“, damit man nie festhängt und immer mit einem Klick zurück zur Arbeit kommt.

**Links stehen oben die Postfächer und darunter die Ordner**, wie man sie kennt: Posteingang, Markiert, Zurückgestellt, Gesendet, Entwürfe und auf Wunsch der Rest. Sie gelten für alle Postfächer zusammen oder nur für das ausgewählte. Eine Mail, die heute nicht dran ist, stellt man zurück, und sie kommt zur gewählten Zeit wieder herein.

**Die Post liegt doppelt.** Einmal am Tag geht eine verschlüsselte Kopie auf den eigenen Server. Wie die Kiste dorthin kommt und warum der Lagerist nicht hineinschauen kann, steht in [Die Sicherung außer Haus](docs/SICHERUNG.md). Woran ich ein Mailprogramm messe, steht im [Prüfauftrag](docs/PRUEFAUFTRAG-MAILPROGRAMM.md), und was noch fehlt, ehrlich in [dieser Liste](docs/WAS-NOCH-FEHLT.md).

**Fürs Auge** gibt es oben eine Uhr wie in Kontor, daneben „In Time“, die Zeit, die vom Jahr noch übrig ist, das Wetter für Leipzig, eine bunte Zeitleiste bis zum nächsten Abholen, bei dem ein kleiner Düsenjet durchs Bild fliegt.

## Wie es entstanden ist

Postkontor ist nicht auf einmal entstanden, sondern Stück für Stück. Jeden Abend kam etwas dazu, so wie es im Alltag gerade gefehlt hat. Die Bilder zeigen ein paar Stationen auf diesem Weg.

<table>
<tr>
<td width="50%" valign="top"><img src="bilder/schritt1-posteingang.png" alt="Die ersten Mails im Posteingang"><br><b>Die ersten Mails</b><br><sub>Am Anfang stand nur die Frage, ob Postkontor die Mails überhaupt zuverlässig abholen kann. Es konnte, und jedes Postfach bekam von Beginn an seine eigene Farbe.</sub></td>
<td width="50%" valign="top"><img src="bilder/html-sicher.png" alt="Sichere Anzeige einer HTML-Mail"><br><b>Sicher lesen</b><br><sub>Viele Mails enthalten versteckte Bilder, mit denen der Absender sieht, ob und wann man sie geöffnet hat. Postkontor lädt diese Bilder erst, wenn man es ausdrücklich erlaubt.</sub></td>
</tr>
<tr>
<td width="50%" valign="top"><img src="bilder/fuer-kontor.png" alt="Mistral liest einen Auftrag für Kontor heraus"><br><b>Mistral arbeitet für Kontor</b><br><sub>Der erste richtige Zeitgewinn: Aus einer Auftragsmail liest Mistral Kunde, Objekt, Auftrag und Frist heraus, und das Abtippen fürs Rechnungsprogramm entfällt.</sub></td>
<td width="50%" valign="top"><img src="bilder/aktionen-nah.png" alt="Die Aktionen fahren wie eine Schiebetür heraus"><br><b>Alle Aktionen hinter einem Knopf</b><br><sub>Damit die Ansicht ruhig bleibt, liegen Löschen, Archivieren, Verschieben und Co. hinter einem einzigen Knopf und fahren erst auf Klick heraus.</sub></td>
</tr>
<tr>
<td width="50%" valign="top"><img src="bilder/labels.png" alt="Labels-Raum mit farbigen Kacheln"><br><b>Der Labels-Raum</b><br><sub>Wer etwas sucht, öffnet den Labels-Raum. Dann gehört der ganze Bildschirm den Ordnern und Labels, und ein Klick aufs Häuschen führt sofort zurück.</sub></td>
<td width="50%" valign="top"><img src="bilder/schreiben-formatiert.png" alt="Schreibfenster mit Schriftleiste, Mistral und Anhängen"><br><b>Schreiben mit Mistral</b><br><sub>Das Schreibfenster kann Schrift, Farben, Bilder und Anhänge. Mistral sitzt direkt darüber und macht aus ein paar Stichworten eine ordentliche Mail.</sub></td>
</tr>
<tr>
<td width="50%" valign="top"><img src="bilder/loeschen-singularitaet.png" alt="Animation beim Löschen einer Mail"><br><b>Löschen mit kleiner Animation</b><br><sub>Beim Löschen schrumpft die Mail zu einem kleinen Lichtpunkt und verschwindet. So sieht man auf einen Blick, dass sie wirklich weg ist.</sub></td>
<td width="50%" valign="top"><img src="bilder/sperrbildschirm.png" alt="Sperrbildschirm von Postkontor"><br><b>Sichtschutz und Sperre</b><br><sub>Steht man vom Schreibtisch auf, verschwimmt nach einer Minute der Bildschirm, und nach fünf Minuten sperrt sich Postkontor. Erst mit dem eigenen Code geht es weiter.</sub></td>
</tr>
</table>

## Datenschutz

Die wichtigste Regel: **Die Mails bleiben auf dem eigenen Rechner.** Sie werden dort gespeichert, und auch die KI liest sie nur dort. Eine Cloud-KI ist nicht eingebaut. Die geschäftlichen Postfächer liegen bei IONOS in Deutschland, und die Brücke zu Kontor läuft über einen eigenen Server in Deutschland. Ein privates Gmail lässt sich weiter einbinden, das liegt dann natürlich bei Google. Gesendet wird immer nur, wenn ein Mensch auf „Senden“ drückt.

## Was noch kommt

- der Scanner-Knopf im Schreibfenster
- Textbausteine
- Unterhaltungen als zusammenhängender Faden
- Suche im ganzen Text der Mails
- der Kalender, mit Terminen aus Mails
- die Übernahme alter Mails aus Thunderbird

## Angekündigt: das große Vorhaben

Postkontor und Kontor sind erst der Anfang. Das Ziel ist ein eigenes Betriebssystem auf Linux-Grundlage, gemacht für die Arbeit im Handwerksbetrieb: ruhig, in den vertrauten Farben, mit Postkontor und Kontor von Anfang an dabei, und mit den Daten auf dem eigenen Rechner und auf Servern in Deutschland. Bevor die erste Zeile Code entsteht, schreiben wir dafür ein Drehbuch. Noch ist das ein Plan und kein fertiges Programm, aber man kann es hier mitverfolgen.

## Technik und Partner

- **Entwicklung:** Claude von Anthropic schreibt den Code, die Ideen und Tests kommen aus dem Alltag
- **Gerüst:** Electron, ein Quellcode für Windows, macOS und Linux
- **Mail:** imapflow zum Abholen, nodemailer zum Senden, mailparser zum Lesen
- **Datenbank:** PGlite, eine Postgres-Datenbank direkt im Programm, gespeichert im eigenen Datenordner und seit 1.13.0 verschlüsselt (AES-256-XTS); Passwörter verschlüsselt über den Schlüsselbund des Betriebssystems
- **KI:** Mistral NeMo von Mistral AI über Ollama, nur auf dem eigenen Rechner
- **Adressbuch-Übernahme:** sql.js liest das Thunderbird-Adressbuch auf dem Rechner
- **Server und Postfächer:** IONOS in Deutschland; Kontor nutzt Supabase
- **Code und Bilder:** GitHub

## Mitmachen

Wer Erfahrung mit Mailprogrammen, Electron oder lokalen Sprachmodellen hat, ist herzlich eingeladen. Ideen gern als **Issue**, Code als **Pull Request**.

## Lizenz

Apache-2.0, siehe [LICENSE](LICENSE).

## Das Kontor-Universum

| | |
|---|---|
| [**Startseite**](https://github.com/jensklugele/jensklugele) | Wer dahintersteckt, und wie alles zusammenhängt |
| [**Kontor**](https://github.com/jensklugele/kontor-frei) | Rechnungen schreiben, auch per Sprache |
| [**Übergabekontor**](https://github.com/jensklugele/uebergabe-app) | Wohnungen und Zimmer übergeben, mit Fotos und Unterschrift |
| [**Hausmeister Hero**](https://github.com/jensklugele/hausmeister-hero) | Das Spiel zum Feierabend |

<p align="center"><sub>JK Soft · Jens Kutzscher · Leipzig<br>Ideen aus dem Handwerk, Code aus der KI, Daten in der eigenen Hand.</sub></p>
