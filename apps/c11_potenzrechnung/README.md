# C11 Potenzen, Wurzeln und Gleichungen

Datei: `dist/c11_potenzrechnung.html` · Klasse 9–10 · Komponenten: keine (kleiner Formelsatz für Hochzahlen, Brüche und Wurzeln ist Teil der App)

| Nr | Modus (`modus=`) | Art | Selbstdiagnose Kl. 10 |
|---|---|---|---|
| 1 | `regeln` Potenzregeln | als eine Potenz schreiben, a⁵ + a⁵ zusammenfassen | Nr. 3, 4 |
| 2 | `negativ` Negative Exponenten und a⁰ | Wert als ganze Zahl oder Bruch, Minuszeichen | Nr. 5, 6 |
| 3 | `vereinfachen` Terme vereinfachen | ohne negative Exponenten schreiben | Nr. 7 |
| 4 | `zehner` Wissenschaftliche Schreibweise | umwandeln (Stufe 1), rechnen (Stufe 2) | Nr. 8 |
| 5 | `wurzel` Wurzeln und rationale Exponenten | a^(m/n) berechnen; Stufe 2 mit negativem Exponenten und Wurzelgesetzen | Nr. 9, 10 |
| 6 | `gleichung` Potenzgleichungen | alle Lösungen von xⁿ = b; Wurzelwert ≠ Lösungen | Nr. 11, 12 |

Alle Übungen sind Auswahlaufgaben (Lernweg F: 3, sonst 4 Antworten). Die falschen Antworten sind typische Fehler und melden ihren Fehlertyp; `tasks.test.js` rechnet jede Aufgabe nach und stellt sicher, dass kein Ablenker zufällig richtig ist. Als Hilfe erscheint eine Regelkarte.

Diagnose: siehe `errorCodes` in `manifest.json` (z. B. `EXP_MULTIPLIZIERT`, `NEG_EXP_ALS_MINUS`, `SUMME_ALS_PRODUKT`, `NICHT_NORMIERT`, `MINUS_LOESUNG_FEHLT`).
