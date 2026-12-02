# E1 Rechengeld

Datei: `dist/e1_rechengeld.html` · Klassen 1–3 · Komponenten: `money` (neu), `cover`

## Übungsformen

| Nr | Modus (`modus=`) | Art | Stufen | Profile |
|---|---|---|---|---|
| 1 | `wieviel` Wie viel Geld? | Geld liegt auf der Theke → Betrag (Stufe 3: Euro und Cent getrennt) | 7, 8, 1–3 | alle |
| 2 | `lege` Lege den Betrag | aus der Geldbörse legen; mit den wenigsten Stücken gibt es einen Stern | 7, 8, 1–3 | alle |
| 3 | `tauschen` Tauschen | denselben Betrag mit anderen Stücken legen (Knopf „Tauschen“) oder bündeln (weniger Stücke) | 1–3 | alle |
| 4 | `reicht` Reicht das Geld? | Geldbörse und Einkaufszettel vergleichen (knappe Fälle) | 1–3, 5 | alle |
| 5 | `einkaufen` Einkaufen | Preise zusammenrechnen und passend bezahlen (Stufen 7, 8: Waren mit Bildern) | 7, 8, 1–3, 5 | alle |
| 6 | `rueckgeld` Rückgeld | Rückgeld hinlegen; Tabelle „hat – kauft für – zurück“; Hilfe 2 ergänzt vom Preis aus | 1–3, 5 | alle |
| 7 | `komma` Komma-Werkstatt | 3,05 € ↔ 305 ct ↔ 3 € 5 ct; Falle 3,5 € = 3,50 € | 4 | alle |
| 8 | `kaufladen` Kaufladen 👥 | ein Kind ist Kunde, eines an der Kasse; die App prüft Bezahlen und Rückgeld, dann Rollentausch | – | alle |
| 9 | `schaetzen` Preise schätzen | drei Größenordnungen zur Wahl (Stützpunktwissen) | 3 | alle |
| 11 | `muenze` Euro oder Cent? | eine große Münze: Euro oder Cent? (1 € und 10 ct sind beide goldfarben – auf die Schrift achten) | 7, 8 | alle |
| 10 | `forscher` Geld-Forscher 🦊 | Anzahl der Möglichkeiten · Finde alle Karten mit dem Betrag · wenigste Stücke · Begründe: sicher alle finden · Finde alle Möglichkeiten (legen und merken) | 2 | Fuchs |

Stufen (`stufe=`): 7 Euro bis 10 € mit Bildern · 8 Cent bis 10 ct mit Bildern (W-E1 Stufe 0, Kl. 1; `order` vorne, `vorlesen`) · 1 Euro bis 20 · 2 Cent bis 100 · 3 Euro und Cent bis 100 € · 4 Kommaschreibweise · 5 Rechnen mit Kommazahlen.

## W-E1 Stufe 0 (Klasse 1)

- Stufe 7: Münzen 1 €, 2 € und Scheine 5 €, 10 €; Beträge 2 bis 10 €. Stufe 8: 1, 2, 5, 10 ct; Beträge 2 bis 10 ct. Antwort als Zahl (Ziffernblock).
- Einkaufen mit Bildern (Ball, Buch, Auto, Pinsel, Eimer, Muffin, Apfel, Schultüte; Q3): eine Ware (2 bis 10) oder zwei (je 1 bis 5).
- Aufgaben, Hilfen und Lob werden vorgelesen; „€“ und „ct“ werden dabei als „Euro“ und „Cent“ gesprochen.
- Geldwerte bleiben ganze Cent (Abnahme).

## Geld (`LA.Money`)

- Münzen 1 ct bis 2 € und Scheine 5 € bis 100 €, schematisch: Wert als Zahl, Kupfer-, Gold- und Silber-Gold-Ton für Münzen,
  Scheine in den Grundfarben (grau, rot, blau, orange, grün). Keine Motive echter Banknoten.
- Antippen in der Geldbörse legt ein Stück auf die Theke, Antippen auf der Theke nimmt es zurück.
- „Tauschen“: ein Stück wird zu kleineren (2 € → 1 € + 1 €, 50 ct → 20 + 20 + 10); der Betrag bleibt gleich.
- Geldbörse je Stufe: Stufe 1 nur Euro bis 20 €, Stufe 2 nur Cent-Münzen, ab Stufe 3 alles bis 50 € (F-Profil ohne 1, 2 und 5 ct).

## Abnahme E1 (aus der App-Karte)

- Rechnungen intern in Cent (Ganzzahlen), nie Gleitkomma: Alle Beträge sind ganze Cent; der Logiktest prüft das für alle
  erzeugten Aufgaben und dass im Code weder `parseFloat` noch `toFixed` vorkommt. Auch die Komma-Werkstatt arbeitet nur mit
  ganzen Zahlen (Cent, oder Euro und Cent getrennt), nicht mit eingetippten Kommazahlen.
- Darstellung „3,05 €“ mit zwei Nachkommastellen: `LA.Money.fmt`, im Logiktest für alle Beträge bis 120 € geprüft und in
  allen Texten der Aufgaben kontrolliert. Einzige gewollte Ausnahme ist die Falle „3,5 €“ in der Komma-Werkstatt.

## Diagnose

- `MUENZE_ANZAHL`: Zahl der Stücke statt des Betrags genannt oder gelegt.
- `EURO_CENT`: Euro und Cent vertauscht oder vermischt.
- `KOMMA_NULL`: 3,05 € als 350 ct gelesen, 3,5 € = 3,05 € gewählt.
- `RUECKGELD_SUMME`: das gegebene Geld oder Preis plus Geld als Rückgeld gelegt.

## Abweichungen und bekannte Grenzen

- Antippen statt Ziehen; Bündeln geschieht durch Wegnehmen und Neulegen, nicht per Knopf.
- In Stufe 1 und 2 hat ein Einkauf zwei Waren, damit die Summe im Zahlenraum bleibt.
- Stufe 5 (Rechnen mit Kommazahlen) nutzt die Beträge der Stufe 3 in Kommaschreibweise; schriftliches Rechnen mit Komma steht in B5.
- Preise schätzen: zwölf feste Waren mit ungefähren Preisen; bitte bei Bedarf an aktuelle Preise anpassen (`GOODS` in `app.js`).
- Kaufladen: Preise sind glatte 10-Cent-Beträge bis 19 €.
- Heftseiten sind Platzhalter (T16).
