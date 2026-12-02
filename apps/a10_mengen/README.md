# A10 Zahlen bis 10: Mengen und Bilder

Datei: `dist/a10_mengen.html` · Klasse 1 (Schulanfang) · Komponenten: `zahlbilder` (neu: Würfelbild, Fingerbild, Eierkarton, Rechenstreifen, Bildmengen) · Bilder von symbole.urff.app (Q3)

## Übungsformen

| Nr | Modus (`modus=`) | Art | Stufen | Profile |
|---|---|---|---|---|
| 1 | `zaehlen` Zählen im Bild | Bilder antippen (Zählspur, Mitsprechen, Doppeltzählen wird erkannt), dann die Anzahl tippen | 1–6 | alle |
| 2 | `blitz` Wie viele? Auf einen Blick | Würfel-, Finger- oder Eierbild kurz zeigen, dann zudecken; danach „Wie hast du es gesehen?“ | 1–4, 6 | alle |
| 3 | `gleich` Gleich viele | für jedes Bild einen Teller legen; Linien zeigen die Paare | 1–5 | alle |
| 4 | `vergleich` Mehr oder weniger? | zwei Mengen, oft große Bilder bei weniger (Falle) | 2–5 | alle |
| 5 | `bilder` Eine Zahl – viele Bilder | alle Karten zur Zahl finden (Darstellungswechsel) | 2–4, 6 | alle |
| 6 | `ergaenzen` Dazu und weg | dazumalen oder wegstreichen bis zur Zielzahl | 2–6 | alle |
| 7 | `invarianz` Ändert sich die Anzahl? | Bilder werden umgelegt (manchmal eins dazu oder weg): mehr, gleich, weniger? | 2–5 | alle |
| 8 | `zoo` Zahlen-Zoo 👥 | Kind A zeigt Finger, Kind B tippt die Zahl; 6 Runden | – | alle |
| 9 | `detektiv` Zahl-Detektive 🦊 | Rätsel mit mehreren Lösungen · eine Zahl auf drei Arten mit zwei Händen | 4 | Fuchs |

Stufen (`stufe=`): 1 bis 3 (auf einen Blick) · 2 bis 5 · 3 bis 6 (Würfelbilder) · 4 bis 10 geordnet · 5 bis 10 durcheinander · 6 mit der Null.
Die Spezifikation nennt die Stufen `s1`–`s6`; da `stufe=` eine Zahl erwartet (T11.1), heißen sie hier 1–6.

## Fehlercodes

`ZAEHL_DOPPELT`, `ZAEHL_AUSGELASSEN`, `KARDINAL` (aus der Zählspur), `GROESSE_STATT_ANZAHL`, `INVARIANZ`, `Z±1`, `ZAEHLT` (Selbstauskunft nach dem Blitzblick).

## Einstellungen

`thema` (gemischt, Obst, Spielzeug, Tiere) · `blitzMs` (500–1500, Voreinstellung 1000). Der Nichtleser-Modus kommt aus dem Kern (Q2): für Kinder der Klasse 1 voreingestellt.

## Bilder

14 Bilder (Obst, Spielzeug, Tiere), jeweils genau ein Gegenstand; Namensnennung über ⓘ im Startbildschirm. Fehlt ein Bild, zeichnet die App einen schlichten Kreis.

## Tests

`node apps/a10_mengen/tasks.test.js` (Generatoren, Prüffunktionen, Fehlercodes) · `node tests/e2e_a10_mengen.js [--webkit] [--shots]`
