# F1 Würfelbauwerke, Baupläne, Ansichten

Datei: `dist/f1_wuerfelbauwerke.html` · Klassen 1–3 · Komponenten: `cubes` (neu), `cover`

## Übungsformen

| Nr | Modus (`modus=`) | Art | Stufen | Profile |
|---|---|---|---|---|
| 1 | `frei` Frei bauen | Bauen auf 4 × 4 Feldern; Bauplan und Ansichten von vorn und von rechts laufen mit; Drehen, Röntgenblick | – | alle |
| 2 | `nachbauen` Nachbauen | Vorlage im Schrägbild nachbauen | 1–3 | alle |
| 3 | `wieviele` Wie viele Würfel? | Würfel zählen, in Stufe 5 immer mit verdeckten Würfeln; Röntgenblick als Hilfe 2 und nach der Lösung | 1, 2, 5 | alle |
| 4 | `planschreiben` Bauplan schreiben | Höhenzahlen in das Raster tippen | 3 | alle |
| 5 | `nachplan` Nach Bauplan bauen | Gebäude zum Bauplan bauen | 3 | alle |
| 6 | `welcherplan` Welcher Bauplan passt? | drei Baupläne: richtig · gespiegelt · ein Turm anders; Stufe 5 mit gedrehten Plänen | 3, 5 | alle |
| 7 | `ansichten` Ansichten | zur Seite das richtige von drei Schattenbildern wählen; Stufe 5 auch von hinten und von links | 4, 5 | alle |
| 8 | `mitn` Mit n Würfeln | mit genau n Würfeln ein Gebäude zu einer Vorderansicht bauen (viele Lösungen) | 4 | alle |
| 9 | `diktat` Bau-Diktat 👥 | Kind 1 merkt sich das Gebäude und beschreibt, Kind 2 baut; Vergleichen deckt auf | – | alle |
| 11 | `koerper` Körper erkennen | Kugel, Würfel, Quader: Körper antippen · Alltagsgegenstand (Bild) dem Körper zuordnen · „Was rollt?“ | 6 | alle |
| 10 | `forscher` Raum-Fuchs 🦊 | Anzahl verschiedener Gebäude aus n Würfeln (mit Baufeld) · kleinste/größte Würfelzahl zu zwei Ansichten · wachsende Treppe · Begründe die Summe im Bauplan · Finde alle gedrehten Baupläne | 5 | Fuchs |

Stufen (`stufe=`): 6 Kugel, Würfel, Quader (W-F1 Stufe 0, Kl. 1, steht vorne, liest vor; Zylinder, Kegel und Pyramide erst später) · 1 eine Reihe, nichts verdeckt · 2 zwei Reihen · 3 Baupläne · 4 Ansichten · 5 Drehen im Kopf.
Profil F: kleinere Gebäude (Türme bis 2, höchstens 9 Würfel), Zählen ohne verdeckte Würfel (außer Stufe 5).
Profil Fuchs: ab Stufe 3 Gebäude auf 4 × 4 Feldern.

## Würfelgebäude (`LA.Cubes`)

- Ein Gebäude ist ein Bauplan: `heights[y][x]` = Zahl der Würfel auf dem Feld; Reihe 0 liegt hinten, die letzte Reihe vorn.
- Schrägbild als SVG; gezeichnet wird von hinten nach vorn und von unten nach oben, so verdecken vordere Würfel die hinteren.
- Bauen: Feld oder Turm antippen setzt einen Würfel; „Wegnehmen“ (oder langes Drücken) nimmt den obersten; „Alles weg“.
  Tastatur: Felder mit Tab ansteuern, Eingabe-/Leertaste setzt, Entf nimmt weg.
- „Drehen“ dreht das Gebäude um eine Vierteldrehung; der Röntgenblick macht alle Würfel durchscheinend.
- Rechnen ohne Bildschirm: `count`, `front`, `right`, `rotate`, `mirror`, `same` (gleich bis auf Drehung und Lage),
  `canon`, `visible` (Würfel, von denen im Schrägbild etwas zu sehen ist), `connected`.

## Abnahme F1 (aus der App-Karte)

- Vergleich drehinvariant (4 Drehungen): `LA.Cubes.same`; der Logiktest prüft 3000 Zufallsgebäude gegen eine unabhängige
  Rechnung an Würfelmengen, der Browsertest baut die Vorlage gedreht nach. Spiegelbilder gelten als verschieden.
- Verdeckung korrekt: Die Zahl der sichtbaren Würfel wird im Logiktest vom Bild aus (Sehstrahl je Bildpunkt) nachgerechnet.
- Flüssig bis 40 Würfel: Der Browsertest misst die Zeit für das Neuzeichnen von 40 Würfeln (deutlich unter 16 ms).

## Diagnose

- `VERDECKT_VERGESSEN`: nur die sichtbaren Würfel gezählt.
- `BAUPLAN_GESPIEGELT`: Gebäude oder Bauplan spiegelverkehrt (links/rechts oder vorn/hinten vertauscht).
- `ANSICHT_SEITE`: Ansicht einer anderen Seite gewählt oder gebaut.

## Abweichungen und bekannte Grenzen

- Die Bodenfelder sind im Schrägbild Rauten (bei 4 × 4 Feldern etwa 80 × 40 px); als Tippfläche zählen zusätzlich alle Würfelflächen des Turms.
- Kein freies Drehen mit dem Finger: gedreht wird in Vierteldrehungen über den Knopf (nur beim freien Bauen und beim Forschen).
- Nachbauen und Bauen nach Plan werten auch ein gedreht gebautes Gebäude als richtig; beim Schreiben des Bauplans zählt die Lage („vorn“).
- Ansichten werden gewählt, nicht selbst gezeichnet. Die Ansicht von oben kommt nicht eigens vor (sie steckt im Bauplan).
- Das Bau-Diktat prüft nur das Ergebnis; die Beschreibung geschieht mündlich zwischen den Kindern.
- Heftseiten sind Platzhalter (T16).
