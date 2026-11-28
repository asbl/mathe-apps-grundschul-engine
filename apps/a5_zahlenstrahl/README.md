# A5 Zahlenstrahl (Zahlenreihe bis 20, Strahl bis 100 und 1000)

Datei: `dist/a5_zahlenstrahl.html` · Klassen 1–3 · Komponenten: `numberline`, `cover`

## Übungsformen

| Nr | Modus (`modus=`) | Art | Stufen | Profile |
|---|---|---|---|---|
| – | `frei` Zahlenstrahl erkunden | Werkzeug: Reihe bis 20, Strahl bis 100/1000, Sprünge zeichnen und löschen, Zoom und Verschieben (zusätzlich zur App-Karte) | – | alle |
| 1 | `ablesen` Zahl ablesen | Pfeil am Strahl → Zahl eintippen | 1–6 | alle |
| 2 | `setzen` Zahl setzen | Kärtchen antippen oder ziehen, es rastet auf den Strich ein | 1–6 | alle |
| 3 | `nachbarn` Nachbarn | Vorgänger/Nachfolger, Nachbarzehner, Nachbarhunderter (`_ < n < _`) | 2, 3, 5 | alle |
| 4 | `ordnen` Ordnen | 5 Zahlkärtchen auf den Strahl | 2, 3, 5 | alle |
| 5 | `schritte` Schritte zählen | 2er-, 5er-, 10er-, 50er-, 100er-Schritte vorwärts und rückwärts | 1, 2, 3, 5 | alle |
| 6 | `springen` Springen = Rechnen | F/Standard zeichnen Sprünge (jeder richtige Weg zählt); Fuchs: Strahl ohne Zahlen, nur Bögen | 2, 3, 5 | alle |
| 7 | `schaetzen` Schätzstrahl | Strahl nur mit 0 und 100 bzw. 1000; die Abweichung wird genannt, keine Richtig/Falsch-Wertung | 7 | alle |
| 8 | `versteck` Zahlen-Versteck 👥 | A wählt verdeckt (oder die App), B tippt Positionen, Antwort größer/kleiner | 3, 5 | alle |
| 9 | `raetsel` Welche Zahl ist gemeint? | Rätsel mit genau einer Lösung (zwischen, gerade/ungerade, größer/kleiner, Einerziffer) | 3, 5, 6 | alle |
| 10 | `forscher` Strahl-Detektiv 🦊 | Ausschnitt mit zwei bekannten Zahlen: Zahl am Pfeil · Schrittgröße · Begründe · Finde alle · Mitte | 6 | Fuchs |

Stufen (`stufe=`): 1 Zahlenreihe bis 10 · 2 Zahlenreihe bis 20 · 3 Strahl bis 100 (Zehner beschriftet) · 4 bis 100 (nur 0, 50, 100) ·
5 bis 1000 (Striche im Zehnerabstand) · 6 Ausschnitte (z. B. 340–360) · 7 leerer Strahl (Schätzen).

## Der Strahl

- Zahlenreihe: Kästchen, Fünfer und Zehner farbig und mit dickerem Rand. Strahl: lange Striche an Zehnern bzw. Hundertern, mittellange an
  Fünfern bzw. Fünfzigern.
- Alle Aufgaben nutzen das breite Layout: Der Strahl geht über die ganze Breite, die Eingabe steht darunter.
- Sprungbögen: von Punkt zu Punkt ziehen; die Beschriftung (`+30`, `−4`) entsteht aus Start und Ziel. Antippen löscht einen Bogen.
- Zoom und Verschieben (nur beim Erkunden): Knöpfe, Mausrad, zwei Finger. Beim Zoomen erscheinen feinere Striche (100er → 10er → 1er).
- Hilfe 1 beschriftet die Zwischenstriche, bei Hilfe 2 springt die Figur (Eule, im Fuchs-Profil Fuchs) den Weg.

## Einstellung

Figur an/aus.

## Diagnose

`NACHBAR_RICHTUNG`, `SKALA` (z. B. jeder Strich = 1 statt 10: 340 als 304 gelesen), `Z±1` (einen Strich daneben), `GROESSER_KLEINER`.

## Abnahme A5 (aus der App-Karte)

- Strahl bis 1000 lesbar: geprüft bei 1024×768 (Zahlen überlappen nicht, Schrift am Strahl ≥ 20 px). Auf einem echten 10″-Tablet nicht geprüft.
- Zoom ohne Ruckeln: im Testbrowser gemessen (Bildrate beim Zoomen).
- Sprungbögen beschriftbar und löschbar: Die Beschriftung entsteht automatisch; ein Bogen wird durch Antippen oder „Zurück“ gelöscht.

## Bekannte Grenzen

- „Toleranz je nach Skala“: Kärtchen rasten immer auf den nächsten Strich ein und müssen genau stehen (bis 1000: Zehnerzahlen).
  Eine halbe Skalenstufe Toleranz gibt es nur sinngemäß beim Schätzstrahl.
- Bögen werden vom Kind nicht selbst beschriftet (das kommt mit dem Rechenstrich B3).
- Beim Schätzstrahl gibt es immer drei Sterne, weil nichts als falsch zählt.
- Zahlen-Versteck und Erkunden werden nicht protokolliert.
