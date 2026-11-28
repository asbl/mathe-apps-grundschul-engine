# A3 Hunderter-Rechenrahmen

Datei: `dist/a3_rechenrahmen100.html` · Klassen 2–3 · Komponenten: `abacus` (10 Stangen), `cover` · Layout „side“ (Rahmen links in voller Höhe)

## Übungsformen

| Nr | Modus (`modus=`) | Art | Stufen | Profile |
|---|---|---|---|---|
| 1 | `frei` Freies Schieben | Z/E-Anzeige („4 Z 7 E = 47“), Zahlwort mit Vorlesen, Stangen beschriften, Griffe, Tuch, Blitz | – | alle |
| 2 | `stelle` Stelle ein | Zahl, Zahlwort (vorgelesen) oder Z/E-Angabe einstellen; Griffwertung; Zahlendreher-Warnung | 1, 2 | alle |
| 3 | `wieviele` Wie viele? | ablesen; in Standard/Fuchs teils als Blitzblick | 1, 2 | alle |
| 4 | `dreher` Zahlendreher-Falle | zwei Rahmen (z. B. 46 und 64): Zahlwort hören und zuordnen · „Was ist anders?“ · rechte Zahl nennen | 2 | alle |
| 5 | `nachbar` Nachbarzehner | „__ < 47 < __“ | 2 | alle |
| 6 | `rechnen` Rechnen am Rahmen | ZE ± E, ZE ± Z, ZE ± ZE; F/Standard schieben selbst (P1), Fuchs „Augen zu“ (P3), Stufe 5 nur im Kopf (P4) | 3, 4, 5 | alle |
| 7 | `analogie` Analogie-Leiter | drei verwandte Aufgaben (3 + 4, 33 + 4, 53 + 4 bzw. 3 + 4, 30 + 40, 35 + 40) | 3 | alle |
| 8 | `ergaenzen` Bis zum Zehner, bis 100 | ergänzen; Fuchs und teils Standard mit verdecktem Rahmen | 1, 2 | alle |
| 9 | `suche` Zahlensuche 👥 | A stellt verdeckt ein (oder die App wählt), B rät mit „größer/kleiner“ | – | alle |
| 10 | `forscher` Gleiche Griffe 🦊 | Griffe für eine Zahl · genau 2 Griffe (finde alle) · Behauptung begründen · anders einstellen · Griffe vergleichen | 2 | Fuchs |

Stufen (`stufe=`): 1 Zehnerzahlen · 2 Zahlen bis 100 · 3 Plus/Minus ohne Übergang · 4 mit Übergang · 5 nur noch im Kopf.

## Der Rahmen

- 10 Stangen mit je 10 Kugeln; Stangen 1–5 rot/blau, Stangen 6–10 blau/rot, Trennlinie nach Stange 5.
- Gesten wie A2. Zusätzlich der **Zehner-Griff**: senkrecht über mehrere Stangen ziehen schiebt jede überstrichene Stange ganz
  (rechts begonnen → Kugeln nach links, links begonnen → zurück). Das zählt als ein Griff. Der Griff funktioniert überall im Rahmen,
  nicht nur am Rand.
- Idealgriffe: ein Griff für alle Zehner, ein Griff für die Einer. Beim Rechnen ein Griff je Teilschritt.
- Konvention (einstellbar): „gut lesbar“ heißt volle und leere Stangen und höchstens eine angefangene. 47 + 30 als „drei ganze Stangen
  dazu“ ist also in Ordnung; zwei angefangene Stangen werden als `UEBERGANG_FEHLT` vermerkt (die Aufgabe zählt trotzdem als richtig).

## Einstellungen

Schieberichtung · Farben · Griffzähler · Blitzzeit · Zahlwörter ansagen · Konvention prüfen · Rahmen beim freien Schieben (100 oder 20).

## Diagnose

`DREHER`, `ZEHNER_ALS_EINER`, `GRIFF_EINZEL`, `UEBERGANG_FEHLT`, `Z±1`, `Z±10`, `MINUS_PLUS`, `RICHTUNG`.

## Abnahme A3 (aus der App-Karte)

- 100 Kugeln flüssig: im Testbrowser gemessen (Bildrate beim Schieben, Schwelle 50 Bilder pro Sekunde). Auf einem echten Tablet nicht gemessen.
- Zehner-Griff funktioniert über alle 10 Stangen – geprüft.
- Zahlwörter 1–100 korrekt – geprüft gegen eine ausgeschriebene Liste (inkl. „einundzwanzig“, „hundert“).

## Bekannte Grenzen

- Kugelgröße: In Aufgaben, in denen das Kind selbst schiebt, sind die Kugeln im Tablet-Querformat mindestens 48 px groß. In Aufgaben mit
  Ziffernblock oder Auswahl ist der Rahmen kleiner (dort wird er nur angesehen; Ausnahme: Forscheraufgaben mit Auswahl, in denen man am
  kleineren Rahmen probieren kann).
- Die Hilfe „Stangen nummeriert“ beschriftet die Stangen mit 10 bis 100; eine eigene Z/E-Farbmarkierung gibt es als Rahmen um Zehner (rot)
  und Einer (blau).
- Zahlensuche und Freies Schieben werden nicht protokolliert.
