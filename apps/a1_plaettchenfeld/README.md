# A1 Plättchenfeld (Fünfer-, Zehner-, Zwanzigerfeld) mit Blitzblick

Datei: `dist/a1_plaettchenfeld.html` · Klassen 1–2 · Komponenten: `tokenfield`, `cover`

## Übungsformen

| Nr | Modus (`modus=`) | Art | Stufen | Profile |
|---|---|---|---|---|
| 1 | `frei` Freies Legen | Werkzeug ohne Aufgabe: Farben, Streichen, Alle wenden, Leeren, Zahl/Aufgabe zeigen, Tuch, Blitz | – | alle |
| 2 | `lege` Lege die Zahl | Feld legen, „Fertig“; Rückmeldung auch zur Struktur | 1, 2, 4 | alle |
| 3 | `wieviele` Wie viele? | Feld ablesen, Ziffernblock | 1–5 | alle |
| 4 | `blitz` Blitzblick ⏱ | Feld kurz sichtbar, dann Tuch; danach „Wie hast du es gesehen?“ | 1, 2, 4 | S, Fuchs |
| 5 | `zerlegen` Zerlegen sehen | Plusaufgabe bzw. beide Tauschaufgaben in Lücken schreiben | 1, 2, 4 | alle |
| 6 | `freunde` Zehnerfreunde | fehlende bis 10/20; F: dazulegen (P1), S: sichtbar oder zugedeckt (P2/P3), Fuchs: zugedeckt (P3) | 2, 4 | alle |
| 7 | `plusminus` Plus und Minus legen | F: selbst legen/streichen (P1), S/Fuchs: App legt vor (P2); „Erst bis 10“ | 6, 7 | alle |
| 8 | `doppel` Verdoppeln | unten genauso viele legen, Doppelaufgabe | 2, 4 | alle |
| 9 | `passt` Passt das? | Feld und Term vergleichen, sonst verbessern | 2, 4 | alle |
| 10 | `memory` Memory 👥 | Paare Feld – Zahl (Fuchs: Feld – Term), allein oder zu zweit | 2, 4 | alle |
| 11 | `duell` Zahl-Duell 👥⏱ | geteilter Bildschirm, obere Hälfte gedreht, zwei Hände gleichzeitig | 2, 4 | S, Fuchs |
| 12 | `forscher` Lege anders 🦊 | Finde alle · Begründe · Gleich viele in beiden Reihen · Geht das? · Anders legen | 2, 4 | Fuchs |

Stufen (`stufe=`): 1 Fünferfeld bis 5 · 2 Zehnerfeld bis 10 · 3 Zehnerfeld beliebige Lage · 4 Zwanzigerfeld bis 20 ·
5 Zwanzigerfeld beliebige Lage · 6 Plus/Minus ohne Zehnerübergang · 7 mit Zehnerübergang. Nicht jede Übungsform nutzt jede Stufe (siehe Tabelle).

## Einstellungen (Lehrkraftbereich → Einstellungen)

Feld beim freien Legen · Farben der Wendeplättchen (rot/blau, rot/gelb, blau/gelb; die zweite Farbe trägt immer einen Ring) ·
Blitzzeit 500–2000 ms · Füllregel (frei / erst die obere Reihe / erst das erste Zehnerfeld). Die Füllregel bestimmt auch, wie die App
„strukturiert“ legt (reihenweise oder zehnerfeldweise).

## Diagnose

`Z±1`, `Z±10`, `ZAEHLT` (≥ 6 Plättchen einzeln angetippt; Blitzblick-Antwort „gezählt“), `STRUKT_IGN` (mit Lücken gelegt),
`TAUSCH`, `ERG_FALSCH`, `MINUS_PLUS`. `ZAEHLT` und `STRUKT_IGN` sind Beobachtungen: Sie werden auch bei richtiger Antwort protokolliert
und erscheinen im Lehrkraftbereich bei den Fehlertypen. Kompetenzen und Heftverweise (Platzhalter „S. ?“) stehen im Manifest.

## Abnahme A1 (aus der App-Karte)

- Lücke nach jeder 5. Spalte sichtbar – geprüft (Geometrie und Browser).
- 20 Plättchen in < 3 s per Ziehen legbar – geprüft (zwei Griffe).
- Blitzblick-Timer genau ± 50 ms – geprüft (gemessen ca. 12 ms Abweichung in Chromium, unter 15 ms in WebKit).
- Partnerduell mit zwei Händen gleichzeitig – geprüft mit zwei gleichzeitigen Berührungen (Chromium).

## Bekannte Grenzen

- Blitzblick als Partnerform („Du zeigst – ich sage“) läuft über **Freies Legen** mit den Knöpfen „Tuch“ und „Blitz“, nicht als eigene Runde.
- Partnerspiele (Memory, Duell) und Freies Legen werden nicht protokolliert.
- Bei „Plus und Minus legen“ und „Verdoppeln“ zählt das eingetippte Ergebnis; das Legen selbst wird nicht erzwungen.
- Stufenvorrat ist bei kleinen Feldern begrenzt (z. B. Verdoppeln im Zehnerfeld: 5 Aufgaben) – in längeren Runden können sich Aufgaben wiederholen.
- Im Zahl-Duell tippen die Kinder eine von vier Zahlen an (kein Ziffernblock), damit ein Tipp genügt.

## Erweiterung 1.1 (W-A1)

- Neue Feldform **Rechenstreifen** (`strip`, 1 × 10 mit Farbwechsel nach 5; `strip2` zwei Streifen) in `core/components/tokenfield.js`, gleiche Gesten wie die anderen Felder.
- Neue Stufen mit neuer ID und `order` (vor Stufe 1): 8 „Rechenstreifen bis 5“ (Lege die Zahl), 9 „Rechenstreifen bis 10“ (Lege die Zahl, Wie viele?, Blitzblick, Eine Zahl – viele Bilder). Alle bisherigen Stufen-IDs und Adressen bleiben gültig.
- Neuer Modus `bilder` **Eine Zahl – viele Bilder** (AB II, Stufen 9 und 2): Rechenstreifen, Zehnerfeld, Würfelbild, Fingerbild (Komponente `zahlbilder` aus A10). Streifen und Zehnerfeld zeigen dieselbe Farbaufteilung.
- Mit 13 Übungen im Forscherprofil zeigt der Startbildschirm vier Spalten (Kern: `is-lots` ab 12 Übungen).

