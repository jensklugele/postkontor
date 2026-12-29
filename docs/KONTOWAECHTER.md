# Der Kontowächter

*Oder: Warum am Tor einer steht, der sich Gesichter merkt.*

## Die Geschichte

Eine Dachdeckerei schickt seit Jahren ihre Rechnungen. Immer derselbe Name, immer dasselbe Konto. Eines Tages kommt wieder eine. Gleicher Name, gleicher Ton, dazu ein kleiner Satz: „Bitte beachten Sie unsere neue Bankverbindung.“ Wer müde ist, überweist. Das Geld ist weg, und die echte Dachdeckerei wartet noch immer.

Mit Verschlüsselung allein ist das nicht erledigt. Der Umschlag kann noch so gut verschlossen sein, wenn der falsche Brief drinsteckt.

## Wie der Wächter arbeitet

Der Kontowächter merkt sich zu jedem Absender die Kontonummer, die **zuerst** kam. Taucht später eine andere auf, stellt er sich ins Tor:

![Rote Warnung in einer Mail: Achtung, andere Kontonummer. Darunter die bisherige und die neue Nummer und der Rat, erst anzurufen](../bilder/kontowaechter.png)

| Er schlägt an, wenn | Farbe |
|---|---|
| ein bekannter Absender eine andere Kontonummer schickt | rot |
| ein bekannter Name von einer fremden Adresse mit anderer Kontonummer schreibt | rot |
| die Adresse einer bekannten zum Verwechseln ähnlich sieht, etwa `hv-nrod` statt `hv-nord` | rot |
| jemand nur in Worten eine neue Bankverbindung meldet | gelb |

Passt alles, steht dort nur ein leiser Satz. Steht in der Mail gar nichts von einem Konto, sagt er nichts.

**Er lässt sich nicht müde reden.** Schreibt ein Betrüger dreimal mit derselben falschen Nummer, bleibt sie falsch. Datiert er seine Mail zurück, damit sie älter aussieht, hilft das auch nichts. Und was im Spam liegt, zählt nie als Bekanntschaft.

**Das letzte Wort hat der Mensch.** Firmen wechseln wirklich einmal die Bank. Dann ruft man an, und zwar unter der Nummer, die man schon kennt, und bestätigt das neue Konto mit zwei Klicks.

## Der Satz für die Kunden

Der Trick funktioniert auch andersherum, mit einer gefälschten Rechnung im eigenen Namen. Darum gibt es im Schreibfenster den Knopf **Kontoschutz**. Er setzt einen Hinweis in die Mail:

> Zu Ihrer Sicherheit: Unsere Kontonummer ändern wir nie einfach per E-Mail. Kommt Ihnen eine Bankverbindung neu vor, rufen Sie uns bitte vor dem Überweisen unter der Nummer an, die Sie schon von uns kennen.

## Was er noch nicht kann

- **In Anhänge schauen.** Steht die Kontonummer nur in der PDF-Rechnung, sieht er sie nicht. Das ist die größte Lücke und der nächste Schritt.
- **Die erste Rechnung beurteilen.** Kennt er den Absender noch nicht, fehlt ihm der Vergleich. Dann rät er nur, bei größeren Beträgen anzurufen.
- **Den Absender technisch prüfen.** Ob eine Mail wirklich vom angegebenen Server kommt, wertet er noch nicht aus.

Er ist also ein aufmerksamer Pförtner und keine Versicherung.

## Der große Bruder

Der Wächter hier passt auf die Post auf, die hereinkommt. Für die eigenen Rechnungen und Mahnungen gibt es in Kontor den [Kontoschutz](https://github.com/jensklugele/kontor-frei/blob/main/docs/KONTOSCHUTZ.md). Beide sind am selben Morgen entstanden.

## Datenschutz

Alles passiert auf dem eigenen Rechner, in der eigenen Datenbank. Keine Kontonummer wird irgendwo nachgefragt, und keine KI entscheidet mit.

## Zuarbeit

Herrliche Zuarbeit kam von **André**. Er hat sich lange Gedanken gemacht, wie Rechnungen sicher beim Kunden ankommen. Beim gemeinsamen Zerlegen dieser Idee blieb eine Frage übrig, auf die niemand eine Antwort hatte: Was, wenn der Umschlag stimmt, aber das Konto nicht? Aus der Frage wurde am selben Morgen der Kontowächter.

```
C:\POST> WAECHTER.EXE /KONTO
KONTONUMMER GEAENDERT.
(A)NRUFEN, (A)NRUFEN, (A)NRUFEN? _
```

---

[Zurück zu Postkontor](../README.md) · [Die Sicherung außer Haus](SICHERUNG.md) · [Was noch fehlt](WAS-NOCH-FEHLT.md)
