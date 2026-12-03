# D5 Gleich-Werkstatt (Gleichheitszeichen und Waage)

Datei: `dist/d5_gleich_werkstatt.html` · Klasse 1–4 · Komponenten: `cover`, `balance` (für Stufe 6) · Spezifikation: LERNAPPS_ERWEITERUNG.md, X4 D5

## Übungsformen

| Nr | Modus (`modus=`) | Art | Stufen | Profile |
|---|---|---|---|---|
| 1 | `waage` Bring die Waage ins Gleichgewicht | Plättchen links/rechts dazulegen, Gleichung/Ungleichung live | 1, 3 | alle |
| 2 | `waagegleichung` Waage und Gleichung | passende Gleichung wählen | 1, 2, 3 | alle |
| 3 | `stimmt` Stimmt das? | wahr/falsch (Ergebnis links, 8 = 8, „ergibt“-Kette) | 2, 3, 6 | alle |
| 4 | `platzhalter` Platzhalter überall | Lücke an jeder Stelle; bei der „ergibt“-Antwort kippt die Waage (Erklärung) | 2, 3, 6 | alle |
| 5 | `ketten` Gleich-Ketten | alle Karten mit demselben Wert | 2, 3 | alle |
| 6 | `symbol` Symbolrätsel | ein Symbol (Stufe 4), zwei Symbole (Stufe 5); eindeutig (im Generator geprüft) | 4, 5 | alle |
| 6b | `gewichte` Gleichungs-Waage mit Gewichten | ? + 200 g = 500 g (Komponente `balance` aus E5) | 6 | alle |
| 7 | `duell` Waagen-Duell 👥 | abwechselnd 1–3 Plättchen, wer das Gleichgewicht schafft, punktet | – | alle |
| 8 | `forscher` Gleich-Forscher 🦊 | Bens Kette, Anzahl der Lösungen, Begründung | 3 | Fuchs |

Stufen (`stufe=`): 1 Waage mit Plättchen bis 10 (Kl. 1, liest vor) · 2 Gleichungen bis 10 · 3 bis 20 · 4 Symbolrätsel mit einem Symbol · 5 mit zwei Symbolen · 6 Klasse 3/4 bis 1000, Gleichungs-Waagen mit Gewichten.

## Diagnose

`GLEICH_ERGIBT` („=“ als „ergibt“: bei 3 + 5 = __ + 4 die 8; auch beim Wählen der Gleichung und bei „Stimmt das?“), `GLEICH_KETTE` (3 + 4 = 7 + 2 = 9), `WAAGE_SEITE` (auf die schwerere Seite gelegt), `SYMBOL_FALSCH`.

## Abnahme D5

- `GLEICH_ERGIBT` wird zuverlässig erkannt (Logiktest über 3000 Platzhalter-Aufgaben) und sofort mit der Waage erklärt (Browsertest).
- Symbolrätsel sind eindeutig lösbar (Prüfung durch Probieren aller Werte im Generator und im Test).

## Abweichungen und bekannte Grenzen

- Symbole sind Emojis (keine neuen Bilder Q3); Plättchen werden angetippt, nicht gezogen.
- Gleich-Ketten werden durch Auswahl gebildet, nicht durch Aneinanderlegen.
- Heftseiten sind Platzhalter (T16).
