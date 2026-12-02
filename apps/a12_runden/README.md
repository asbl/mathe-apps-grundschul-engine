# A12 Große Zahlen und Runden

Datei: `dist/a12_runden.html` · Klassen 3–4 · Komponenten: `numberline`, `cover` · Spezifikation: LERNAPPS_ERWEITERUNG.md, X4 A12

## Übungsformen

| Nr | Modus (`modus=`) | Art | Stufen | Profile |
|---|---|---|---|---|
| 1 | `kugel` Rollende Kugel | Strahl-Ausschnitt zwischen den Nachbarn mit markierter Mitte; die Kugel rollt zum näheren Nachbarn, genau in der Mitte nach rechts | 1–4 | alle |
| 2 | `runde` Runde auf … | gerundete Zahl eintippen; Hilfe und Lösung zeigen den Strahl mit rollender Kugel | 1–4 | alle |
| 3 | `bereich` Welche Zahlen werden zu …? | kleinste und größte Zahl, die auf einen Wert gerundet werden (`_ bis _`), eindeutige Grenzen | 5 | alle |
| 4 | `detektiv` Richtig gerundet? | Behauptung prüfen; falsche Behauptungen enthalten die typischen Fehler (abschneiden, Nullen, Kette, Stelle, Mitte) | 2–4 | alle |
| 5 | `sache` Runden im Alltag | Wann darf man runden? · Zuschauer, Einwohner, Entfernungen, Preise auf eine sinnvolle Stelle runden | 6 | alle |
| 6 | `ueberschlag` Überschlag-Schnellrunde | beide Zahlen runden, dann rechnen (Brücke B7) | 2–4 | alle |
| 7 | `galerie` Millionen-Galerie | Stützpunkte zur Größenvorstellung: drei Größenordnungen zur Wahl (Klasse, Schulfest, Stadion, Großstadt …) | 4 | alle |
| 8 | `duell` Rundungs-Duell 👥 | fünf Ziffernkarten zu einer Zahl legen, die auf die Zielzahl gerundet wird; Punkte je Kind | – | alle |
| 9 | `forscher` Runden-Fuchs 🦊 | Zahl mit zwei Rundungen (auf Tausender 30 000, auf Hunderter 29 900): kleinste und größte · Wie lange dauern 1000, 100 000, 1 000 000 Sekunden? | 4 | Fuchs |

Stufen (`stufe=`): 1 auf Zehner bis 1000 · 2 auf Hunderter bis 10 000 · 3 auf Tausender bis 100 000 · 4 beliebige Stelle bis 1 000 000 · 5 Bereiche · 6 Sachsituationen.

## Runden

- Runden heißt: der nähere Nachbar an der Rundungsstelle. Genau in der Mitte wird aufgerundet (schulinterne Festlegung X6); die Kugel rollt dann nach rechts.
- Gerechnet wird ganzzahlig (`round(n, p) = ⌊(n + p/2) / p⌋ · p`); der Test bestätigt das über die Ziffern.
- Große Zahlen nach Q1 mit schmalem Leerzeichen (45 678).

## Diagnose

- `RUND_STELLE`: auf eine andere Stelle gerundet.
- `RUND_ABSCHNEIDEN`: immer abgerundet (Stellen abgeschnitten).
- `RUND_NULLEN`: Stellen rechts nicht auf 0 gesetzt (45 678 → 46 678).
- `RUND_MITTE`: in der Mitte abgerundet bzw. Bereichsgrenze an der Mitte falsch.
- `RUND_KETTE`: schrittweise gerundet (4449 → 4450 → 4500). Nach einem Fehler erscheint unter der Aufgabe eine kurze Erklärung (Abnahme).

## Abnahme A12

- Kettenrunden-Fehler wird erkannt und erklärt: Logiktest (`roundError(4449, 100, 4500)`) und Browsertest (Erklärung sichtbar).
- Bereichsaufgaben haben eindeutige Grenzen: Der Logiktest bestimmt kleinste und größte Zahl durch Probieren aller Zahlen.

## Abweichungen und bekannte Grenzen

- Die Rundungsstelle wird genannt; das Antippen einer Stellentafel-Spalte zur Wahl der Rundungsstelle ist nicht umgesetzt.
- Die Millionen-Galerie fragt Stützpunkte als Auswahl ab; Ordnen auf einem logarithmischen Strahl ist laut Spezifikation nicht vorgesehen.
- Heftseiten sind Platzhalter (T16).
