# F2 Würfelnetze

Datei: `dist/f2_wuerfelnetze.html` · Klassen 2–3 · Komponenten: `net` (neu), `cover`

## Übungsformen

| Nr | Modus (`modus=`) | Art | Stufen | Profile |
|---|---|---|---|---|
| 1 | `istnetz` Ist das ein Würfelnetz? | vermuten (Ja/Nein), danach faltet sich die Figur; überlappende Flächen werden markiert | 1–2 | alle |
| 2 | `ergaenzen` Ergänze das Netz | 1 bis 3 fehlende Quadrate auf dem Karoraster legen; jede Ergänzung zu einem Würfelnetz zählt | 1–2 | alle |
| 3 | `gegenueber` Gegenüber | Stufe 1: die Gegenseite eines markierten Quadrats antippen · Stufe 2: alle drei Paare in gleicher Farbe färben | 1–2 | alle |
| 4 | `spielwuerfel` Spielwürfel-Netz | Augen ergänzen, gegenüber zusammen 7 (F: 2 Felder offen, S: 3, Fuchs: 4 mit zwei Lösungen) | 3 | alle |
| 5 | `kippweg` Kipp-Weg | Spielwürfel kippt über 1 bis 5 Felder: welche Zahl liegt oben? Hilfe 2 kippt Schritt für Schritt | 4 | alle |
| 6 | `jagd` Netz-Jagd 👥 | abwechselnd ein neues der 11 Netze legen; „Falten und prüfen“ erkennt gedrehte und gespiegelte Netze | – | alle |
| 7 | `forscher` Netz-Fuchs 🦊 | Finde alle Würfelnetze unter 6 Figuren · Finde alle Lagen desselben Netzes · Begründe, warum eine Figur kein Netz ist · Anzahl der Netze mit Vierer-/Dreier-Reihe (mit Probierfeld) · Augensumme an einer Würfelecke · verdeckte Augen im Würfelturm | 4 | Fuchs |

| 8 | `quader` Quadernetze | Quader a × b × c und Netz: richtig · Kanten passen nicht · Flächen überlappen (Erweiterung 1.1, W-F2) | 5 | alle |
| 9 | `kippen` Wo ist der Stern? | Würfel mit Stern über ein Wegraster kippen, Lage des Sterns vorhersagen (oben, unten, vorn, hinten, links, rechts) | 4 | alle |
| – | `hexominos` Hexomino-Galerie 🦊 | alle 35 Sechslinge: Würfelnetze antippen, prüfen (gleich unter Drehung und Spiegelung) | 4 | Fuchs |

Stufen (`stufe=`): 1 Netze mit einer Vierer-Reihe · 2 alle Würfelnetze · 3 Spielwürfel · 4 Würfel kippen · 5 Quadernetze (neu, Kl. 4).

## Würfelnetze (`LA.Net`)

- Ein Netz ist eine Liste von Feldern `[x, y]` auf dem Karoraster (6 × 5 Felder zum Legen).
- **Netzprüfung durch Faltsimulation** (`LA.Net.fold`): Ein Würfel rollt über die Felder; jedes Feld bekommt die Würfelseite,
  die dort unten liegt. Sechs verschiedene Seiten = Würfelnetz. Eine Liste der 11 Netze gibt es im Programm nicht –
  `LA.Net.nets()` filtert die 35 Sechslinge mit dieser Prüfung.
- Gleiche Netze: `LA.Net.same` vergleicht über alle acht Lagen (vier Drehungen, jeweils gespiegelt).
- 3D-Faltung (`LA.Net.scene`): verschachtelte Flächen mit CSS-3D-Transformationen; jede Fläche klappt um die gemeinsame Kante.
  Lässt sich die Figur nicht falten, sind die Flächen, die auf einer belegten Seite landen, orange gestrichelt markiert.
- Spielwürfel (`LA.Net.die`, `LA.Net.roll`): zu sehen sind oben, vorn und rechts; gegenüber liegen zusammen 7 Augen.

## Abnahme F2 (aus der App-Karte)

- Netzprüfung algorithmisch: Der Logiktest bestätigt die Prüfung für alle 35 Sechslinge in allen Lagen und mit jedem Startfeld
  gegen eine unabhängige Faltung im Raum (Drehen der Flächen um die gemeinsamen Kanten); genau 11 Netze.
- Erkennung gleicher Netze unter Drehung und Spiegelung: Logiktest (alle Paare der 35 Figuren) und Browsertest
  (in der Netz-Jagd wird das gespiegelte Netz als bekannt gemeldet; alle 11 Netze werden gefunden).

## Diagnose

- `NETZ_UEBERLAPPT`: hält eine Figur für ein Netz, bei der sich Flächen überlappen (auch beim Ergänzen).
- `NETZ_NICHT_ERKANNT`: erkennt ein Würfelnetz nicht.
- `GEGENUEBER_NACHBAR`: wählt oder färbt als Gegenseite ein Nachbarfeld.
- `AUGEN_SUMME`: gegenüberliegende Augenzahlen ergeben nicht 7.
- `KIPPEN_RICHTUNG`: Ergebnis wie beim Kippen in die Gegenrichtung (auch „Wo ist der Stern?“).
- `KANTEN_LAENGE` (neu): Quadernetz, bei dem beim Falten Kanten verschiedener Länge aufeinandertreffen.

Die App-Karte nennt für F2 keine Fehlercodes; diese fünf sind aus den Übungsformen abgeleitet.

## Abweichungen und bekannte Grenzen

- „Falten“ steht in den Übungen nicht vor der Antwort zur Verfügung (erst vermuten, dann falten); frei falten kann man
  in der Netz-Jagd und im Probierfeld der Forscheraufgabe.
- Der Würfel kippt im Kipp-Weg ohne Drehanimation: Nach jedem Schritt wird die neue Lage gezeigt.
- Die Lage der Augenbilder (zum Beispiel die Richtung der 2, 3 und 6) wird nicht mitgedreht.
- Quadernetze entstehen aus einer Viererreihe (Mantel) mit Deckel und Boden; sie werden durch Nachrechnen der Kanten geprüft, nicht in 3D gefaltet. Kippfolgen gibt es nur mit dem Würfel, nicht mit Quadern (deren Standfläche sich beim Kippen ändert).
- „Finde alle 11 Netze“ ist als Netz-Jagd umgesetzt (auch allein spielbar); die Forscheraufgaben fragen Teilmengen ab.
- Heftseiten sind Platzhalter (T16).
