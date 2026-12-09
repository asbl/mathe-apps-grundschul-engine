# C12 Potenzfunktionen

Datei: `dist/c12_potenzfunktionen.html` · Klasse 10 · Komponenten: `plot` (Koordinatensystem mit Funktionsgraphen, `core/components/plot.js`)

| Nr | Modus (`modus=`) | Art | Selbstdiagnose Kl. 10 |
|---|---|---|---|
| 1 | `zuordnen` Graph und Term | Graph → Term (Stufe 2 mit Faktor) | Nr. 14 |
| 2 | `eigenschaften` Eigenschaften | Symmetrie, D, W, Verlauf; Hilfe zeichnet den Graphen | Nr. 15 |
| 3 | `verschieben` Verschieben und Strecken | grauer Ausgangsgraph, blauer Graph → Term; Hilfe zeigt Scheitel oder Asymptoten; Stufe 3 nur Hyperbeln | Nr. 16, 17 |
| 4 | `schnitt` Schnittpunkte | Schnittstellen; Stufe 2 mit x = 0 durch Ausklammern | Nr. 18 |
| 5 | `bestimmen` Exponent und Faktor | n und a aus zwei Punkten | Nr. 19 |
| 6 | `wirkung` Wenn x wächst | Faktor (Stufe 1) und Prozent (Stufe 2) | Nr. 20 |
| 7 | `sachkontext` Sachzusammenhang | Zahleingabe (mit Komma), Wert und Stelle | Nr. 21 |

Komponente `plot`: `LA.Plot.svg({ x, y, fns, hlines, vlines, points, step, ystep, unit, uy })` – nur Darstellung. `LA.Plot.segments` teilt einen Graphen an Polstellen, damit keine senkrechte Linie entsteht.

`tasks.test.js` rechnet jede Aufgabe nach (Terme werden ausgewertet, Schnittstellen numerisch gesucht) und stellt sicher, dass kein Ablenker zufällig richtig ist.
