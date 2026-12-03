# F4 Spiegeln und Symmetrie

Datei: `dist/f4_spiegeln.html` · Klassen 1–3 · Komponenten: `mirrorgrid` (neu), `cover`

## Übungsformen

| Nr | Modus (`modus=`) | Art | Stufen | Profile |
|---|---|---|---|---|
| 1 | `zauber` Zauberspiegel | Kästchen färben, das Spiegelbild erscheint sofort; Achse senkrecht, waagerecht, zwei Achsen oder schräg; drei Farben | – | alle |
| 2 | `ergaenzen` Spiegelbild ergänzen | Stufe 1 senkrechte Achse · 2 waagerechte Achse, zwei Farben · 3 schräge Achse oder zwei Achsen | 1–3 | alle |
| 3 | `symmetrisch` Spiegelachse finden | Stufe 1 „Ist die gestrichelte Linie eine Spiegelachse?“ (Buchstaben, Bilder) · Stufe 2 Linie auf die Achse schieben und drehen | 1–2 | alle |
| 4 | `gespiegelt` Gespiegelt oder gedreht? | zwei Figuren vergleichen (Fuchs: auch „eine andere Figur“) | 2 | alle |
| 5 | `faltschnitt` Faltschnitt | gefaltetes Papier mit Schnitt: Welches Bild zeigt das aufgeklappte Papier? Danach klappt das Papier auf. Stufe 4 ein Falz, kleines Papier (Kl. 1) · Stufe 2 ein Falz, Stufe 3 zwei Falze | 4, 2–3 | alle |
| 6 | `duell` Spiegel-Duell 👥 | Kind A färbt ein Kästchen, Kind B das Spiegelbild; Rollen wechseln, 8 Runden | – | alle |
| 8 | `bildspiegel` Spiegelbilder | Bild am Spiegel: Welches ist das Spiegelbild? (daneben unverändert, auf dem Kopf, an der falschen Achse); nur Bilder, die gespiegelt anders aussehen (Q3) | 4 | alle |
| 7 | `forscher` Spiegel-Fuchs 🦊 | Figur mit genau 1, 2 oder 4 Achsen färben · Finde alle Großbuchstaben mit waagerechter/senkrechter Achse · Zahl der Spiegelachsen · Spiegeln an zwei Achsen · Begründe, warum die Linie keine Achse ist | 3 | Fuchs |

| 9 | `drehen` Drehen um einen Punkt | Figur im Viertel links oben um den Mittelpunkt drehen (90°, 180°, 270° im Uhrzeigersinn), Bild färben (Erweiterung 1.1, W-F4) | 5 | alle |
| 10 | `drehsym` Drehsymmetrie: Windrad | drehsymmetrisch nach einer Viertel- oder halben Drehung oder nicht (Falle: nur spiegelsymmetrisch) · gedreht oder gespiegelt? | 5 | alle |
| 11 | `schraeg` Spiegeln mit dem Geodreieck | Spiegelpunkte an einer schrägen Achse (45°, 30°, 60°) mit dem Geodreieck aus F7 setzen; Antippen auf dem Geodreieck setzt einen Punkt | 5 | alle |

Stufen (`stufe=`): 4 Spiegelbilder mit Bildern, eine Falte (W-F4 Stufe 0, Kl. 1, steht vorne, liest vor) · 1 senkrechte Achse · 2 waagerechte Achse, zwei Farben, ein Faltschnitt · 3 schräge Achse, zwei Achsen, doppelt gefaltet. · 5 Drehen und schräge Achsen (neu, Kl. 4).

## Kästchengitter (`LA.MirrorGrid`)

