# D6 Forscher-Labor (Fuchs)

Datei: `dist/d6_forscher_labor.html` · Klasse 2–4, Fuchs-Profil (für alle freischaltbar: Einstellung `fuerAlle`) · Komponenten: `cover`, `reasons` (Q8) · Spezifikation: LERNAPPS_ERWEITERUNG.md, X4 D6

## Stationen (freie Übungsformen, alle AB II/III)

| Modus (`modus=`) | Station | Stufen (Klasse) |
|---|---|---|
| `spiegel` | Spiegelzahlen: Zahl minus Spiegelzahl – immer Vielfache von 9 bzw. 99? Warum? | 3, 4 |
| `kaprekar` | Ziffern ordnen, größte minus kleinste Zahl, wiederholen: Die Kette endet bei 495 (Kl. 3) bzw. 6174 (Kl. 4); Sonderfall gleiche Ziffern. | 3 (495), 4 (6174) |
| `zauber` | 142 857 mal 1 bis 7: dieselben Ziffern im Kreis gedreht – und mal 7? | 4 |
| `gauss` | 1 + 2 + … + n mit der Plättchentreppe; Treppe verdoppeln ergibt ein Rechteck. | 3, 4 |
| `folgen` | Welche Zahlen bis 50 sind Summen aufeinanderfolgender Zahlen? Die Zweierpotenzen gehen nicht. | 2–4 |
| `hanoi` | Türme von Hanoi mit 3 bis 6 Scheiben, Regeln werden geprüft, Tabelle Scheiben → Mindestzüge (2ⁿ − 1). | 2–4 |
| `rueckwaerts` | Zahlenrätsel „Ich denke mir eine Zahl …“ rückwärts lösen. | 2–4 |
| `logical` | Zuordnungsrätsel mit Ausschluss-Tabelle (✗ / ✓). | 2–4 |
| `quadrate` | Wie viele Quadrate aller Größen stecken im n × n-Gitter? Systematisch zählen, Tabelle. | 3, 4 |
| `invariante` | Zahlen 1 bis n: zwei wegwischen, Unterschied anschreiben – was bleibt gerade oder ungerade? | 3, 4 |

Stufen (`stufe=`): 1 Stationen für Klasse 2 · 2 Klasse 3 · 3 Klasse 4.

## Aufbau einer Station

Startfrage → Experimentierfeld → Tabelle, die automatisch mitschreibt → „Meine Vermutung“ (Bausteine, optional Sprachaufnahme Q8) → Prüfauftrag → Fuchs-Impuls zum Begründen (drei Reiter Entdecken, Vermuten, Begründen).

## Laborbuch und Diagnose

Keine Richtig/Falsch-Wertung bei Vermutungen. Je Kind und Station werden gespeichert: Anzahl untersuchter Beispiele, Systematik (geordnet, wenn die letzten Beispiele gleiche Abstände haben), gewählte Vermutungs- und Begründungsbausteine, die letzten Tabellenzeilen. Der Lehrkraftbereich zeigt das Laborbuch unter „Auswertung“ (`LA.app.teacherView`).

## Kern-Erweiterung

Manifest-Feld `unlock` (neu in `engine.modesFor`): Ein Modus mit `profiles: ["Fuchs"]` und `unlock: "fuerAlle"` erscheint für alle Lernprofile, sobald die Lehrkraft die App-Einstellung `fuerAlle` einschaltet.

## Abnahme D6

- Jede Station rechnet alle Beispiele korrekt: Spiegelzahlen (alle zwei- und dreistelligen Zahlen), Kaprekar (alle Zahlen: 495 nach höchstens 6, 6174 nach höchstens 7 Schritten, Sonderfall gleiche Ziffern), 142 857, Gauß und Quadrate (gegen Aufzählen), Summen aufeinanderfolgender Zahlen (Zweierpotenzen), Hanoi (Breitensuche bestätigt 2ⁿ − 1), Invariante (Zufallsspiele), Logicals (eindeutig lösbar).
- Zahlen bleiben im Zahlenraum der Klasse (Kl. 4 ≤ 1 000 000).

## Abweichungen und bekannte Grenzen

- Logicals: drei feste 3 × 3-Rätsel (keine 4 × 4).
- Vermutungen werden als Bausteine gewählt; die Sprachaufnahme erscheint nur, wenn die Lehrkraft sie eingeschaltet hat (Q8).
- Heftseiten sind Platzhalter (T16).
