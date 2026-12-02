# F6 Lage, Wege und Muster

Datei: `dist/f6_lage_wege_muster.html` · Klassen 1–3 · Komponenten: `gridplan` (neu), `cover`

## Übungsformen

| Nr | Modus (`modus=`) | Art | Stufen | Profile |
|---|---|---|---|---|
| 1 | `wo` Wo liegt …? | Szene mit Gegenständen: „Wo liegt der Ball?“ · „Was liegt links neben dem Stuhl?“ | 1 | alle |
| 2 | `lege` Lege nach Anweisung | „Lege den Ball links neben den Stuhl.“ – Feld antippen | 1 | alle |
| 3 | `ziel` Wegbeschreibung lesen | Pfeilcode lesen, Zielfeld im Gitterplan antippen | 1–2 | alle |
| 4 | `programmieren` Weg programmieren | Pfeile in die Leiste legen, „Los“ lässt die Figur laufen | 2–3 | alle |
| 5 | `kuerzester` Kürzester Weg | wie 4, aber nur der kürzeste Weg um die Hindernisse gilt | 3 | alle |
| 6 | `muster` Muster fortsetzen, Fehler finden | Formenband fortsetzen · die falsche Form antippen | 1–2 | alle |
| 7 | `wachsend` Wachsende Muster | drei Stufen und Tabelle; Anzahl für Stufe 5 bis 7 (Stufe 2) oder Stufe 10, 12, 20 (Stufe 3) | 2–3 | alle |
| 8 | `schatz` Schatzsuche 👥 | Kind 1 versteckt den Schatz, Kind 2 fragt nach Feldern: „wärmer“, „kälter“ | – | alle |
| 10 | `sehen` Genau hinsehen | gleich großes Bild · Was passt nicht? · Was sieht der Hase? (gegenüber, links und rechts vertauscht) · Wege nachspuren · gleiches Muster · Muster ins leere Gitter übertragen; Bilder Q3 | 4 | alle |
| 9 | `forscher` Wege-Fuchs 🦊 | kürzeste Wege zählen · Finde alle kürzesten Wege · Streichholzmuster · Begründe „Stufe 10 hat …“ · Perspektivwechsel | 3 | Fuchs |

Stufen (`stufe=`): 4 Wahrnehmung: genau hinsehen (W-F6 Stufe 0, Kl. 1, steht vorne, liest vor) · 1 Lagewörter und kurze Wege · 2 Wege im Plan und Muster · 3 Hindernisse und wachsende Muster.

## Gitterplan (`LA.GridPlan`)

- Feldnamen wie im Stadtplan: A1 oben links, Buchstaben nach rechts, Zahlen nach unten.
- Pfeilcode `r l u d`; die Figur läuft Feld für Feld, stößt sie an (Rand, Hindernis), bleibt sie stehen.
- `walk` (Weg ablaufen) und `shortest` (kürzeste Länge und Anzahl kürzester Wege, Breitensuche) rechnen ohne Oberfläche.

## Abnahme F6 (aus der App-Karte)

- **Links/rechts aus Sicht des Kindes:** In allen Übungsformen ist „links“ die linke Bildschirmseite. Der Logiktest prüft das
  für Lage- und Legeaufgaben, der Browsertest misst die Lage der Felder am Bildschirm.
- **Perspektivwechsel nur in gekennzeichneten Fuchs-Aufgaben:** nur die Forscheraufgabe `perspektive`; sie beginnt mit
  „Achtung, Perspektivwechsel!“ und zeigt die beiden Sitzplätze.

## Diagnose

Die App-Karte nennt keine Fehlercodes; abgeleitet sind:

- `LINKS_RECHTS`: links und rechts verwechselt (Lage, Legen, Pfeile gespiegelt gelesen, eigene Sicht beim Perspektivwechsel).
- `EIN_FELD_DANEBEN`: ein Feld, eine Stelle im Muster oder eine Stufe daneben; Weg endet ein Feld vor dem Ziel.

## Abweichungen und bekannte Grenzen

- Szenen sind ein Feld mit beschrifteten Gegenständen (keine gezeichneten Zimmer); Lagewörter: links neben, rechts neben, über, unter.
- Muster: Formenfolgen mit Kreis, Quadrat, Dreieck in vier Farben. Drehmuster, Bandmuster auf Karopapier und eigenes Zeichnen fehlen.
- Die Schatzsuche vergleicht jede Frage mit der vorigen (wärmer, kälter, gleich warm); der Abstand zählt in Feldern waagerecht plus senkrecht.
- „Kürzeste Wege zählen“ lässt nur Schritte nach rechts und unten zu (Start A1 oben links).
- Heftseiten sind Platzhalter (T16).
