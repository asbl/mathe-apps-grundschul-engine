# C8 Punktefeld: Zerlegen und Ergänzen

Datei: `dist/c8_punktefeld.html` · Klasse 4–5 · Komponenten: keine (das Punktefeld ist Teil der App)

## Übungsformen

| Nr | Modus (`modus=`) | Art | Stufen | Profile |
|---|---|---|---|---|
| 1 | `zerlegen` Zerlegen | Linie im Punktefeld ziehen (oder ± 1/± 10), beide Teilprodukte und die Summe eintragen | 1–3 | alle |
| 2 | `ergaenzen` Ergänzen | rechten Rand bis zur Zehnerzahl ziehen, Nachbaraufgabe und Überschuss eintragen, abziehen | 1–3 | alle |
| 3 | `waehlen` Zerlegen oder ergänzen? | beide Griffe, nur das Ergebnis; der gewählte Weg wird als Beobachtung protokolliert | 2–3 | alle |

Stufen (`stufe=`): 1 Einer · Zahl bis 20 · 2 bis 50 · 3 bis 100 (Faktor 3–9, im Profil F 3–6).

Passt zu Nr. 2 des Selbstdiagnosebogens „Das kann ich vor Klassenarbeit 2“ (Klasse 5): a) zerlegen nach 10 Spalten,
b) 9 · 18 zu 9 · 20 ergänzen, c) Nachbaraufgabe, d) warum nicht nur 2 abziehen (Fehler `NUR_SPALTEN_ABGEZOGEN`),
e) Zerlegen oder ergänzen.

## Diagnose

- `TEILPRODUKT_FEHLT`: ein Teil nicht multipliziert (9 · 18 = 9 · 10 + 8).
- `TEILPRODUKT_FALSCH`: Teilprodukt passt nicht zur Linie bzw. zum ergänzten Feld.
- `NUR_SPALTEN_ABGEZOGEN`: beim Ergänzen nur die Spaltenzahl abgezogen (180 − 2 statt 180 − 18).
- `PLUS_STATT_MINUS`: Überschuss addiert statt abgezogen.
- Beobachtungen (nur `waehlen`): `WEG_ZERLEGT`, `WEG_ERGAENZT`, `WEG_OHNE_FELD`.

## Bedienung und Grenzen

- Ziehen mit Maus oder Finger rastet auf Spaltengrenzen ein; Pfeiltasten (± 1) und Bild-Tasten (± 10) bei Fokus auf dem Feld.
- Ohne Linie bzw. ohne ergänztes Feld erscheint beim OK ein Hinweis; der Versuch zählt nicht.
- Ergänzt wird höchstens bis zur nächsten Zehnerzahl. In `waehlen` schließen sich Linie und Ergänzen gegenseitig aus.
