# D4 Zauberquadrate und Ziffernkarten

Datei: `dist/d4_zauberquadrate.html` · Klassen 2–3 · Komponenten: `cover` (Quadrat und Karten sind Teil der App)

## Übungsformen

| Nr | Modus (`modus=`) | Art | Stufen | Profile |
|---|---|---|---|---|
| 1 | `fuellen` Zauberquadrat vervollständigen | 2 bis 5 Lücken; F und Standard sehen die Zauberzahl, Fuchs nicht | 1–2 | alle |
| 2 | `legen` Zauberquadrat aus 1 bis 9 legen | Karte antippen, dann Feld; Summen aller Reihen, Spalten und Diagonalen laufen mit und werden grün, wenn alle gleich sind | 1 | alle |
| 3 | `wenn` Was passiert, wenn …? | zu jeder Zahl k addieren · alles verdoppeln: neue Zauberzahl? · Mitte aus der Zauberzahl | 1–2 | alle |
| 4 | `groesste` Größte und kleinste Zahl | Ziffernkarten der Reihe nach in die Stellen legen (auch mit 0) | 1–2 | alle |
| 5 | `ziel` Ziffernkarten-Ziele | alle Karten zu `_ _ _ + _ _ _` legen, Summe möglichst nah am Ziel | 2 | alle |
| 6 | `duell` Ziffern-Duell 👥 | abwechselnd Ziffern ziehen und in die eigene Zahl setzen; die größere Zahl gewinnt | – | alle |
| 7 | `tausch` Quadrat-Tausch 👥 | Editor: Zauberquadrat mit Lücken erfinden, weitergeben (auch als Code), lösen | – | alle |
| 8 | `forscher` Zauber-Fuchs 🦊 | Begründe die 5 in der Mitte · Anzahl dreistelliger Zahlen aus drei Karten · Finde alle Zauberquadrate · Zauberzahl für a bis a + 8 · Finde alle Eckzahlen | 2 | Fuchs |

Stufen (`stufe=`): 1 Zahlen bis 20, zwei bis drei Ziffernkarten · 2 Zahlen bis 100, drei bis vier Ziffernkarten. · 3 bis 10 000 und Ziffernkarten · schriftlich multiplizieren · 4 bis 1 000 000 (beide neu, Kl. 4; Zauberquadrate aus Stufenzahlen). Neu: `malkarten` Größtes (kleinstes) Produkt aus vier Ziffernkarten als ZE · ZE (Stufe 3, Fehlercode `PRODUKT_NICHT_BEST`).

## Abnahme D4 (aus der App-Karte)

- Prüfung auf Zauberquadrat-Eigenschaft für beliebige Lösungen: `isMagic` rechnet alle acht Summen nach; hinterlegte Lösungen
  werden nicht verglichen. Beim Legen aus 1 bis 9 zählt jede der acht Drehungen und Spiegelungen (Browsertest), der Logiktest
  prüft `isMagic` gegen eine zweite Rechnung für 20 000 Quadrate und alle 362 880 Anordnungen von 1 bis 9 (genau 8 Zauberquadrate).

## „Was passiert, wenn …?“ und Editor (Gruppe D)

- Form 3 fragt nach der Wirkung einer Veränderung; nach der Antwort erscheint das neue Quadrat.
- Quadrat-Tausch: Kind 1 trägt Zahlen ein; „Weitergeben“ verlangt genau eine Lösung (sonst „Trage noch mehr Zahlen ein“ oder
  „Daraus wird kein Zauberquadrat“). Code: `ZQ-` und neun Felder Zeile für Zeile, `x` für Lücken, z. B. `ZQ-2-9-x-x-5-x-x-x-x`.

## Diagnose

- `ZAUBER_SUMME`: eine Reihe, Spalte oder Diagonale hat nicht die Zauberzahl · `ZAUBER_DOPPELT`: Zahl doppelt oder außerhalb 1 bis 9.
- `STELLENWERT`: Ziffern nicht nach dem Stellenwert geordnet · `NULL_VORN`: Null an der ersten Stelle.

Die App-Karte nennt für D4 keine Fehlercodes; diese sind aus den Übungsformen abgeleitet.

## Abweichungen und bekannte Grenzen

- Karten werden angetippt, nicht gezogen.
- Bei den Ziffernkarten-Zielen zählt eine Summe, die höchstens 10 (zweistellig: 3) schlechter ist als die beste; das Lob nennt die beste.
- Ziffern-Duell: nur „größere Zahl gewinnt“ (keine Zielzahl).
- Der Code wird über die Tastatur eingegeben. Heftseiten sind Platzhalter (T16).
