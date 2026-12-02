# B7 Rechendetektiv und Überschlag

Datei: `dist/b7_rechendetektiv.html` · Klassen 2–4 · Komponenten: `calculator` (Q9), `scheme`, `cover`

## Übungsformen

| Nr | Modus (`modus=`) | Art | Stufen | Profile |
|---|---|---|---|---|
| 1 | `stimmt` Stimmt das? | Detektivakte mit Rechenweg und behauptetem Ergebnis: ja oder nein | 1–4 | alle |
| 2 | `antippen` Fehler antippen | die Zeile (oder im Schema die Spalte bzw. die verschobene Zahl) antippen, in der der Fehler passiert | 1–4 | alle |
| 3 | `warum` Warum falsch? | Grund aus drei Bausteinen wählen und das richtige Ergebnis eintippen | 1–4 | alle |
| 4 | `schnell` Überschlags-Schnellcheck ⏱ | „Kann das stimmen?“ ja/nein; wer in 12 Sekunden richtig antwortet, bekommt „Blitzschnell!“ (keine Strafe bei Zeitablauf) | 1–2 | S, Fuchs |
| 5 | `ueberschlag` Überschlag rechnen | beide Zahlen runden (Zehner bzw. Hunderter) und rechnen | 1–2 | alle |
| 6 | `fallen` Fallen stellen 👥 | Kind A tippt absichtlich ein falsches Ergebnis; die App erkennt den typischen Fehler, Kind B wählt den Grund | – | alle |
| 7 | `forscher` Fehler-Fuchs 🦊 | Fehler vorhersagen („Welches Ergebnis schreibt das Kind hin?“) · Begründe den Fehler · Finde alle falschen Rechnungen · derselbe Fehler in einer anderen Rechnung · Finde alle Ergebnisse, die nicht stimmen können | 2 | Fuchs |
| 8 | `rechner` Rechner oder Kopf? | Aufgaben sortieren (im Kopf · halbschriftlich · schriftlich · Rechner) · Rechnerergebnis mit Überschlag prüfen (Tippfehler-Fallen: Ziffer vergessen, Ziffer doppelt, falsche Rechenart) · mit dem Rechner (Q9) rechnen | 5 | alle |

Stufen (`stufe=`): 1 bis 100, in Schritten gerechnet · 2 bis 1000, in Schritten gerechnet · 3 schriftlich plus und minus · 4 Mal und Geteilt · 5 Klasse 4: Rechner oder Kopf? (bis 1 000 000). Überschlag: jede Zahl auf ihre höchste Stelle, genau in der Mitte aufrunden (wie A12). Neuer Fehlercode `RECHNER_UNGEPRUEFT`: falsches Rechnerergebnis ohne Prüfung übernommen.

## Fehlermodelle

Falsche Ergebnisse sind nie Zufallszahlen. Sie entstehen aus Rechenmodellen typischer Fehler; jede Aufgabe passt zu genau einem Modell:

| Baustein | Beispiel | Stufen |
|---|---|---|
| Zehner vergessen | 47 + 38 = 75 (7 + 8 = 5) · 72 − 38 = 44 · 4 · 23 = 82 | 1, 2, 4 |
| Stelle verschoben | 47 + 38 = 715 · schriftlich 345 + 27 = 615 (27 steht eine Stelle zu weit links) | 1, 3 |
| Falsch herum abgezogen | 72 − 38 = 46 (8 − 2) · schriftlich 523 − 178 = 455 | 1, 2, 3 |
| Übertrag vergessen | schriftlich 345 + 287 = 522 | 3 |
| Null vergessen | 6 · 40 = 24 · 84 : 4 = 3 | 4 |
| Nur einen Teil gerechnet | 4 · 23 = 83 · 84 : 4 = 20 | 4 |

In den Stufen 1, 2 und 4 zeigt die Detektivakte den Rechenweg in Zeilen; nur die Fehlerzeile ist falsch, die Folgezeilen sind
mit dem falschen Zwischenergebnis richtig weitergerechnet. In Stufe 3 zeigt sie die schriftliche Rechnung im Rechenschema.

## Diagnose

- **Erkennungsquote je Fehlertyp:** Übersieht oder verwechselt ein Kind einen Fehler, wird der Code des Fehlertyps gespeichert:
  `F_ZEHNER`, `F_UEBERTRAG`, `F_HERUM`, `F_STELLE`, `F_NULL`, `F_TEIL`; `F_RICHTIG`, wenn eine richtige Rechnung für falsch
  gehalten wird. Die Auswertung im Lehrkraftbereich zeigt damit, welche Fehlermuster das Kind noch nicht erkennt.
- `PLAUSIBEL_FALSCH`: beim Schnellcheck ein unmögliches Ergebnis nicht erkannt oder ein mögliches verworfen.
- `UEBERSCHLAG_RUNDUNG`: beim Überschlag in die falsche Richtung gerundet (zum Beispiel immer abgerundet).

## Abweichungen und bekannte Grenzen

- Rechenwege am Rechenstrich werden nicht gezeichnet; halbschriftliche Wege stehen als Zeilen.
- Die „Lupe“ ist das Antippen der Zeile oder Spalte; im Schema gelten alle Spalten mit falscher Ziffer als richtig getippt.
- „Warum falsch?“ prüft Grund und verbessertes Ergebnis in einem Schritt.
- „Fallen stellen“ erkennt nur die drei Fehlermuster der Stufe 1; alles andere gilt als „ein anderer Fehler“.
- Der Fehler-Fuchs wählt aus Erklärungen; frei geschriebene Erklärungen kann die App nicht prüfen.
- Die App-Karte nennt außer `UEBERSCHLAG_RUNDUNG` keine Codes; die `F_…`-Codes setzen „misst Erkennungsquote je Fehlertyp“ um.
- Heftseiten sind Platzhalter (T16).
