# A6 Hunderterfeld

Datei: `dist/a6_hunderterfeld.html` · Klassen 2–3 · Komponenten: `pointfield` (neu), `cover`

## Übungsformen

| Nr | Modus (`modus=`) | Art | Stufen | Profile |
|---|---|---|---|---|
| 1 | `zeigen` Zahl zeigen | Zahl im Feld markieren; richtig zählt immer, die App wertet zusätzlich, ob strukturiert gezeigt wurde | 1–2 | alle |
| 2 | `wieviele` Wie viele? | strukturierte Bilder; im Standard- und Fuchs-Profil auch verstreute Punkte und Blitzblick (2,5 s) | 1–2 | alle |
| 3 | `bis100` Bis 100 | „Wie viele Punkte sind nicht markiert?“ | 3 | alle |
| 4 | `rechnen` Plus und Minus im Feld | erste Zahl liegt rot im Feld, die zweite wird blau markiert (Plus: dazu · Minus: auf den roten Punkten) | 4 | alle |
| 5 | `zerlegen` Zerlegungen | eine Zahl auf drei Arten in Rot und Blau zeigen, jede Art mit „Merken“ festhalten | 2 | alle |
| 6 | `forscher` Punkte-Rätsel 🦊 | Abdeckblatt: Finde alle Abdeckungen für eine Anzahl · Begründe, warum eine Anzahl nie geht · Finde alle Anzahlen, die gehen · abgedeckte Punkte · Punkte je Zeile | 2 | Fuchs |

Stufen (`stufe=`): 1 Zehnerzahlen · 2 bis 100 mit Zehnern und Einern · 3 Ergänzen · 4 Rechnen.

## Bedienung des Feldes (`LA.PointField`)

- 10 × 10 Punkte mit Lücke nach der 5. Spalte und nach der 5. Zeile.
- Punkt antippen: markieren (derselbe Punkt in derselben Farbe: Markierung weg).
- Rechteck aufziehen: mit einem Finger von Punkt zu Punkt ziehen.
- Ganze Zeile: Pfeil am Zeilenanfang antippen.
- Farben Rot und Blau (T16: Farben der Wendeplättchen), dazu Radieren und „Alles löschen“.
- Abdeckblatt (Punkte-Rätsel): L-förmiges Blatt, die Ecke wird gezogen; sichtbar bleibt ein Rechteck oben links.
- Tastatur: Pfeiltasten bewegen den Rahmen (oder das Blatt), Leertaste markiert, Z markiert die Zeile.

## Profile

- F: Zahlen zeigen bis 59, Bis 100 nur mit Fünfer- und Zehnerzahlen, Rechnen ohne Überschreiten, Zerlegungen bis 40; nur strukturierte Bilder.
- Fuchs: Rechnen immer mit Überschreiten, Zerlegungen ab 41, mehr verstreute Bilder.

## Diagnose

`DREHER` (37 ↔ 73), `Z±1`, `Z±10` bei falschen Zahlen. Als Beobachtung bei richtiger Antwort in „Zahl zeigen“:
`STRUKT_IGN` (Punkte liegen nicht als volle Zeilen von oben) und `ZAEHLT` (zehn oder mehr Punkte einzeln angetippt).

## Abnahme A6 (aus der App-Karte)

- Rechteck-Aufziehen mit einem Finger: Zeigerereignisse mit `touch-action: none`; im Browsertest mit einem Zeiger gezogen.
- Lücken in beiden Richtungen sichtbar: im Browsertest gemessen (Abstand nach der 5. Spalte/Zeile größer als sonst).

## Abweichungen und bekannte Grenzen

- Plus/Minus: Gewertet wird das eingetippte Ergebnis; das Markieren ist die Handlung dazu und wird im Protokoll vermerkt (Zahl der blauen Punkte), aber nicht erzwungen.
- Zerlegungen: vertauschte Farben (60 + 4 und 4 + 60) gelten als dieselbe Art.
- Abdeckblatt: nur die L-Form mit sichtbarem Rechteck oben links; ein frei verschiebbares rechteckiges Blatt gibt es nicht.
- Blitzblick mit fester Zeigedauer (2,5 s), nicht einstellbar.
- Im Hochformat mit Ziffernblock (Plus/Minus, Punkte-Rätsel) ist das Feld klein; einzelne Punkte sind dann kleiner als 48 px. Rechteck-Aufziehen und Zeilenköpfe bleiben gut bedienbar; im Querformat ist das Feld groß.
- Heftseiten sind Platzhalter (T16).
