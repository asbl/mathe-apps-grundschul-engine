# C6 Schriftliche Multiplikation

Datei: `dist/c6_schriftlich_multiplizieren.html` · Klasse 4 · Komponenten: `cover` (Rechenschema und Malkreuz in der App) · Spezifikation: LERNAPPS_ERWEITERUNG.md, X4 C6

## Übungsformen

| Nr | Modus (`modus=`) | Art | Stufen | Profile |
|---|---|---|---|---|
| 1 | `malkreuz` Vom Malkreuz zum Schema | Malkreuz fertig, Teilprodukte farbgleich mit den Zeilen des Schemas; Ergebnis schriftlich eintragen | 1, 2, 5 | alle |
| 2 | `begleitet` Begleitet rechnen | Schritt für Schritt mit Sprechweise („6 mal 4 Zehner plus 4 sind 28 Zehner: schreibe 8, merke 2 Hunderter“); aktuelle Ziffer markiert | 1–3 | alle |
| 3 | `selbst` Selbst rechnen | einstellig; Stufe 7 als Sachaufgabe | 1–3, 7 | alle |
| 4 | `zeilen` Zeile für Zeile | mal Zehnerzahl (eine Zeile, 0 anhängen) · mal ZE · mal HZE: je Ziffer eine Zeile, die Zeile endet unter ihrer Ziffer, dann addieren | 4–6 | alle |
| 5 | `ueberschlag` Überschlag zuerst | Überschlag (beide Zahlen auf die höchste Stelle) und Ergebnis | 2, 3, 5 | alle |
| 6 | `kleckse` Ziffern-Kleckse | fehlende Ziffer im ersten Faktor oder im Ergebnis (eindeutig) | 2, 3 | alle |
| 7 | `detektiv` Fehlerdetektiv | Was ist passiert? Übertrag vergessen · Übertrag zuerst addiert · Zeile nicht eingerückt · mal 0 wie mal 1 | 5 | alle |
| 8 | `duell` Größtes Produkt 👥 | Ziffern ziehen und abwechselnd in `_ _ _ · _` setzen; das größere Produkt gewinnt | – | alle |
| 9 | `forscher` Produkt-Forscher 🦊 | größtes/kleinstes Produkt ZE · ZE aus vier Ziffern · Begründe die 0 beim Malnehmen mit 30 | 5 | Fuchs |

Stufen (`stufe=`): 1 HZE · E ohne Übertrag · 2 mit Übertrag · 3 bis 10 000 · E · 4 · Zehnerzahl · 5 · ZE · 6 · HZE (bis 1 000 000) · 7 Sachaufgaben.

## Rechenschema

- Karopapier: erster Faktor, Malpunkt, zweiter Faktor in einer Zeile; je Ziffer des zweiten Faktors eine Zeile, die unter ihrer Ziffer endet (eingerückt, ohne Nullen; mit Nullen wird auch angenommen); Strich und Summe.
- Überträge stehen klein über der Ziffer des ersten Faktors und werden nach Gebrauch durchgestrichen (schulinterne Festlegung X6). Sie werden in Hilfe und Lösung gezeigt; eingetragen werden die Zeilen und das Ergebnis.
- Malkreuz (aus C5) mit Teilen beider Faktoren; die Zeilen sind gleich gefärbt wie die Zeilen im Schema.

## Diagnose

`UEBERTRAG_VERGESSEN`, `UEBERTRAG_VOR_MULT`, `ZEILE_NICHT_VERSCHOBEN` (auch: bei · 40 die 0 vergessen), `EINMALEINS`, `NULL_MULT`, `ADD_ZEILEN`, dazu `UEBERSCHLAG_FALSCH`.

## Abnahme C6

- Die Prüffunktion erkennt die Fehlertypen eindeutig: Logiktest mit einer Tabelle von je 10 Fällen je Fehlertyp.
- Schema mit sechsstelligem Ergebnis auf Tablet quer ohne Scrollen: Layoutprüfung im Browsertest (Stufe 6).

## Abweichungen und bekannte Grenzen

- Das Rechteckmodell als dritte Ansicht fehlt; Malkreuz und Schema laufen synchron (Farben, markierte Ziffer).
- Eingetragen wird je Zeile eine Zahl, nicht Ziffer für Ziffer; die Sprechweise begleitet Ziffer für Ziffer.
- Heftseiten sind Platzhalter (T16).
