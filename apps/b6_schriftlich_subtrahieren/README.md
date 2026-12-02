# B6 Schriftliche Subtraktion (Abziehen oder Ergänzen)

Datei: `dist/b6_schriftlich_subtrahieren.html` · Klasse 3 · Komponenten: `scheme` (erweitert), `cover`

## Verfahren – Pflicht-Einstellung der Lehrkraft

Beim ersten Start gibt es **keine Übungen**, nur den Hinweis „Bitte hole deine Lehrerin oder deinen Lehrer“. Nach der
Rechenfrage wählt die Lehrkraft das Verfahren der Klasse:

- **Abziehen mit Entbündeln** (K3-8): Wechselzeile über der ersten Zahl; die alte Ziffer wird durchgestrichen.
  500 − 237: aus den Nullen werden 9 und 10, aus der 5 eine 4.
- **Ergänzen mit Erweitern** (K3-9): von unten nach oben ergänzen, Übertrag klein unter der zweiten Zahl;
  Sprechweise „8 plus wie viel gleich 13? 5. Schreibe 5, übertrage 1.“

Es gibt bewusst **keine Voreinstellung** (`"verfahren": ""`, `requiredSettings`). Die Kinder sehen nur das gewählte Verfahren;
wechseln lässt es sich nur im Bereich für Lehrkräfte unter „Einstellungen“. Texte, Hilfen, Material und Schema eines
Verfahrens enthalten keine Begriffe des anderen (im Logiktest und im Browsertest geprüft).

## Übungsformen

| Nr | Modus (`modus=`) | Art | Stufen | Profile |
|---|---|---|---|---|
| 1 | `material` Verstehen mit Material | Plättchen je Spalte; Abziehen: wechseln und wegnehmen · Ergänzen: dazulegen und bündeln; das Schema füllt sich mit | 1–3 | alle |
| 2 | `begleitet` Begleitet rechnen | Schema mit Ziffernblock; nach jeder Ergebnisziffer erscheint die Sprechweise der Spalte (mit Vorlese-Knopf) | 1–3, 6 | alle |
| 3 | `selbst` Selbst rechnen | Schema ohne Begleitung; Stufe 5 mit Komma (Geld) | 1–3, 5–7 | alle |
| 4 | `nullen` Nullen in der ersten Zahl | 500 − 237, 703 − 458, Fuchs auch 1000 − 364 | 4 | alle |
| 5 | `probe` Probe mit Plus | Behauptung „a − b = c“; Umkehraddition rechnen, dann entscheiden: stimmt / stimmt nicht | 2–3 | alle |
| 6 | `detektiv` Fehlerdetektiv | fertige Rechnung: unten minus oben · Ziffer nicht vermindert bzw. Übertrag vergessen · (Abziehen, Stufe 4) Null: 10 statt 9 · stimmt | 2–4 | alle |
| 7 | `duell` Differenz-Duell 👥 | Ziffern ziehen und in die eigene Rechnung setzen; wessen Unterschied liegt näher bei 100? | – | alle |
| 8 | `forscher` Zahlenforscher 🦊 | Spiegelzahlen (732 − 237) · Begründe die 99 · Geheimnis der 495 · Finde alle Aufgaben mit gleichem Ergebnis · größte/kleinste Differenz aus sechs Ziffern | 3 | Fuchs |

Stufen (`stufe=`): 1 jede Spalte reicht · 2 eine Spalte reicht nicht · 3 zwei Spalten reichen nicht · 4 Nullen in der ersten Zahl · 5 mit Komma.
Profil F rechnet in den Stufen 1 und 2 mit zweistelligen Zahlen, Fuchs in Stufe 3 mit vierstelligen · 6 bis 10 000 · 7 bis 1 000 000 (W-B6, Klasse 4; Nullen in der ersten Zahl erlaubt, Verfahren nach T16 unverändert).

## Rechenschema (`LA.Scheme`, erweitert)

- `Scheme.sub(a, b)` rechnet spaltenweise; `Scheme.exchange(a, b)` liefert die Wechselzeile des Abziehens,
  `Scheme.carrySub(a, b)` die Überträge des Ergänzens; `Scheme.judgeSub` bestimmt den Fehlertyp.
- Option `exchange: true`: Zeile über der ersten Zahl, je Zelle bis zu zwei Ziffern (10 bis 19); die Ziffer darunter erscheint
  durchgestrichen. Beim Ergänzen wird die vorhandene Übertragszeile `carry: 'unten'` benutzt (eine Ziffer je Zelle).
- Wechselzahlen und Überträge darf das Kind eintragen; gewertet wird das Ergebnis.

## Abnahme B6 (aus der App-Karte)

- Beide Verfahren vollständig und fehlerfrei: Der Logiktest rechnet alle dreistelligen Aufgaben und 60 000 vierstellige
  mit beiden Verfahren gegen eine unabhängige Nachbildung der Handlung (Stellenwert-Vorrat wechseln bzw. Plättchen ergänzen
  und bündeln); mit der Wechselzeile geht jede Spalte auf, der Wert der ersten Zahl bleibt gleich.
- Nie gemischt angezeigt · Verfahrenswechsel nur im Lehrkraftbereich: siehe oben; der Browsertest prüft den ersten Start,
  beide Verfahren und den Wechsel über „Einstellungen“.

## Diagnose

- `KLEIN_VON_GROSS`: in jeder Spalte die kleinere von der größeren Ziffer abgezogen.
- `ENTBUENDELN_VERGESSEN` (Abziehen) / `UEBERTRAG_VERGESSEN` (Ergänzen): Spalte links von einem Wechsel um 1 zu groß.
- `NULL_PROBLEM`: Fehler nur an Nullen der ersten Zahl.
- `PROBE_FALSCH`: Umkehraddition falsch gerechnet oder falsch gedeutet (zusätzlich zur App-Karte).

## Abweichungen und bekannte Grenzen

- Material: Plättchen je Spalte mit Knopf-Schritten (kein Wegziehen mit dem Finger); keine volle Stellenwerttafel.
- „Verstehen mit Material“ und „Begleitet“ gehen bis Stufe 3; Nullen (Wechseln über mehrere Stellen) werden im Schema
  mit Hilfen geübt, nicht mit Material.
- Der Überschlag ist kein eigener Schritt (siehe B5 und B7); die Probe ist eine eigene Übungsform.
- Die Sprechweise wird angezeigt und auf Knopfdruck vorgelesen, nicht automatisch.
- Die Hefte K3-8/K3-9 lagen nicht vor: Schreibweise der Wechselzeile und der Überträge bitte mit den Lösungsheften vergleichen (T16).
- Kern: neue Pflicht-Einstellung (`requiredSettings` im Manifest, `shell.showSetup`) – steht allen Apps offen.