- Muster: `grid[y][x]` mit 0 (leer) oder Farbe 1 bis 3; die Farben tragen zusätzlich Zeichen (●, ▲).
- Achsen: `v` senkrecht, `h` waagerecht, `d`/`e` die beiden Diagonalen, `both` zwei Achsen. Die Achse ist violett gestrichelt.
- Färben: Kästchen antippen; dieselbe Farbe noch einmal löscht. „Alles weg“ lässt die Vorgabe stehen.
- **Achsenprüfung gerechnet:** `symAbout(muster, richtung, lage)` prüft für jedes gefärbte Kästchen, ob sein Spiegelbild
  gleich gefärbt ist; `axes(muster)` liefert alle Achsen einer Figur. Bei keinem Buchstaben und keinem Bild ist hinterlegt,
  ob es symmetrisch ist.
- `relation(a, b)`: geht b aus a durch Drehen hervor (`turn`) oder nur durch Spiegeln (`flip`)?

## Faltschnitt

Das gefaltete Stück ist die rechte Hälfte (ein Falz, Faltkante links) oder das Viertel rechts unten (zwei Falze, Faltkanten
links und oben). `unfold` spiegelt den Schnitt an jeder Faltkante. Die falschen Bilder zeigen typische Fehlvorstellungen:
Schnitt verschoben statt gespiegelt, Schnitt nur in einer Lage, nur einmal aufgeklappt. Beim Aufklappen liegen die Klappen
zuerst gespiegelt auf dem gefalteten Stück und öffnen sich nacheinander (erst der zweite Falz, dann der erste).

## Abnahme F4 (aus der App-Karte)

- Achsenprüfung algorithmisch: Der Logiktest vergleicht `axes` für alle 25 Buchstaben und 17 Bilder mit einer zweiten,
  unabhängigen Rechnung (Spiegeln von Punktmengen) und mit der bekannten Liste; dazu 4000 Zufallsmuster mit jeder Linienlage.
- Faltschnitt-Ergebnis korrekt bei Doppelfaltung: Der Logiktest faltet jedes Kästchen des Blatts wirklich (Spiegeln an den
  Faltlinien) und vergleicht; das Ergebnis hat zwei Achsen und viermal so viele Löcher. Der Browsertest prüft das Aufklappen.

## Diagnose

- Neu (W-F4): `DREHRICHTUNG` (gegen den Uhrzeigersinn gedreht), `DREHWINKEL` (anderer Winkel); `SPIEGELN_DREHEN` auch beim Drehen (gespiegelt statt gedreht) und bei der Drehsymmetrie; `SPIEGEL_ABSTAND`/`SPIEGEL_VERSCHOBEN` auch beim Spiegeln mit dem Geodreieck.

- `SPIEGEL_VERSCHOBEN` abgemalt statt gespiegelt · `SPIEGEL_ABSTAND` Spiegelbild im falschen Abstand · `SPIEGEL_FARBE` Farben vertauscht.
- `ACHSE_FALSCH_JA` / `ACHSE_NICHT_ERKANNT` bei „Ist das eine Spiegelachse?“ · `ACHSE_VERSCHOBEN` Linie neben der Achse.
- `SPIEGELN_DREHEN` Spiegeln und Drehen verwechselt.
- `FALTSCHNITT_KOPIERT` Schnitt verschoben statt gespiegelt · `FALTSCHNITT_EINE_LAGE` Faltung nicht berücksichtigt.

Die App-Karte nennt für F4 keine Fehlercodes; diese sind aus den Übungsformen abgeleitet.

## Abweichungen und bekannte Grenzen

- Buchstaben und Bilder (Haus, Herz, Pfeil, Vorfahrt-Dreieck …) sind Kästchenbilder; es gibt keine gezeichneten Verkehrszeichen.
- Die verschiebbare Achse lässt sich über Knöpfe um halbe Kästchen verschieben und drehen (kein Ziehen mit dem Finger); schräge
  Lagen gibt es dabei nicht.
- Im Faltschnitt wird aus vorgegebenen Schnitten gewählt; selbst schneiden kann man nicht.
- Die schräge Achse gibt es im Zauberspiegel und in Stufe 3 für alle Profile außer F (dort bleiben senkrecht und waagerecht).
- Heftseiten sind Platzhalter (T16).
