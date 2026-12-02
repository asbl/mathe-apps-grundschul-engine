# B5 Schriftliche Addition

Datei: `dist/b5_schriftlich_addieren.html` · Klasse 3 · Komponenten: `scheme` (neu, Rechenschema), `cover`

## Übungsformen

| Nr | Modus (`modus=`) | Art | Stufen | Profile |
|---|---|---|---|---|
| 1 | `material` Verstehen mit Material | Spalte für Spalte: Plättchen zusammenschieben, 10 bündeln – das Schema füllt sich mit | 1–3 | alle |
| 2 | `begleitet` Begleitet rechnen | im Schema rechnen; nach jeder Ergebnisziffer zeigt das Material die Spalte | 1–4, 7 | alle |
| 3 | `selbst` Selbst rechnen | Schema ohne Material; Material als Hilfe 1 | 1–9 | alle |
| 4 | `untereinander` Untereinander schreiben | Aufgabe steht nebeneinander und wird stellengerecht eingetragen (auch mit Komma) | 5–6 | alle |
| 5 | `ueberschlag` Überschlag zuerst | Überschlag eintippen → genau rechnen → beides muss passen | 2–4 | alle |
| 6 | `kleckse` Ziffern-Kleckse | fehlende Ziffern in Summanden und Summe (je Spalte höchstens ein Klecks, eindeutig lösbar) | 1–3 | alle |
| 7 | `zielzahl` Zielzahl-Spiel 👥 | Ziffern 0–9 ziehen und ins eigene Schema setzen; Summe möglichst nahe an 1000 | – | alle |
| 9 | `probe` Probe mit der Tauschaufgabe | Behauptung „a + b = c“; Tauschaufgabe b + a rechnen, dann entscheiden: stimmt / stimmt nicht (falsche Behauptungen: Übertrag vergessen, Spaltensumme als Ganzes) | 7, 8 | alle |
| 8 | `forscher` Ziffernforscher 🦊 | größte und kleinste Summe aus sechs Ziffern · Finde alle Aufgaben mit einer Summe · Begründe die Hunderterstelle · Begründe das Tauschen in einer Spalte | 3 | Fuchs |

Stufen (`stufe=`): 1 ohne Übertrag · 2 ein Übertrag · 3 mehrere Überträge · 4 drei Summanden · 5 Komma (Geld) · 6 unterschiedliche Stellenzahl · 7 bis 10 000 · 8 bis 1 000 000 · 9 bis zu vier Summanden (W-B5, Klasse 4; Zahlen nach Q1, Spalten bis Millionen; Abnahme: sieben Spalten auf Tablet quer ohne Scrollen, Layoutprüfung im Browsertest). Neuer Fehlercode `PROBE_FALSCH`.

## Rechenschema (`LA.Scheme`)

- Karopapier, Zahlen stellengerecht untereinander, Strich, Ergebniszeile; die aktive Spalte ist hervorgehoben.
- Jede Zelle fasst genau eine Ziffer. Eine neue Ziffer ersetzt die alte; nach einer Ergebnisziffer rückt die Eingabe eine Spalte nach links.
- Übertrag: eigene kleine Zelle je Spalte (die Tippfläche ist trotzdem 48 px groß). Sie wird angetippt und gefüllt; danach springt die Eingabe in die Ergebniszelle derselben Spalte.
- Mit Komma (Stufe 5) rechnet die App in Cent; die Kommaspalte ist fest eingebaut, die Kommas stehen automatisch untereinander.
- Die Komponente ist für B6 (Subtraktion) vorbereitet (`op`, Lücken in Zahlzeilen, gesperrte Zellen).

## Einstellung (T16)

Übertrag notieren: „unter den Zahlen, über dem Strich“ (Voreinstellung) oder „über der ersten Zahl“.
Die Schreibweise der Hefte K3-7 war mir nicht bekannt; bitte prüfen und die Voreinstellung im Manifest (`settings.uebertrag`) bei Bedarf ändern.

## Diagnose

- `UEBERTRAG_VERGESSEN`: Ergebnisziffer ohne den Übertrag gerechnet.
- `UEBERTRAG_FALSCH_SPALTE`: in einer Spalte ohne Übertrag 1 zu viel.
- `EINS_ALS_ZEHN`: Spaltensummen nebeneinander geschrieben (47 + 38 = 715).
- `STELLEN_VERSCHOBEN`: richtige Ziffernfolge an falschen Stellen.
- `UEBERSCHLAG_FALSCH`: Überschlag weiter als eine Rundungseinheit vom Ergebnis entfernt oder keine glatte Zahl.

Ein richtiges Ergebnis zählt auch ohne notierte Überträge.

## Abnahme B5 (aus der App-Karte)

- Übertrag nur als eine Ziffer: Logiktest der Komponente und Browsertest (zweite Taste schreibt in die nächste Zelle).
- Komma automatisch untereinander: Browsertest misst die Position der Kommas.
- Übertrag-Position einstellbar: Browsertest schaltet im Lehrkraftbereich um.

## Abweichungen und bekannte Grenzen

- Das Material ist eine eigene, einfache Plättchendarstellung je Spalte (Einer blau, Zehner rot, Hunderter grün nach T16), nicht die A8-Komponente; Bündeln geschieht per Knopf, nicht durch Schieben.
- Mit Komma gibt es kein Material.
- „Überschlag als Pflicht vor jeder Rechnung“ ist nicht als Einstellung umgesetzt; dafür gibt es die Übungsform „Überschlag zuerst“.
- Zielzahl-Spiel: Ziffern werden mit Zurücklegen gezogen.
- Heftseiten sind Platzhalter (T16).
