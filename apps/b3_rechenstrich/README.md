# B3 Rechenstrich (halbschriftliches Rechnen bis 100 und 1000)

Datei: `dist/b3_rechenstrich.html` · Klassen 2–3 · Komponenten: `openline`, `numberline`, `placevalue`, `cover`

## Übungsformen

| Nr | Modus (`modus=`) | Art | Stufen | Profile |
|---|---|---|---|---|
| 1 | `strahl` Vom Zahlenstrahl zum Rechenstrich | am Strahl 0–100 springen; der leere Rechenstrich darunter zeigt denselben Weg | 1–3 | alle |
| 2 | `schritt` Schrittweise | Bögen vorgegeben, Einer am Zehner geteilt (47 + 8 = 47 + 3 + 5); F: Sprünge beschriftet, Zielzahlen eintragen; S/Fuchs: Sprung und Zielzahl selbst eintragen, jeder richtige Weg über die Bögen zählt; Stufen 9–11 Stellenwert für Stellenwert | 1–5, 7, 9–11 | alle |
| 3 | `meinweg` Mein Weg | Sprünge selbst zeichnen und beschriften; jeder richtige Weg zählt | 3–5, 7, 9–11 | alle |
| 4 | `passt` Welcher Weg passt? | drei gezeichnete Wege, alle richtigen antippen | 3, 5 | alle |
| 5 | `geschickt` Geschickt rechnen | Aufgaben wie 47 + 29; Lob nennt die Zahl der Sprünge, lange Wege zählen mit Tipp | 8 | Standard, Fuchs |
| 6 | `ergaenzen` Ergänzen am Strich | `38 + _ = 75` und Minus als Ergänzen: Weg zeichnen, Sprungsumme eintragen | 6 | alle |
| 7 | `karten` Sprungkarten-Spiel 👥 | je vier Sprungkarten; wer genau auf der Zielzahl landet, gewinnt die Runde | 4 | alle |
| 8 | `forscher` Wege vergleichen 🦊 | Finde alle richtigen Wege · Begründe das Verändern · gegensinnig verändern · Hilfsaufgabe · kürzester richtiger Weg | 7 | Fuchs |

Stufen (`stufe=`): 1 ZE ± Z · 2 ZE ± E ohne Übergang · 3 ZE ± E mit Übergang · 4 ZE ± ZE ohne · 5 ZE ± ZE mit · 6 Ergänzen ·
7 bis 1000 · 8 geschickt rechnen · 9 bis 10 000 (über den Tausender, 3750 + 480) · 10 bis 100 000 · 11 bis 1 000 000 mit glatten Zahlen (340 000 + 70 000) (W-B3, Klasse 4).

## W-B3 große Zahlen

- Zahlen am Rechenstrich, Sprungbeschriftung, Begleitnotation und Lob nach Q1 (`LA.fmt`, 340 000). Die Beschriftungen bekommen mehr Abstand, wenn die Zahlen lang sind.
- Prüfung unverändert: Jeder mathematisch richtige Weg zählt (`judge`), auch bei großen Zahlen.

## Der Rechenstrich

- Bögen entstehen durch waagrechtes Ziehen mit dem Finger (nach rechts oder links) oder über die Knöpfe
  „Sprung nach rechts“ / „Sprung nach links“. „Zurück“ nimmt den letzten Bogen weg.
- Beschriftung und Zielzahlen kommen vom Ziffernblock; OK springt zur nächsten leeren Lücke.
- Bögen sind nur angedeutet proportional (größerer Sprung = breiterer Bogen). Ein Rücksprung landet zwischen den beiden
  letzten Punkten; Zahlen, die sich sonst überdecken würden, rücken eine Zeile tiefer bzw. höher.
- Begleitnotation neben dem Ziffernblock: jeder fertige Sprung als Gleichung (`47 + 30 = 77`).

## Prüfung der Wege

Ein Weg zählt, wenn er bei der ersten Zahl beginnt, jeder Sprung stimmt (vorher ± Sprung = Zielzahl) und das Ende das Ergebnis ist –
unabhängig von Reihenfolge und Anzahl der Sprünge. Abnahmetest: 30 vorgegebene richtige Wege werden anerkannt.

## Einstellungen

- Stellenwertmaterial neben dem Rechenstrich zeigen (Form „Schrittweise“): Das Material zeigt immer die zuletzt eingetragene Zahl.
- Rechenart (`rechenart`): `beides` (Voreinstellung), `plus` oder `minus`. Gilt für Strahl, Schrittweise, Mein Weg, Welcher Weg passt?, Geschickt rechnen und Ergänzen; nicht für „Wege vergleichen“ (nur Plus) und das Sprungkarten-Spiel.

## Diagnose

`SPRUNG_FALSCH`, `RICHTUNG`, `Z±10`, `ERG_ALS_ZIEL`, `HILFSAUFG_KORREKTUR` (+30, dann +1 statt −1).

## Abnahme B3 (aus der App-Karte)

- Jeder mathematisch korrekte Weg wird anerkannt: Logiktest mit 30 Wegen, dazu 10 falsche Wege mit Fehlertyp.
- Bögen per Finger zeichenbar, Beschriftung per Ziffernblock, Rückgängig-Knopf: im Browsertest geprüft (Ziehen mit der Maus).

## Abweichungen und bekannte Grenzen

- Die Startzahl ist immer vorgegeben; das Kind trägt sie nicht selbst ein.
- Material-Brücke nur mit Stellenwertmaterial (nicht mit dem Hunderter-Rechenrahmen) und nur in „Schrittweise“.
- „Mein Weg“ prüft nur Wege, die bei der ersten Zahl beginnen; Minus als Ergänzen übt die eigene Form 6.
- Höchstens fünf Sprünge je Weg. Die Forscher-Begründung ist eine Auswahl, kein freier Text.
- Sprungkarten-Spiel wird nicht protokolliert; die Karten werden zufällig nachgezogen.
