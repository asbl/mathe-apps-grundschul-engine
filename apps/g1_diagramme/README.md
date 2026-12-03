# G1 Strichliste und Diagramm

Datei: `dist/g1_diagramme.html` · Klassen 1–3 · Komponenten: `chart` (neu), `cover`

## Übungsformen

| Nr | Modus (`modus=`) | Art | Stufen | Profile |
|---|---|---|---|---|
| 1 | `zaehlen` Zählen mit Strichliste | Wimmelbild: jedes Ding antippen setzt einen Strich; Anzahlen eintragen | 1–2 | alle |
| 2 | `uebertragen` Strichliste – Diagramm | Säulen zur Strichliste einstellen (Kästchendiagramm, ab Stufe 2 in 2er-Schritten) | 1–2 | alle |
| 3 | `lesen` Diagramm lesen | Wert, meiste/wenigste Stimmen, „Wie viele mehr?“, Gesamtzahl | 1–3 | alle |
| 4 | `fehler` Fehler im Diagramm finden | Tabelle und Diagramm vergleichen; eine Säule ist falsch | 2–3 | alle |
| 5 | `skala` Skalierung wählen | 1er-, 2er-, 5er- oder 10er-Schritte so wählen, dass alles auf 10 Linien passt | 3 | alle |
| 6 | `umfrage` Klassen-Umfrage 👥 | Thema wählen, abstimmen; Strichliste und Diagramm wachsen mit | – | alle |
| 7 | `forscher` Diagramm-Fuchs 🦊 | Begründe „gleiche Daten, verschiedene Achsen“ · Finde alle Diagramme zur Tabelle · fehlende Säule · doppelt so viele · Finde alle passenden Sätze | 3 | Fuchs |

Stufen (`stufe=`): 1 Strichliste und Kästchendiagramm · 2 Säulendiagramm mit 2er- und 5er-Schritten · 3 Skalen wählen, 10er-Schritte. · 4 große Werte, Runden, gerecht verteilen (neu, Kl. 4). Neu: `kritisch` Diagramme kritisch lesen (abgeschnittene Achse, ungleiche Schritte, Bildsymbole mit falscher Größe, ein ehrliches Diagramm als Vergleich; Stufen 3, 4), `grosswerte` große Werte runden, `mittel` gerecht verteilen (Mittelwert informell). Neue Fehlercodes `DIAGRAMM_TAEUSCHT`, `RUNDEN_ABGESCHNITTEN`, `MITTEL_SUMME`.

## Diagramm und Strichliste (`LA.Chart`)

- Säulendiagramm mit beschrifteter Achse (`ticks`), Kästchendiagramm (`box`), einstellbare Säulen (Antippen oder Ziehen in der Spalte,
  Knöpfe „niedriger“/„höher“ je Säule), kleine Diagramme (`mini`) und `setValues` für laufende Zählungen (G2).
- `bestStep` wählt den kleinsten Schritt, bei dem der größte Wert auf die Achse passt; Säulen über dem Achsenende werden markiert.
- `tally` zeichnet die Strichliste; der fünfte Strich liegt quer über den vier anderen.

## Abnahme G1 (aus der App-Karte)

- **Gesamtsummen und Differenzen aus den Daten berechnet:** Lösungen entstehen als `sum(vs)` und `vs[i] - vs[j]`; der Logiktest
  rechnet sie unabhängig nach, ebenso jede Aussage der Forscheraufgabe.
- **Skalen mit Schritten > 1 korrekt beschriftet:** Logiktest für alle Schritte und Zeilenzahlen; der Browsertest liest die
  Achsenbeschriftung für 2er-, 5er- und 10er-Schritte am Bildschirm ab.

## Diagnose

Die App-Karte nennt keine Fehlercodes; abgeleitet sind:

- `EINS_DANEBEN`: um 1 verzählt oder eine Säule einen Schritt daneben.
- `SKALA_SCHRITT`: Linien gezählt statt die Zahlen an der Achse gelesen (Säule doppelt so hoch gezeichnet, Wert geteilt abgelesen).

## Abweichungen und bekannte Grenzen

- Das Wimmelbild zeigt Formen (Kreise, Quadrate, Dreiecke, Sterne), keine gezeichnete Szene.
- Die Tabelle steht neben dem Diagramm; ein eigener Zwischenschritt „Tabelle ausfüllen“ fehlt (im Förderprofil sind die Zahlen eingetragen).
- Klassen-Umfrage: sechs feste Themen mit je vier Antworten; eigene Kategorien lassen sich nicht eintippen. Es wird nur gezählt,
  nichts gespeichert.
- Heftseiten sind Platzhalter (T16).
