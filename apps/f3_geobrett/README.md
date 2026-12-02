# F3 Geobrett

Datei: `dist/f3_geobrett.html` · Klassen 1–3 · Komponenten: `geoboard` (neu), `cover`

## Übungsformen

| Nr | Modus (`modus=`) | Art | Stufen | Profile |
|---|---|---|---|---|
| 1 | `frei` Frei spannen | Brett 3 × 3 bis 7 × 7, vier Gummifarben; zu jeder Figur Form, Eckenzahl und Fläche in Kästchen | – | alle |
| 2 | `nachspannen` Nachspannen | Vorlage nachspannen: Stufe 1 gerade Seiten, 2 schräge Seiten, 3 um eine Vierteldrehung nach rechts gedreht | 1–3 | alle |
| 3 | `formen` Formen spannen | „Spanne ein Dreieck / Quadrat / Rechteck aus 6 Kästchen / Viereck, das kein Rechteck ist / Fünfeck …“ – jede passende Figur zählt | 1–2 | alle |
| 4 | `spiegeln` Spiegeln an einer Achse | Spiegelbild zur blauen Figur spannen (Fuchs: auch waagerechte Achse und Brett 7 × 7) | 3 | alle |
| 5 | `flaechen` Flächen vergleichen | zwei Figuren: Welche ist größer, oder sind beide gleich groß? | 3 | alle |
| 6 | `diktat` Geobrett-Diktat 👥 | Kind 1 merkt sich die Figur und beschreibt, Kind 2 spannt; Vergleichen deckt auf | – | alle |
| 7 | `forscher` Geobrett-Fuchs 🦊 | verschieden große Quadrate auf dem Brett (auch schräge) · verschiedene Dreiecke auf dem 3 × 3-Brett · Fläche einer schrägen Figur · Finde alle Quadrate · Begründe: Quadrat oder nicht · Finde alle gleich großen Figuren | 3 | Fuchs |

| 8 | `gleichflaeche` Gleiche Fläche – anderer Umfang | Vorlage mit geraden Seiten; eine Figur gleicher Fläche, aber anderen Umfangs spannen; Fläche und Umfang live (Erweiterung 1.1, W-F3) | 4 | alle |

Stufen (`stufe=`): 1 Figuren mit geraden Seiten · 2 Figuren mit schrägen Seiten · 3 Drehen, Spiegeln, Flächen · 4 Fläche und Umfang (neu, Kl. 4).

Anzeige (W-F3): Zu jeder geschlossenen Figur nennt die App Form, Ecken, Fläche in Kästchen (mit halben Kästchen) und den Umfang in Kästchenlängen – bei schrägen Seiten „nicht in ganzen Kästchen messbar“.
Profil F: Brett 4 × 4 in Stufe 1, Dreiecke in Stufe 2, beim Spiegeln und Vergleichen nur gerade Seiten.

## Geobrett (`LA.Geoboard`)

- Ein Gummi ist eine Folge von Nägeln `[x, y]`; ein geschlossener Gummi ist eine Figur.
- Spannen: Nägel nacheinander antippen, der erste Nagel (weiß) schließt die Figur. Ziehen von Nagel zu Nagel spannt
  ebenfalls eine Linie. „Zurück“ nimmt den letzten Nagel weg, „Alles weg“ leert das Brett.
  Tastatur: Nägel mit Tab ansteuern, Eingabe- oder Leertaste tippt an.
- Beim freien Spannen: Gummi antippen wählt ihn aus (gestrichelt); dann Farbe ändern oder „Gummi weg“.
- Rechnen ohne Bildschirm: `area2` (doppelte Fläche, immer ganzzahlig), `corners` (Nägel auf gerader Strecke zählen nicht),
  `simple` (keine Überkreuzung, kein Zurücklaufen), `classify` (Form, rechte Winkel, gleich lange Seiten, schräg),
  `same` (gleich bis auf Verschieben / Drehen / Spiegeln), `rotate`, `mirror`.

## Abnahme F3 (aus der App-Karte)

- Formenerkennung (Dreieck, Quadrat, Rechteck, Viereck, Fünfeck) korrekt auch für gedrehte Figuren: Der Logiktest prüft
  Beispielfiguren in allen acht Lagen, mit anderem Startnagel und beiden Umlaufrichtungen sowie alle Figuren aus vier Nägeln
  des 4 × 4-Bretts gegen eine unabhängige Bestimmung (Seitenlängen und Diagonalen). Rechte Winkel werden über das
  Skalarprodukt bestimmt, nicht über die Lage zum Brettrand. Flächen werden mit dem Satz von Pick nachgezählt.
- Im Browsertest wird ein schräg stehendes Quadrat als Quadrat anerkannt.

## Diagnose

- Neu (W-F3): `FLAECHE_UNGLEICH` (andere Fläche gespannt), `UMFANG_GLEICH` (gleicher Umfang wie die Vorlage), `UMFANG_SCHRAEG` (schräge Seiten, Umfang nicht in Kästchenlängen).

- `FIGUR_OFFEN`: Gummi nicht geschlossen.
- `FIGUR_GEDREHT` / `FIGUR_GESPIEGELT`: beim Nachspannen richtige Form, aber gedreht oder spiegelverkehrt.
- `FORM_ECKEN`: falsche Eckenzahl · `FORM_EIGENSCHAFT`: Eckenzahl stimmt, Eigenschaft nicht (rechte Winkel, Seiten, Fläche).
- `SPIEGEL_VERSCHOBEN`: Figur verschoben statt gespiegelt · `SPIEGEL_ABSTAND`: Spiegelbild im falschen Abstand zur Achse.
- `FLAECHE_AUSDEHNUNG`: hält die Figur mit der größeren Ausdehnung (umgebendes Rechteck) für die größere.

Die App-Karte nennt für F3 keine Fehlercodes; diese sind aus den Übungsformen abgeleitet.

## Abweichungen und bekannte Grenzen

- Die Brettgröße ist beim freien Spannen einstellbar; die Übungen legen sie je Stufe und Profil fest (4 × 4, 5 × 5, 7 × 7).
- Nachspannen verlangt dieselbe Lage (verschoben zählt); gedreht wird erst in Stufe 3 gefragt.
- Spiegelachsen liegen auf einer Nagelreihe; eine diagonale Achse gibt es hier nicht (siehe F4).
- Die Anzeige von Eckenzahl und Fläche gibt es nur beim freien Spannen und im Lob nach „Formen spannen“.
- Das Geobrett-Diktat prüft nur das Ergebnis (dieselben Nägel); die Beschreibung geschieht mündlich.
- Heftseiten sind Platzhalter (T16).
