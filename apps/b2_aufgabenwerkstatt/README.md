# B2 Aufgaben-Werkstatt

Datei: `dist/b2_aufgabenwerkstatt.html` · Klassen 1–2 · Komponenten: `plustable` (neu), `cover`

## Übungsformen

| Nr | Modus (`modus=`) | Art | Stufen | Profile |
|---|---|---|---|---|
| 1 | `doppel` Verdoppeln und Halbieren | Spiegelfeld (obere Reihe legen, untere spiegelt sich) und Teilungslinie; Ergebnis am Ziffernblock | 1–3 | alle |
| 2 | `helfer` Welche Aufgabe hilft? | Helferaufgabe aus drei Karten wählen, dann die Zielaufgabe rechnen | 1–2 | alle |
| 3 | `leiter` Kleine Aufgabe hilft | Analogie-Leiter: 3 + 4 = 7 → 13 + 4 → 30 + 40 (auch Minus) | 2–3 | alle |
| 4 | `tafel` 1+1-Tafel füllen | Aufgabenkarte an ihren Platz tippen; Stufe 1 nur Kernaufgaben, Stufe 2 die übrigen | 1–2 | alle |
| 5 | `muster` Tafel-Muster | alle Aufgaben mit einem Ergebnis, alle Verdopplungen oder alle Nachbaraufgaben färben | 1–2 | alle |
| 6 | `leuchtturm` Leuchtturm-Spiel | aus sechs Karten alle Aufgaben anleuchten, die zur 10 (20, 100) führen | 1–3 | alle |
| 7 | `memory` Nachbar-Memory 👥 | zwölf Karten, Paare aus Aufgabe und Nachbaraufgabe | – | alle |
| 8 | `netz` Ableitungsnetz 🦊 | Finde alle Ableitungen in einem Schritt · Zahl der Nachbaraufgaben · Begründe „1 größer“ · Aufgaben mit gleichem Ergebnis · kürzester Weg in Nachbar-Schritten | 2 | Fuchs |

Stufen (`stufe=`): 1 bis 10 · 2 bis 20 · 3 Zehnerzahlen bis 100.

## 1+1-Tafel (`LA.PlusTable`)

Zeilen und Spalten 0 bis 10 (in „Tafel-Muster“ Stufe 1: 0 bis 5), jedes Feld steht für „Zeile + Spalte“.
Kernaufgaben sind farbig: Verdopplungen gelb, Zehnerfreunde blau, Aufgaben mit 10 grün.
Die Felder zeigen das Ergebnis oder sind leer; die Tafel passt ihre Feldgröße dem Arbeitsbereich an (höchstens 48 px).

## Halbieren ungerader Zahlen (Abnahme)

Ungerade Zahlen kommen nur in Stufe 2 (Standard und Fuchs) vor und nur als Frage „Kannst du … gerecht halbieren?“
mit der Antwort „Nein, eins bleibt übrig“. Halbe Zahlen werden nie verlangt. Im F-Profil und in Stufe 1 und 3 gibt es nur gerade Zahlen.

## Diagnose

- `DOPPEL_FALSCH`: beim Verdoppeln nur 1 oder 2 dazu, die Zahl selbst, um 1 daneben; beim Halbieren das Doppelte oder die Zahl selbst.
- `HALB_UNGERADE`: eine ungerade Zahl als „gerecht halbierbar“ bezeichnet.
- `NACHBAR_RICHTUNG`: bei der Helferaufgabe in die falsche Richtung gerechnet (8 + 8 = 16 → 17 statt 15).
- `ANALOGIE_NICHT`: Das Ergebnis der großen Aufgabe passt nicht zur kleinen Aufgabe (andere Einerziffer, kein Zehnerbezug).
- `Z±1`, `Z±10`.

## Abnahme B2 (aus der App-Karte)

- 1+1-Tafel bis 10 + 10 vollständig und korrekt: Logiktest über alle 121 Felder.
- Halbieren ungerader Zahlen nur dort, wo es vorgesehen ist: Logiktest über alle Stufen und Profile.

## Abweichungen und bekannte Grenzen

- Die Tafel zeigt Ergebnisse statt Aufgabenkarten in den Feldern (Kopfzeile und Kopfspalte nennen die Summanden); Nachbarschaften werden farbig hervorgehoben, nicht durch Pfeile.
- Helferaufgabe: Die Karte muss gewählt sein, sonst gilt die Aufgabe als nicht fertig; Ablenker sind nie Nachbar- oder Tauschaufgaben.
- `ANALOGIE_NICHT` wird am falschen Ergebnis erkannt, nicht an Zeit und Hilfeabruf.
- Ableitungsnetz: Das Netz wird nicht gezeichnet; die Aufgaben fragen nach Nachbarn, Anzahl und Wegen in der Tafel.
- Spiegelfeld mit Knöpfen „Dazu/Weg“ und „Linie nach links/rechts“ statt Ziehen.
- Im Hochformat fehlt bei „1+1-Tafel füllen“ die zusätzliche Aufgabenkarte (die Aufgabe steht im Auftrag), damit die Felder 48 px groß bleiben.
- Heftseiten sind Platzhalter (T16).
