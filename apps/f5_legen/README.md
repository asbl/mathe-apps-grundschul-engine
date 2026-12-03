# F5 Legen und Auslegen

Datei: `dist/f5_legen.html` · Klassen 1–3 · Komponenten: `tiles` (neu), `cover`

## Übungsformen

| Nr | Modus (`modus=`) | Art | Stufen | Profile |
|---|---|---|---|---|
| 1 | `umriss` Umriss auslegen | Umriss mit Quadraten und Dreiecken (Stufe 1) oder Winkelsteinen (Stufe 2) genau bedecken | 1–2 | alle |
| 2 | `wieviele` Wie viele Plättchen? | Figur ohne Kästchenlinien; Quadrate durch Antippen hineinlegen und zählen | 1–2 | alle |
| 3 | `groesser` Welche Fläche ist größer? | zwei Figuren; „Auslegen“ zeigt die Einheitsquadrate | 2 | alle |
| 4 | `quadrate` Quadrate in der Figur | alle Quadrate zählen, auch die großen (K3-20) | 2–3 | alle |
| 5 | `tangram` Tangram-Figuren | sieben Teile in eine Figur legen (Quadrat, Dreieck, Trapeze, Rechteck, Parallelogramm, Boot) | 2–3 | alle |
| 6 | `pentomino` Pentomino-Schachteln | 3 mal 5 mit drei, 4 mal 5 mit vier Pentominos füllen | 3 | alle |
| 7 | `duell` Lege-Duell 👥 | abwechselnd Pentominos auf ein 8-mal-8-Feld; wer kein Teil mehr legen kann, verliert | – | alle |
| 9 | `formen` Formen | Kreis, Dreieck, Viereck: alle einer Art antippen (Farbe, Größe und Lage wechseln) · Ecken zählen (Kreis: 0) · Muster aus Formen fortsetzen | 4 | alle |
| 8 | `forscher` Flächen-Fuchs 🦊 | größter und kleinster Umfang mit n Quadraten · Begründe „gleiche Fläche, gleicher Umfang?“ · Finde alle Figuren mit Umfang/Fläche k · Umfang bestimmen | 3 | Fuchs |

| 10 | `parkett` Parkett: lückenlos auslegen? | Quadrat, Rechteck, Dreieck, Sechseck, Parallelogramm, Trapez (ja) · Fünfeck, Achteck, Kreis (nein); danach wird das Parkett bzw. die Lücken gezeigt (Erweiterung 1.1, W-F5) | 5 | alle |
| 11 | `zerschneiden` Parallelogramm zum Rechteck | richtige Schnittlinie wählen (Höhe) · Fläche als Grundseite · Höhe; das abgeschnittene Dreieck wandert nach rechts | 5 | alle |

Stufen (`stufe=`): 4 Kreis, Dreieck, Viereck (W-F5 Stufe 0, Kl. 1, steht vorne, liest vor) · 1 Quadrate und Dreiecke · 2 Winkelsteine, Flächen, Tangram · 3 Tangram, Pentominos, Umfang. · 5 Parkett und Zerschneiden (neu, Kl. 4).
Förderprofil: beim Tangram liegen vier Teile fest, bei den Pentominos eines; Figuren mit Kästchenlinien.

## Legeplättchen (`LA.Tiles`)

- Jedes Kästchen besteht aus vier Vierteldreiecken. Ein Plättchen ist eine Menge solcher Viertel; Drehen (90°) und Wenden
  bilden Viertel auf Viertel ab. So lassen sich Quadrat, halbes Quadrat, Winkelstein, alle Tangram-Teile und die 12 Pentominos gleich behandeln.
- Bedienung: Plättchen antippen, dann auf das Brett tippen – oder ziehen. „Drehen“, „Wenden“, „Zurücklegen“ als Knöpfe.
- Malmodus für Einheitsquadrate: Kästchen antippen legt ein Quadrat oder nimmt es weg; Zähler für Fläche und Umfang.

## Abnahme F5 (aus der App-Karte)

- **Einrasten mit Toleranz:** Beim Loslassen rastet ein Plättchen im nächsten Kästchen ein (halbes Kästchen Toleranz);
  beim Antippen wird, wenn es dort nicht ganz passt, ein Kästchen daneben gesucht. Im Browsertest geprüft.
- **Prüfung über Flächenabdeckung (Rasterisierung):** Richtig ist, wenn die Viertel der gelegten Plättchen den Umriss genau
  bedecken – ohne Lücke, Überstand oder Überlappung. Wie die Plättchen liegen, ist egal.
- **Pentomino-Lösungen nicht hartkodiert:** Die Teile einer Schachtel werden zufällig gewählt; ein allgemeiner Löser
  (exakte Überdeckung) prüft die Lösbarkeit und liefert die Lösung für Hilfe 2. Dasselbe gilt für Tangram. Ein Test prüft,
  dass der Quelltext keine eingetragenen Lösungen enthält.

## Diagnose

Die App-Karte nennt keine Fehlercodes; abgeleitet sind:

- `NUR_EINZELNE`: nur die kleinen Quadrate gezählt · `UMFANG_FLAECHE`: Umfang und Fläche verwechselt.

## Abweichungen und bekannte Grenzen

- Drehen nur in 90°-Schritten (die App-Karte nennt 45°/90° und Zwei-Finger-Drehung). Die Tangram-Figuren sind so gewählt,
  dass alle Teile dabei auf dem Raster liegen; Figuren, die 45°-Drehungen brauchen, kommen nicht vor.
- Größter und kleinster Umfang sind für bis zu 9 Quadrate durch vollständige Suche bestätigt, für 10 und 12 nach der Formel.
- Halbe Kästchen zählt der Flächenzähler nur beim Auslegen von Umrissen mit, nicht im Malmodus.
- Im Lege-Duell wählt das Kind ein Teil aus einer Leiste; es liegt immer nur das aktuelle Teil neben dem Feld.
- Heftseiten sind Platzhalter (T16).
