# G2 Zufallslabor

Datei: `dist/g2_zufallslabor.html` · Klassen 2–3 · Komponenten: `chance` (neu), `chart` (aus G1), `cover`

## Übungsformen

| Nr | Modus (`modus=`) | Art | Stufen | Profile |
|---|---|---|---|---|
| 1 | `sicher` Sicher – möglich – unmöglich | Kugelglas oder Glücksrad; Ereignis einschätzen (Stufe 2: auch wahrscheinlich / unwahrscheinlich) | 1–2 | alle |
| 2 | `wahrscheinlicher` Was ist wahrscheinlicher? | zwei Farben an einem Gerät (Stufe 2) · zwei Gläser vergleichen (Stufe 3) | 2–3 | alle |
| 3 | `bauen` Glücksrad bauen | Felder umfärben, bis eine Bedingung gilt (am häufigsten, gleich wahrscheinlich, unmöglich, sicher, am seltensten, doppelt so wahrscheinlich) | 2–3 | alle |
| 4 | `vermuten` Vermuten – Versuch – Vergleich | erst vermuten, dann laufen 100 echte Versuche mit mitwachsendem Diagramm | 2 | alle |
| – | `labor` Frei experimentieren | Würfel, zwei Würfel (Summe), Münze, Glücksrad, Kugelglas; 1, 10, 100, 1000 Versuche | – | alle |
| 5 | `rennen` Augensummen-Rennen 👥 | Pferde 2–12; das Pferd mit der gewürfelten Summe läuft, Ziel bei 10 | – | alle |
| 6 | `fair` Ist das Spiel fair? | Farben, Würfelereignisse, Augensummen: fair oder wer hat bessere Chancen? | 3 | alle |
| 7 | `forscher` Zufalls-Fuchs 🦊 | faires Würfelspiel erfinden · faires Summenspiel erfinden · Finde alle Würfelpaare einer Summe · Begründe „Summe 7 so oft wie 12?“ · Möglichkeiten zählen | 3 | Fuchs |

Stufen (`stufe=`): 1 Sicher, möglich, unmöglich · 2 Wahrscheinlicher, Glücksrad, Versuche · 3 Faire Spiele und Augensummen. · 4 Anteile und Würfelrätsel (neu, Kl. 4). Neu: `anteil` Wahrscheinlichkeiten als Anteil („3 von 8“) und Glücksräder vergleichen (Falle: mehr Felder ≠ wahrscheinlicher), `galilei` Galileis Würfelrätsel für Füchse (Summe 9 oder 10 mit drei Würfeln: vermuten, 1000-mal simulieren, 25 gegen 27 Möglichkeiten zählen).

## Zufallsgeräte (`LA.Chance`)

- Ein Modell beschreibt gleich wahrscheinliche Einzelausgänge (Kugeln, Felder, Würfelseiten, 36 Würfe zweier Würfel).
  Daraus entstehen Verteilung (`dist`), Einzelversuch (`sample`, `try` mit Bewegung) und Serien (`series`).
- Zufall aus `crypto.getRandomValues`; ganze Zahlen ohne Schieflage (Verwerfen statt Modulo). Kein Startwert.
- Glücksrad: Felder antippen (auch mit Tastatur) wechselt die Farbe.

## Abnahme G2 (aus der App-Karte)

- **10 000 Würfe in < 1 s:** Der Logiktest simuliert 10 000 Würfe (rund 1 ms) und 360 000 Augensummen in unter 1 s und prüft die Häufigkeiten.
- **Keine Vorhersagbarkeit:** Aufgaben entstehen mit dem Aufgaben-Zufall der Runde; alle Versuche laufen über `LA.Chance`.
  Der Browsertest ruft das freie Experimentieren zweimal mit demselben `seed` in der Adresse auf und erhält verschiedene Ergebnisse;
  der Logiktest prüft, dass Versuche, Serien und Rennen im Quelltext nie den Aufgaben-Zufall benutzen.

## Diagnose

Die App-Karte nennt keine Fehlercodes; abgeleitet sind:

- `SICHER_MOEGLICH`: „sehr wahrscheinlich“ für sicher oder „unwahrscheinlich“ für unmöglich gehalten.
- `GLEICHVERTEILUNG`: alle Ergebnisse für gleich wahrscheinlich gehalten (auch: jede Augensumme gleich oft).
- `ANZAHL_STATT_ANTEIL`: beim Vergleich zweier Gläser nur die Anzahl der Kugeln einer Farbe verglichen.

## Abweichungen und bekannte Grenzen

- Glücksräder haben gleich große Felder (4, 6 oder 8); Felder lassen sich umfärben, aber nicht in der Größe ändern.
- „Vermuten – Versuch – Vergleich“ wählt Geräte mit deutlichem Abstand, damit 100 Versuche die richtige Vermutung fast immer stützen;
  ausgeschlossen ist ein abweichender Versuch nicht.
- Das Fuchs-Spiel „erfinden“ prüft Fairness über gleich viele Möglichkeiten; eigene Spielregeln in Worten lassen sich nicht eingeben.
- Sonderwürfel kommen nur in „Vermuten“ vor; im freien Experimentieren gibt es den normalen Würfel.
- Heftseiten sind Platzhalter (T16).
