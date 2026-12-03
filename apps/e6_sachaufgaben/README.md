# E6 Sachaufgaben-Werkstatt

Datei: `dist/e6_sachaufgaben.html` · Klassen 1–3 · Komponenten: `cover` · Daten: `data.js` (120 Sachsituationen)

## Übungsformen

| Nr | Modus (`modus=`) | Art | Stufen | Profile |
|---|---|---|---|---|
| 1 | `zuordnen` Bild – Text – Aufgabe | zur Geschichte die passende Aufgabe wählen; Stufe 1 mit Plättchenbild | 1–2 | alle |
| 2 | `wichtig` Was ist wichtig? | Zahlen im Text antippen: wichtige markieren, die überflüssige weglassen | 2, 3, 5 | alle |
| 3 | `frage` Welche Frage passt? | passende Frage unter drei wählen (eine lässt sich nicht ausrechnen, eine gehört zu einer anderen Geschichte) | 2–3 | alle |
| 4 | `fra` Frage – Rechnung – Antwort | rechnen, Zahl in den Antwortsatz eintragen, Einheit wählen; Stufe 4 mit Preisliste | 1–5 | alle |
| 5 | `zwei` Zwei Rechenschritte | „Was rechnest du zuerst?“ · in zwei Schritten rechnen | 3 | alle |
| 6 | `skizze` Skizze hilft | das passende Streifenbild wählen (Ganzes gesucht · Teil gesucht · Unterschied gesucht) | 2, 5 | alle |
| 7 | `kapitaen` Kapitänsaufgaben | entscheiden, ob sich die Frage mit den Angaben ausrechnen lässt | 2–3 | alle |
| 8 | `erfinden` Rechengeschichte erfinden | zu einem Term aus Bausteinen eine Geschichte bauen (Anfang, Handlung, Frage) | 2 | Standard, Fuchs |
| 9 | `fermi` Schätz-Forscher 🦊 | vernünftige Annahme wählen · mit Annahmen rechnen · Begründe das Schätzen · Finde alle nötigen Angaben · Größenordnung | 5 | Fuchs |

| 10 | `gross` Sachaufgaben bis 1 000 000 | alle Größen (km, l, t, €, auch Hohlmaße), ein oder zwei Rechenschritte, Antwortsatz mit Einheit; Rechner zuschaltbar (Einstellung `rechner`, Q9) (Erweiterung 1.1, W-E6) | 6 | alle |
| 11 | `tabelle` Mit Tabellen rechnen | Zuordnungstabelle: gegeben → 1 → gesucht (informeller Dreisatz) | 6 | alle |
| 12 | `rueckwaerts` Rückwärts rechnen | Pfeilkette mit Umkehraufgaben (Zahlenrätsel, Sparschwein) | 6 | alle |
| 13 | `fehlt` Was musst du noch wissen? 🦊 | Aufgaben mit fehlenden Angaben | 6 | Fuchs |
| 14 | `widerspruch` Stimmt etwas nicht? 🦊 | Geschichten mit (oder ohne) Widerspruch | 6 | Fuchs |

Stufen (`stufe=`): 1 Bildgeschichten bis 20 · 2 Text bis 100, eine Rechnung · 3 zwei Rechnungen · 4 Infotafeln · 5 bis 1000 mit Größen. · 6 bis 1 000 000, alle Größen (neu, Kl. 4).

## Datenbank der Sachsituationen (`data.js`)

120 Situationen, eine Zeile je Situation: `Typ | Einheit | Text | Frage | Antwortsatz`.
Platzhalter `{N}`, `{M}` (Namen), `{a}`, `{b}`, `{c}` (Zahlen), `___` (Lücke im Antwortsatz). Namen und Zahlen werden bei
jeder Aufgabe neu gewählt (zehn Namen: Ida, Ben, Samet, Lina, Ali, Mia, Noah, Elif, Tom, Zoe).

| Typ | Rechnung | Besonderheit | Anzahl |
|---|---|---|---|
| P | a + b | dazukommen, zusammen | 12 |
| M | a − b | weggehen | 12 |
| V | a − b | Vergleich (wie viele mehr?) | 12 |
| W | a + b | „weniger“ im Text führt in die Irre | 12 |
| U | a − b | „mehr“ im Text führt in die Irre | 12 |
| E | b − a | Ergänzen (wie viele fehlen?) | 12 |
| X | a · b | gleiche Gruppen | 12 |
| D | a : b | Aufteilen und Verteilen | 12 |
| Z | a + b − c | zwei Schritte | 12 |
| Y | a · b + c | zwei Schritte | 12 |

Zu jedem Typ sind Rechnung, Rechenweg und mögliche Fehlvorstellung hinterlegt (`TYPES` in `app.js`); sie stehen bei jeder
Aufgabe in den Metadaten. Neue Situationen lassen sich als weitere Zeilen in `data.js` ergänzen.
Dazu kommen fünf überflüssige Sätze (z. B. „Ida ist 9 Jahre alt.“), sechs nicht berechenbare Fragen und erzeugte Preislisten (Stufe 4).

## Abnahme E6 (aus der App-Karte)

- Mindestens 120 Sachsituationen als Datenbank mit Variablen: Logiktest zählt 120 verschiedene Situationen, prüft die
  Platzhalter und dass jede Situation mit wechselnden Namen und Zahlen eine stimmige Aufgabe ergibt.
- Jede Aufgabe hat hinterlegte Lösung, Rechenweg und mögliche Fehlvorstellung: Logiktest für jede erzeugte Aufgabe.

## Diagnose

- Neu (W-E6): `ZUORDNUNG_ADDITIV` (Tabelle additiv fortgesetzt), `VORWAERTS` (beim Rückwärtsrechnen vorwärts gerechnet), `WIDERSPRUCH` (Widerspruch übersehen); `EINHEIT_FEHLT` und `ANTWORT_FEHLT` auch in Stufe 6.

- `SCHLUESSELWORT`: Rechenart nach dem Signalwort gewählt (Typen W und U), auch beim Zuordnen, bei der Skizze und beim Erfinden.
- `ALLE_ZAHLEN`: alle Zahlen markiert oder verrechnet, auch die überflüssige; Kapitänsaufgabe für lösbar gehalten.
- `ANTWORT_FEHLT`: bei zwei Schritten nur das Zwischenergebnis genannt; Geschichte mit einer Frage, die nicht zur Rechnung passt.
- `EINHEIT_FEHLT`: Zahl richtig, Einheit nicht oder falsch gewählt.

## Abweichungen und bekannte Grenzen

- Geschichten als Text; ein Bild (Plättchen) gibt es nur in Stufe 1, keine gezeichneten Szenen und kein Vorlesen über die Kern-Funktion hinaus.
- Markieren nur „wichtig“ (grün); nicht markierte Zahlen gelten als unwichtig.
- Fragen und Antwortsätze werden gewählt bzw. ergänzt, nicht frei aus Wortbausteinen gebaut.
- Die Skizze wird gewählt, nicht ausgefüllt; Tabelle, Plättchen und Rechenstrich als Skizzenwerkzeuge fehlen.
- „Rechengeschichte erfinden“ ohne Weitergabe an ein Partnerkind.
- Schätzaufgaben haben fünf feste Themen mit hinterlegten Annahmen.
- Heftseiten sind Platzhalter (T16).
