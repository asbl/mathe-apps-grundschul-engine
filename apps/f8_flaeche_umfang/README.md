# F8 Fläche und Umfang

Datei: `dist/f8_flaeche_umfang.html` · Klasse 3–4 · Komponenten: `cover` (Kästchenpapier und Figuren in der App) · Spezifikation: LERNAPPS_ERWEITERUNG.md, X4 F8

## Übungsformen

| Nr | Modus (`modus=`) | Art | Stufen | Profile |
|---|---|---|---|---|
| 1 | `auslegen` Auslegen und zählen | Quadrate legen (antippen), Fläche angeben; Stufe 4 zusammengesetzte Figuren | 1, 4 | alle |
| 2 | `rand` Rand ablaufen | Randstücke markieren, Umfang angeben; Ameise läuft als Lösungshilfe den Rand ab und zählt | 2, 4 | alle |
| 3 | `situation` Fläche oder Umfang? | Zaun → Umfang, Teppich → Fläche (12 Situationen) | 2, 6 | alle |
| 4 | `rechteck` Rechtecke rechnen | Reihen · Spalten, nur erste Reihe und Spalte ausgelegt | 3 | alle |
| 5 | `gleich` Gleiche Fläche – anderer Umfang | zwei Figuren gleicher Fläche vergleichen | 6 | alle |
| 6 | `wasPassiert` Was passiert, wenn …? | Ecke wegnehmen (Umfang bleibt), Randmitte wegnehmen (+2), außen anlegen, Lücke füllen | 6 | S, Fuchs |
| 7 | `schaetzen` cm² und m² schätzen | Stützpunkte (Briefmarke … Fußballfeld) | 5 | alle |
| 7b | `einheit` Welche Einheit? | cm, cm², m, m² für Fläche oder Umfang eines Rechtecks | 5 | alle |
| – | `werkstatt` Figuren-Werkstatt | frei: Kästchen dazu/weg, Fläche und Umfang live | – | alle |
| 8 | `bauen` Bau-Wettstreit 👥 | beide bauen 12 Quadrate, Punkt für größten bzw. kleinsten Umfang | – | alle |
| 9 | `forscher` Umfang-Forscher 🦊 | größte Fläche bei Umfang 12–28 cm · Figur mit Loch · Umfang > Fläche? | 6 | Fuchs |

Stufen (`stufe=`): 1 Auslegen/Zählen · 2 Umfang zählen · 3 Rechteck rechnen · 4 zusammengesetzte Figuren · 5 cm²/m² · 6 Fläche vs. Umfang.

## Rechnen

Figuren sind Polyominos (Liste von Kästchen). Fläche = Anzahl; Umfang = Kästchenkanten zwischen Figur und Nicht-Figur, also auch am Rand von Löchern. Der Weg der Ameise (`boundaryLoops`) besteht aus geschlossenen Randwegen, deren Gesamtlänge der Umfang ist. Aufgabenfiguren sind zusammenhängend und ohne Loch (außer im Forscher-Modus) und so gewählt, dass die Diagnose eindeutig ist.

## Diagnose

`FLAECHE_UMFANG` (Verwechslung; auch „gleiche Fläche → gleicher Umfang“ und bei „Was passiert“), `ECKE_DOPPELT` (Umfang + Anzahl der Außenecken), `RAND_KAESTCHEN` (Anzahl der Randkästchen; im Forscher: nur äußerer Rand), `EINHEIT_QUADRAT` (cm statt cm²).

## Abnahme F8

- Fläche und Umfang beliebiger Polyominos (auch mit Löchern und nicht zusammenhängend) gegen eine unabhängige Formel geprüft (3000 Zufallsfiguren); die Ameise läuft genau den Umfang ab; Lochrand zählt zum Umfang (Forscher-Modus, Browsertest).

## Abweichungen und bekannte Grenzen

- Halbe Quadrate beim Auslegen sind nicht umgesetzt (nur ganze Kästchen).
- Die 1-m²-Vorstellung kommt ohne Fotos aus (Stützpunkte als Text, keine neuen Bilder Q3).
- Heftseiten sind Platzhalter (T16).
