# C3 Einmaleins-Tafel und Blitzrechnen

Datei: `dist/c3_einmaleins.html` · Klassen 2–3 · Komponenten: `multable`, `dotfield`, `cover`

## Übungsformen

| Nr | Modus (`modus=`) | Art | Stufen | Profile |
|---|---|---|---|---|
| 1 | `tafel` Meine Tafel | Sammelbild 10 × 10 aus der Kartei; Antippen zeigt Fach und Punktefeld | – | alle |
| 2 | `blitz` Tägliche Blitzrunde | 10 Malaufgaben aus der Kartei (fällige und niedrige Fächer zuerst) | 1–5 | alle |
| 3 | `reihe` Reihe üben | nur die Reihen der gewählten Stufe, durcheinander | 1–5 | alle |
| 4 | `umkehr` Umkehraufgaben | `42 : 6 = ?` und `? · 7 = 56`; Stufe 6 nur Geteilt | 1–6 | alle |
| 5 | `puzzle` Tafel-Puzzle | Ergebniskarte in die fast leere Tafel setzen (jedes passende Feld zählt, auch die Tauschaufgabe) | 1–5 | alle |
| 6 | `bingo` Bingo 👥 | zwei 3 × 3-Karten, die App ruft Aufgaben | – | alle |
| 7 | `rennen` Einmaleins-Rennen ⏱👥 | geteilter Bildschirm, gleiche Aufgabe, bis 5 Punkte – nur wenn freigeschaltet | – | Standard, Fuchs |
| 8 | `detektiv` Zahlen-Detektiv | alle Felder mit einem Ergebnis in der leeren Tafel antippen | 3–5 | alle |
| 10 | `zehner` Zehnereinmaleins-Blitz | 7 · 80, 60 · 9, 40 · 30, 560 : 70 – eigener Leitner-Kasten (Karten `z:…`) | 7 | alle |
| 11 | `stufen` Stufenzahlen-Blitz | · 10, · 100, · 1000, : 10, : 100, : 1000 – eigener Kasten (Karten `s:…`) | 8 | alle |
| 12 | `zehnertafel` Zehner-Tafel | Sammeltafel 2 · 20 bis 9 · 90, gefärbt nach dem Fach | 7 | alle |
| 9 | `forscher` Tafel-Muster 🦊 | Finde alle geraden Ergebnisse einer Reihe · Begründe die Ziffernsumme der 9er-Reihe · Ziffernsumme · Aufgaben ohne Tauschaufgaben · ungerade Ergebnisse | 5 | Fuchs |

Stufen (`stufe=`), aufbauend wie in den Heften: 1 Reihen 2/5/10 · 2 dazu Quadrataufgaben · 3 dazu 4/8 · 4 dazu 3/6 · 5 dazu 9/7 · 6 Geteilt · 7 Zehnereinmaleins · 8 Stufenzahlen (W-C3, Klasse 4). Die Kästen für Zehnereinmaleins und Stufenzahlen sind getrennt vom kleinen Einmaleins; dessen Fortschritt und Tafel ändern sich dadurch nicht (Abnahme, Logiktest). Neuer Fehlercode `NULLEN_FALSCH`.

## Kartei (Leitner, fünf Fächer)

- Sofort richtig und schneller als die Blitz-Zeit (Voreinstellung 4 s): ein Fach weiter. Richtig, aber langsamer: Karte bleibt.
  Falsch: zurück in Fach 1; dann bietet Hilfe 1 die Ableitung über eine Kernaufgabe am Punktefeld an (wie in C2).
- Wiedervorlage: Fach 1 täglich, Fach 2 nach 2 Tagen, Fach 3 nach 4, Fach 4 nach 8, Fach 5 (sicher) nach 16 Tagen.
- Im F-Profil gibt es standardmäßig keine Zeitgrenze (richtig zählt), und die Antwort wird aus vier Ergebnissen gewählt.
- Tauschaufgaben werden gemeinsam eingeordnet und gefärbt (abschaltbar). Geteilt-Aufgaben haben eigene Karten.
- Die Kartei liegt im Profil des Kindes; die Sammeltafel bleibt zwischen Sitzungen erhalten.
- Lehrkraftbereich → Auswertung: Regeln der Kartei, Karten je Fach, heute fällige Karten, zuletzt nach Fach 1 zurückgefallene Aufgaben.

## Färbung der Tafel

hell = geübt (Fach 1–2) · mittel = kann ich (Fach 3) · kräftig = sicher (Fach 4–5). Gefärbt wird ein Feld erst, wenn die Aufgabe geübt wurde.

## Einstellungen

Blitz-Zeit in Sekunden (2–10) · Zeitgrenze auch im F-Profil · Tauschaufgaben gemeinsam · Einmaleins-Rennen freischalten.

## Diagnose

`REIHE_VERWECHSELT` (Ergebnis der Nachbaraufgabe), `UMKEHR_FALSCH`, `ZAEHLT_REIHE` (Beobachtung bei richtiger Antwort: Die Zeit
übersteigt 1,5 s je Schritt des kleineren Faktors – ein grober Hinweis auf das Aufsagen der Reihe, nicht im F-Profil).
Die Antwortzeit je Aufgabe steht im Protokoll.

## Abnahme C3 (aus der App-Karte)

- Leitner-Logik nachvollziehbar im Lehrkraftbereich: eigener Abschnitt in der Auswertung, im Browsertest geprüft.
- Zeitgrenze im F-Profil standardmäßig aus: Logiktest und Browsertest.
- Sammeltafel bleibt zwischen Sitzungen erhalten: Browsertest mit Neuladen.

## Abweichungen und bekannte Grenzen

- Keine Sprachantwort (Spracherkennung ist in den Zielbrowsern ohne Netz nicht zuverlässig verfügbar).
- „Auswahl aus 4“ hängt am F-Profil, nicht am Fach der Karte.
- Tafel-Puzzle setzt je Aufgabe ein Ergebnis; Bingo ruft jede Aufgabe einmal und prüft die Felder selbst.
- Das Rennen wird über die Einstellung freigeschaltet; die Kachel ist für Standard und Fuchs immer sichtbar und zeigt ohne Freischaltung einen Hinweis.
- `ZAEHLT_REIHE` ist eine Faustregel aus einer einzelnen Antwortzeit, kein Verlauf über mehrere Aufgaben.
