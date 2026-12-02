# A7 Hundertertafel und Tausenderbuch

Datei: `dist/a7_hundertertafel.html` · Klassen 2–3 · Komponenten: `hundredchart`, `cover`

## Übungsformen

| Nr | Modus (`modus=`) | Art | Stufen | Profile |
|---|---|---|---|---|
| 1 | `erkunden` Erkunden | Werkzeug: Zahl antippen → vorgelesen und gefärbt (4 Farben), Zeile oder Spalte färben, Zahlen verstecken; Stufe 5: Tausenderbuch blättern | 1, 2, 5, 6–9 | alle |
| 2 | `fuellen` Leere Tafel füllen | „Wo steht die 47?“ → Feld antippen | 1, 3, 5 | alle |
| 3 | `ausschnitt` Ausschnitte | Kreuz, Treppe, Winkel, Quadrat, Rechteck, Stange, Zeile: eine Zahl bekannt, gefragtes Feld eintippen | 4–9 | alle |
| 4 | `puzzle` Puzzle | ein Teil mit Zahlen: Feld der gelben Zahl in der leeren Tafel antippen, das Teil legt sich dorthin | 3, 5 | alle |
| 5 | `pfeile` Pfeilwege | Ziel eines Weges antippen · richtigen Weg wählen · kürzeren Weg wählen (nicht im F-Profil) | 2, 3, 5–9 | alle |
| 6 | `raetsel` Zahlenrätsel | Rätsel mit 2 bis 6 Lösungen: alle passenden Zahlen färben | 2, 5–9 | alle |
| 7 | `muster` Muster färben | Reihe weiterfärben, Ziffernsumme, gleiche Einer; das Lob beschreibt das Muster | 2 | alle |
| 8 | `versteckt` Zahl versteckt 👥 | A wählt verdeckt (oder die App), B stellt Ja/Nein-Fragen, ausgeschlossene Felder werden gesperrt | 2 | alle |
| 9 | `forscher` Tafel-Forscher 🦊 | über Kreuz im Quadrat · Begründe · Schräge · Summen in Spalten · Finde alle (Ziffernsumme im Tausenderbuch) | 2 | Fuchs |

Stufen (`stufe=`): 1 Tafel bis 20 · 2 Hundertertafel mit Zahlen · 3 leere Hundertertafel · 4 Ausschnitte · 5 Tausenderbuch
(Aufgaben auf einer Seite von 101 bis 1000) · 6 Tausenderfeld (Schritt 10) · 7 Zahlenfeld Schritt 100 bis 10 000 · 8 Schritt 1000 bis 100 000 · 9 beliebig bis 1 000 000 (W-A7).

## W-A7 Zahlenfelder mit Schrittweite

- `LA.HundredChart` kennt `start` und `step`: → = + Schritt, ↓ = + 10 · Schritt (ohne `start` wie bisher). Fünf- und sechsstellige Zahlen stehen zweizeilig im Feld (34 / 000), Schrift bleibt mindestens 20 px.
- Ausschnitte, Pfeilwege und Zahlenrätsel funktionieren in jedem Zahlenfeld; Fehlercodes rechnen mit der Schrittweite (Z±1 = ein Schritt, Z±10 = eine Zeile).
- Erkunden Stufe 9: Startwert und Schrittweite frei wählen (Beispiel 34 000, Schritt 100); kein Feld überschreitet 1 000 000 (Abnahme, Test).

## Die Tafel

- Felder sind Knöpfe (mindestens 48 px), auch per Tastatur bedienbar. Aufgaben mit ganzer Tafel werden durch Antippen beantwortet,
  nicht mit dem Ziffernblock – so passt die Tafel auch im Hochformat.
- Ausschnitte rechnen ihre Lösung aus der Form: bekannte Zahl + 10 · Zeilenabstand + Spaltenabstand. Formen liegen immer ganz in der Tafel.
- Pfeile: → +1, ← −1, ↓ +10, ↑ −10. Wege verlassen die Tafel nie und laufen nicht über den Zeilenrand.
- Tausenderbuch: 10 Seiten; Blättern mit den Knöpfen ‹ › oder per Wischen (waagrecht, mindestens 60 px). Wischen färbt kein Feld.
- Hilfe 1 zeigt den Zeilenanfang bzw. erinnert an die Pfeilregel, Hilfe 2 zeigt Feld, Weg oder alle Lösungen.

## Einstellung

Tafel von 0 bis 99 statt 1 bis 100 (gilt für Tafel, Seiten des Tausenderbuchs und alle Aufgaben).

## Diagnose

`ZEILE_SPALTE` (±1 und ±10 verwechselt, auch: Zeile statt Spalte gefärbt), `DREHER` (47 → Feld der 74),
`ZEHNER_ENDE` (40 an den Anfang der nächsten Zeile gesetzt), dazu `Z±1` und `Z±10`.

## Abnahme A7 (aus der App-Karte)

- Ausschnitte rechnen Lösungen selbst aus: Logiktest rechnet jede Lösung unabhängig nach (10 000 Aufgaben je Stufe und Profil).
- Tausenderbuch-Blättern per Wischen: im Browsertest mit Mausgeste geprüft (links, rechts, senkrecht blättert nicht).

## Abweichungen und bekannte Grenzen

- Ausschnitte werden nicht vom Kind „herausgelöst“; die App zeigt den Ausschnitt. Im Puzzle wird je Aufgabe ein Teil gelegt
  (nicht 6–10 Teile in einer Aufgabe); die Tafel beginnt jedes Mal leer.
- Wege werden nicht selbst gezeichnet, sondern gegangen (Ziel antippen) oder gewählt.
- „Was siehst du?“ beim Muster ist ein beschreibender Satz der App, keine eigene Eingabe.
- Bei „Zahl versteckt“ gibt es vier feste Fragen (gerade, größer als 50, Zeile, Spalte).
- Im Tausenderbuch üben die Aufgaben innerhalb einer Seite (±1, ±10); ±100 über Seiten hinweg kommt nicht vor.
- Erkunden und Zahl versteckt werden nicht protokolliert. Wischen ist nur mit der Maus im Testbrowser geprüft.
