# E7 Messbecher (Hohlmaße)

Datei: `dist/e7_messbecher.html` · Klasse 3–4 · Komponenten: `cover`, `vessel` (neu) · Spezifikation: LERNAPPS_ERWEITERUNG.md, X4 E7

## Übungsformen

| Nr | Modus (`modus=`) | Art | Stufen | Profile |
|---|---|---|---|---|
| 1 | `vergleich` Mehr oder weniger? | zwei verschiedene Gefäße, Umschütten in gleiche Gläser; Falle hoher Wasserstand | 1 | alle |
| 2 | `ablesen` Messbecher ablesen | Skala in l, 100 ml, 50 ml, 10 ml | 2, 3, 4 | alle |
| 3 | `abfuellen` Genau abfüllen | Wasserhahn halten = fließen (160 ml/s), loslassen = stopp, ausgießen; Toleranz ± halber Skalenschritt | 3, 4 | alle |
| 4 | `umwandeln` Liter und Milliliter | l ↔ ml, ½ l, ¼ l, mit Komma (Auswahl, da der Ziffernblock kein Komma hat) | 2, 3, 5 | alle |
| 5 | `stuetz` Wie viel passt hinein? | Stützpunkte Teelöffel bis Badewanne | 3 | alle |
| 8 | `sach` Sachaufgaben | Gläser füllen, Tassen, Rest, Flaschen, tropfender Hahn | 4, 5 | S, Fuchs |
| 7 | `duell` Schätz-Duell 👥 | beide schätzen (± 50 ml), näher dran gewinnt | – | alle |
| 6 | `umfuell` Umfüll-Rätsel 🦊 | zwei Krüge (3/5 → 4 l u. a.), kürzester Weg per Breitensuche | 4 | Fuchs |

Stufen (`stufe=`): 1 Vergleichen ohne Einheit · 2 ganze Liter · 3 ml in 100er-Schritten · 4 50er-/10er-Schritte · 5 Umwandeln mit Komma.

## Gefäße (`LA.Vessel`)

Profil (halbe Breite über der Höhe) je Gefäßform; Querschnitt ∝ Breite², daraus eine Volumen-Höhe-Tabelle (240 Scheiben). `heightFor(v, ml)` und `volumeAt(v, y)` sind zueinander umkehrbar; Skalenstriche werden über die Tabelle gesetzt (bei nicht-zylindrischen Gefäßen ungleichmäßig, wie in Wirklichkeit).

## Diagnose

`SKALA_HM` (kleiner Strich als 50 statt 100 gelesen bzw. umgekehrt), `EINHEIT` (l und ml verwechselt), `UMWANDLUNG_NULLEN` (eine Null zu viel oder zu wenig), `FORM_STATT_INHALT` (höherer Wasserstand = mehr).

## Abnahme E7

- Füllstände physikalisch plausibel: Für jedes Gefäß ist die Tabelle streng steigend, voll = Fassungsvermögen, Höhe ↔ Volumen umkehrbar; Volumen bei halber Höhe gegen eine unabhängige numerische Integration geprüft; Zylinder linear, Flasche im Hals schneller, Trichterglas halb voll oberhalb der halben Höhe.

## Abweichungen und bekannte Grenzen

- Umschütten per Ziehen ist als Knopf „In gleiche Gläser umschütten“ umgesetzt (animiert).
- Keine Fotos (Q3); Gefäße sind gezeichnet.
- Heftseiten sind Platzhalter (T16).
