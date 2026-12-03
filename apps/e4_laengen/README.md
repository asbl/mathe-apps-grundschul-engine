# E4 Lineal und Längen

Datei: `dist/e4_laengen.html` · Klassen 2–3 · Komponenten: `ruler` (neu), `cover`

## Übungsformen

| Nr | Modus (`modus=`) | Art | Stufen | Profile |
|---|---|---|---|---|
| 1 | `messen` Messen | Lineal liegt falsch (z. B. mit der 1 am Anfang); verschieben, bei 0 anlegen, Länge eintragen | 1–2 | alle |
| 2 | `zeichnen` Strecke zeichnen | Strecke am Lineal bis zur genannten Länge ziehen | 1–2 | alle |
| 3 | `ordnen` Ordnen nach Länge | Karten von kurz nach lang antippen; ab Stufe 2 mit gemischten Einheiten | 1–3 | alle |
| 4 | `umwandeln` Umwandeln | mm ↔ cm ↔ m ↔ km mit Umwandlungs-Treppe, auch „3 m 5 cm = ? cm“ | 2–3 | alle |
| 5 | `schaetzen` Schätzen mit Stützpunkten | passende Einheit wählen · Gegenstand zu einer Länge finden | 2–3 | alle |
| 6 | `raetsel` Längen-Rätsel | kurze Sachaufgaben mit Längen (Rest, Reihe, Größe, Unterschied, Rundweg, Runden) | 2–3 | alle |
| 7 | `duell` Schätz-Duell 👥 | beide schätzen einen Strich, dann erscheint das Lineal | – | alle |
| – | `einstellen` Lineal einstellen | Kalibrierung: Strich mit echtem Lineal auf 10 cm einstellen und speichern | – | alle |
| 8 | `forscher` Längen-Fuchs 🦊 | Schulweg in einer Woche (Fermi) · Begründe „Kann das stimmen?“ · Finde alle gleich langen Angaben · Heftstapel · Stäbchen für 1 m | 3 | Fuchs |

| 10 | `vergleich` Was ist länger? | Stufe 0 (Kl. 1, liest vor): zwei Schnüre direkt (verschoben – an einem Ende anlegen) oder indirekt mit Büroklammern vergleichen (Erweiterung 1.1, W-E4) | 4 | alle |
| 11 | `komma` Längen mit Komma | 1,25 m = 125 cm, 3,5 cm = 35 mm, 2,5 km = 2500 m; Kommazahl als Antwort wird ausgewählt | 5 | alle |
| 12 | `zweischritt` In zwei Schritten umwandeln | 3 km = ? m = ? cm · 2 m = ? cm = ? mm | 5 | alle |

Stufen (`stufe=`): 1 Zentimeter · 2 Zentimeter und Millimeter, Meter · 3 Meter und Kilometer. · 4 Längen vergleichen ohne Maßeinheit (W-E4 Stufe 0, Kl. 1, steht vorne, liest vor) · 5 mit Komma, zwei Schritte (neu, Kl. 4).

Kalibrierung (W-E4): „Lineal einstellen“ speichert für das ganze Gerät; dieselbe Einstellung nutzen das Mess-Modul Q6 und damit F7–F9 (und umgekehrt).

## Lineal (`LA.Ruler`)

- Alle Längen sind ganze Millimeter. Das Lineal lässt sich mit dem Finger ziehen und mit Knöpfen um 1 cm oder 1 mm schieben.
- Maßstab je Gerät: `LA.Ruler.scale` liefert Bildschirmpunkte je Zentimeter. Ohne Kalibrierung gilt ein üblicher Wert (38).
- Passt das echte Lineal nicht in den Arbeitsbereich (schmaler Bildschirm), wird es verkleinert; dann erscheint der Hinweis wieder.

## Abnahme E4 (aus der App-Karte)

- **Kalibrierung speichert pro Gerät:** „Lineal einstellen“ speichert den Maßstab im lokalen Speicher der App auf diesem Gerät,
  unabhängig vom Lernprofil. Der Browsertest stellt ein, lädt neu und misst die Breite von 1 cm auf dem Lineal nach.
- **Hinweis „Am Bildschirm sind die Zentimeter nicht echt.“:** steht unter jedem Lineal, solange nicht kalibriert ist.

## Diagnose

- Neu (W-E4): `ENDE_STATT_LAENGE` (nach dem Ende statt nach der Länge verglichen), `KOMMA_FALSCH` (1,5 m = 15 cm oder 105 cm).

- `NULLPUNKT`: am Lineal abgelesen, ohne es bei 0 anzulegen (auch: ab der 1 gemessen; Strecke 1 cm zu kurz oder zu lang).
- `EINHEIT`: nur die Zahlen verglichen, cm und mm vertauscht, Zahl nicht umgewandelt, falsche Einheit geschätzt.
- `UMWANDLUNG_NULLEN`: Ergebnis um den Faktor 10, 100 oder 1000 daneben oder Zahlen aneinandergehängt (3 m 5 cm = 35 cm).

## Abweichungen und bekannte Grenzen

- Das Lineal lässt sich verschieben, aber nicht drehen (die App-Karte nennt „verschieb- und drehbar“). Alle Strecken liegen waagerecht.
- Kein Maßband für Meter; Meter und Kilometer kommen über Stützpunkte, Umwandeln und Rätsel vor.
- In Stufe 1 (Zahleneingabe) erkennt die App `NULLPUNKT` an der Startlage des Lineals und am Fehler „1 cm zu viel“,
  nicht an der Lage im Moment der Eingabe.
- Die Fermi-Aufgabe gibt die Länge des Schulwegs vor; die eigene Schätzung des Kindes wird nicht ausgewertet.
- Kalibrierung gilt je Gerät und Browser; wird der Browserspeicher gelöscht, ist neu einzustellen.
- Heftseiten sind Platzhalter (T16).
