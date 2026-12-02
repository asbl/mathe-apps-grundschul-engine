# F7 Geodreieck-Werkstatt

Datei: `dist/f7_geodreieck.html` · Klasse 3–4 · Komponenten: `cover`, `measure` (Q6), `geodreieck` · Spezifikation: LERNAPPS_ERWEITERUNG.md, X4 F7

## Übungsformen

| Nr | Modus (`modus=`) | Art | Stufen | Profile |
|---|---|---|---|---|
| 1 | `tour` Geodreieck kennenlernen | geführte Tour: Nullpunkt, Skala, Mittellinie, Parallelen-Linien, Drehen, Bleistift | 1 | alle |
| 2 | `strecke` Strecke zeichnen | Länge in cm/mm, Prüfung ± 1 mm | 1 | alle |
| 3 | `begriff` Strecke, Gerade, Halbgerade? | erkennen und benennen | 1 | alle |
| 4 | `senkrecht` Senkrecht zeichnen | Senkrechte zu g durch P (auf oder neben g) | 2 | alle |
| 5 | `parallel` Parallel zeichnen | Parallele zu g durch P bzw. im Abstand 1–3 cm | 3 | alle |
| 6 | `erkennen` Senkrecht oder parallel? | zwei Strecken: senkrecht, parallel, weder noch | 2, 3 | alle |
| 7 | `viereck` Rechteck und Quadrat | nach Maßangaben; Prüfung von Ecken, Winkeln, Längen | 4 | alle |
| 8 | `muster` Muster fortsetzen | Bandmuster aus Parallelen und Senkrechten auf Karo | 5 | alle |
| 9 | `diktat` Zeichen-Diktat 👥 | Kind A diktiert, Kind B zeichnet; Vergleich mit verdeckter Vorlage | – | alle |
| 10 | `forscher` Geraden-Forscher 🦊 | Schnittpunkte von n Geraden (n(n−1)/2); zwei Senkrechte zu einer Geraden sind parallel | 3 | Fuchs |

Stufen (`stufe=`): 1 Strecken · 2 senkrecht · 3 parallel · 4 Vierecke · 5 Muster.

## Bedienung

- Geodreieck: ein Finger verschiebt, zwei Finger drehen und verschieben (relativ zum Beginn der Geste, daher ohne Sprung), Drehgriff für Maus, Knopf „Drehen 45°“. Beim Loslassen rastet es an Linien ein (Kante, Mittellinie, Parallelen-Linie im Abstand von 5-mm-Schritten; Einstellung „einrasten“).
- Bleistift: Ziehen auf dem gelben Streifen an der langen Kante zeichnet eine gerade Strecke entlang der Kante. Im Muster-Modus zeichnet man frei auf dem Karo (Endpunkte rasten ein).
- Mess-Modul Q6: alle Maße in mm; ohne Kalibrierung „Bildschirm-cm“.

## Einstellungen (Lehrkraft)

`toleranzMm` (1/2/3), `toleranzGrad` (2/3/5), `einrasten`, `laengen` (Längen der Strecken anzeigen).

## Diagnose

`NULLPUNKT_GEO` (Länge = Sollwert + 7 cm bzw. 7 cm − Sollwert: vom Rand gemessen), `NICHT_SENKRECHT` (Abweichung > Toleranz), `NICHT_PARALLEL`, `LAENGE`, `BEGRIFF`.

## Abnahme F7

- Mit einem Finger verschiebbar, mit zwei Fingern drehbar ohne Sprung: Browsertest mit Zeigerereignissen (zweiter Finger dazu, Drehung um 30°, ein Finger weg – jeweils ohne Sprung).
- Toleranzen einstellbar: Logiktest (± 1 mm/± 2° und erweitert), Lehrkraftbereich.
- Ohne Kalibrierung Hinweis „Bildschirm-cm“: Browsertest.

## Abweichungen und bekannte Grenzen

- Freihand-Stift gibt es nur im Muster-Modus (Linien auf dem Karo); in den Zeichenaufgaben wird ausschließlich an der Kante gezeichnet.
- „Stadtpläne“ bei Übung 6 sind durch einfache Strecken-Paare ersetzt.
- Heftseiten sind Platzhalter (T16).
