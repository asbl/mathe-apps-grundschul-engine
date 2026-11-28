# C2 Punktefeld mit Malwinkel

Datei: `dist/c2_malwinkel.html` · Klassen 2–3 · Komponenten: `dotfield`, `cover`

## Übungsformen

| Nr | Modus (`modus=`) | Art | Stufen | Profile |
|---|---|---|---|---|
| 1 | `erkunden` Malwinkel erkunden | Werkzeug: Winkel ziehen, Linie quer oder längs setzen, drehen; Aufgabe und Teilaufgaben stehen daneben | 6 | alle |
| 2 | `zeige` Zeige die Aufgabe | Malwinkel auf `4 · 6` einstellen | 1–6 | alle |
| 3 | `siehst` Welche Aufgabe siehst du? | `_ · _ = _` zum Feld; Standard/Fuchs teils als Blitzblick; Stufe 7 mit Zehnerstreifen | 1–7 | alle |
| 4 | `kern` Kernaufgaben finden | Welche Kernaufgabe (2 mal, 5 mal) steckt im Feld? Sie leuchtet nach der Antwort | 3–6 | alle |
| 5 | `zerlegen` Zerlegen | Zerlegungslinie setzen, beide Teilaufgaben und die Summe eintragen – jede richtige Zerlegung zählt | 3–6 | alle |
| 6 | `nachbar` Nachbaraufgaben | eine Reihe mehr oder weniger als die Kernaufgabe: „Wie viel kommt dazu?“ (F-Profil: nur dazu) | 3–6 | alle |
| 7 | `augenzu` Augen zu | „7 · 8 – du weißt 5 · 8 = 40“ mit verdecktem Feld, Aufdecken zur Kontrolle | 4–6 | alle |
| 8 | `reihe` Blitz-Reihe | eine Reihe mit Blitz-Markierung der Kernaufgaben (1, 2, 5, 10 mal); gefragt sind die anderen | 1, 3, 4, 5, 7 | alle |
| 9 | `duell` Malwinkel-Duell 👥 | A stellt verdeckt ein, die App nennt das Ergebnis, B nennt eine passende Aufgabe; Aufdecken zeigt alle richtigen | 6 | alle |
| 10 | `forscher` Malforscher 🦊 | Finde alle Ergebnisse, die nur einmal vorkommen · Begründe · Finde alle Endziffern einer Reihe · Quadrat und Nachbarn · Wie oft kommt ein Ergebnis vor? | 6 | Fuchs |

Stufen (`stufe=`): 1 Reihen 2/5/10 · 2 Quadrataufgaben · 3 Reihen 4/8 · 4 Reihen 3/6 · 5 Reihen 9/7 · 6 gemischt ·
7 mit Zehnerzahlen (3 · 40, Feld aus Zehnerstreifen).

## Das Feld

- Hunderterpunktfeld 10 × 10 mit Fünferlücken. Der Malwinkel rastet immer auf einen Punkt ein (antippen, ziehen oder Pfeiltasten);
  alles außerhalb ist grau abgedeckt.
- Die Zerlegungslinie liegt nur zwischen zwei Reihen (quer) oder zwei Spalten (längs) innerhalb des Winkels. Antippen eines Punktes
  setzt sie unter dessen Reihe bzw. rechts von dessen Spalte; mit den Pfeiltasten lässt sie sich verschieben. Die Teile sind rot und blau.
- Drehen vertauscht Reihen und Spalten (Tauschaufgabe), die Linie dreht mit.
- `r · c` heißt hier: r Reihen mit je c Punkten. Die Tauschaufgabe gilt beim Zeigen und Ablesen als richtig, mit Hinweis
  und Beobachtung `TAUSCH`.

## Diagnose

`NACHBAR_FALSCH` (6 · 7 = 5 · 7 + 6), `REIHE_VERSPRUNG`, `ADDIERT_FAKTOREN`, `ZERL_FALSCH`.

## Abnahme C2 (aus der App-Karte)

- Malwinkel rastet auf Punkte ein: Logiktest (jede Stelle im Feld) und Browsertest (neben den Punkt getippt, gezogen).
- Zerlegungslinie nur zwischen Reihen setzbar: Logiktest über alle Lagen, Browsertest (unter der letzten Reihe und außerhalb geht nichts).
- Teilaufgaben und Gesamtsumme in allen Kombinationen 1–10 × 1–10: Logiktest über alle 900 gültigen Zerlegungen.

## Abweichungen und bekannte Grenzen

- Die Zerlegungslinie wird durch Antippen gesetzt, nicht gezogen.
- In „Zerlegen“ wird quer (nach Reihen) zerlegt; längs geht im Erkunden-Modus.
- Kernaufgaben sind hier 2 mal und 5 mal im Feld; 10 mal und Quadrataufgaben kommen als Kernaufgabe in der Blitz-Reihe bzw. beim Forschen vor.
- Verdoppeln (4 · 7 = 2 · 2 · 7) und der 9er-Trick sind nicht als eigene Form umgesetzt (9 · c als 10 · c − c in den Nachbaraufgaben).
- Erkunden und Duell werden nicht protokolliert.
