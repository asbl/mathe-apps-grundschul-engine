# A2 Zwanziger-Rechenrahmen

Datei: `dist/a2_rechenrahmen20.html` · Klassen 1–2 · Komponenten: `abacus`, `cover`

## Übungsformen

| Nr | Modus (`modus=`) | Art | Stufen | Profile |
|---|---|---|---|---|
| 1 | `frei` Freies Schieben | Werkzeug: Zurückstellen, Zahl zeigen (links/rechts je Stange), Griffe zeigen, Aufgabe zeigen (Term aus den Griffen), Tuch, Blitz | – | alle |
| 2 | `stelle` Stelle ein | Zahl einstellen, „Fertig“; Wertung auch nach Griffzahl | 1, 2 | alle |
| 3 | `wieviele` Wie viele? | ablesen; in Standard/Fuchs teils als Blitzblick | 1, 2 | alle |
| 4 | `plusminus` Plus und Minus | erste Zahl ist eingestellt, Kind schiebt dazu/weg; App erkennt, ob der Zehner über die volle Stange gefüllt wurde | 3, 4 | alle |
| 5 | `sagmir` Sag mir, was ich tun soll | Kind wählt die Anweisung, die App schiebt (auch bei falscher Wahl – das Kind sieht, was passiert) | 3, 4 | alle |
| 6 | `augenzu` Augen zu | Rahmen abgedeckt; Stufe 5: nur symbolisch, Rahmen erst als Hilfe | 3, 4, 5 | alle |
| 7 | `doppelt` Doppelt und fast doppelt | unten genauso viele einstellen; Nachbaraufgaben 6 + 7 = 6 + 6 + 1 | 2 | alle |
| 8 | `raetsel` Griff-Rätsel 👥 | A stellt verdeckt ein, B stellt höchstens 4 Fragen (die App antwortet) und rät | 1, 2 | alle |
| 9 | `forscher` Griff-Forscher 🦊 | Griffe für eine Zahl · Welche gehen mit 1 Griff? · Begründe · Griffe von–bis · Gleich viele auf beiden Stangen | 2 | Fuchs |

Stufen (`stufe=`): 1 bis 10 (eine Stange) · 2 bis 20 einstellen · 3 Plus/Minus ohne Übergang · 4 mit Übergang · 5 nur noch im Kopf.

## Einstellungen

Schieberichtung (Voreinstellung: Kugeln starten rechts, links wird gezählt) · Farben der Kugeln · Griffzähler sichtbar ja/nein · Blitzzeit.
Ist „Übungen mit Zeit“ im Lehrkraftbereich aus, zeigt „Wie viele?“ den Rahmen ohne Blitz.

## Diagnose

`GRIFF_EINZEL` (mindestens 3 Griffe mehr als nötig), `Z±1`, `RICHTUNG` (falsche Seite gezählt), `UEBERGANG_FEHLT` (Summe stimmt,
aber die Stange wurde nicht gefüllt bzw. geleert), `MINUS_PLUS`. `GRIFF_EINZEL` und `UEBERGANG_FEHLT` sind Beobachtungen: Die Aufgabe
zählt als richtig, das Kind bekommt einen Impuls statt des Strukturlobs.

Idealgriffe: bis 10 ein Griff, 11 bis 20 zwei Griffe; allgemein braucht jede Stange, die sich ändert, einen Griff.

## Abnahme A2 (aus der App-Karte)

- Kugeln überlappen nie – geprüft beim Ziehen und nach dem Einrasten.
- Schieben fühlt sich direkt an: Die gezogene Kugel folgt dem Finger, Nachbarn werden mitgeschoben, beim Loslassen rasten alle ein – geprüft.
- Griffzähler korrekt bei 50 Testeingaben – geprüft gegen ein Rechenmodell.

## Bekannte Grenzen

- Das Griff-Rätsel und Freies Schieben werden nicht protokolliert.
- Bei „Doppelt und fast doppelt“ zählt das eingetippte Ergebnis; das Einstellen wird nicht erzwungen.
- Der Ziffernblock ist in dieser App schmaler (Tasten weiterhin ≥ 64 px), damit die Kugeln im Querformat mindestens 48 px groß sind.
- Die Komponente `abacus` kann schon 10 Stangen (Hunderter-Rahmen); der Zehner-Griff über mehrere Stangen kommt mit A3.
