# C5 Malkreuz und halbschriftliches Multiplizieren und Dividieren

Datei: `dist/c5_malkreuz.html` · Klasse 3 · Komponenten: `cover` (Rechteck, Malkreuz und Notizzettel sind Teil der App)

## Übungsformen

| Nr | Modus (`modus=`) | Art | Stufen | Profile |
|---|---|---|---|---|
| 1 | `rechteck` Rechteck zerlegen | Trennlinie im Rechteck verschieben; das Malkreuz zeigt dieselbe Zerlegung; Produkt eintippen | 2 | alle |
| 2 | `malkreuz` Malkreuz füllen | Teilprodukte und Summe ins Malkreuz eintragen; Stufe 7 als Malkreuz 2 × 2 (ZE · ZE) | 2–3, 7, 8 | alle |
| 3 | `zehner` Mal 10, mal 100 und Zehnerzahlen | `6 · 40` mit Zehner- und Hunderterstangen | 1 | alle |
| 4 | `teilen` Geschickt zerlegen beim Teilen | `84 = _ + _`, `84 : 6 = _ + _ = _` mit Notizzettel | 4, 6, 9 | alle |
| 5 | `notiz` Notizzettel nutzen | Geteiltaufgaben mit dem Notizzettel, in Stufe 5 mit Rest | 4–6, 9 | alle |
| 6 | `kleckse` Klecksaufgaben | ein Feld des Malkreuzes ist verdeckt (Teil, Teilprodukt oder Faktor) | 2–3 | alle |
| 7 | `wettstreit` Zerlegungs-Wettstreit 👥 | beide Kinder zerlegen dieselbe Zahl in Vielfache des Divisors; wer braucht weniger Schritte? | – | alle |
| 8 | `forscher` Zerlege-Forscher 🦊 | Begründe Idas Weg (7 · 49 = 7 · 50 − 7) · rechne wie Ida · Finde alle geschickten Zerlegungen · Anzahl der Zerlegungen · großes Malkreuz (ZE · ZE) | 3 | Fuchs |
| 9 | `bruecke` Malkreuz → schriftlich | Malkreuz 2 × 2 fertig, daneben das schriftliche Verfahren: Teilergebnisse (34 · 20, 34 · 6) und Ergebnis eintragen; gleiche Teilprodukte haben dieselbe Farbe (Verstehensbrücke zu C6) | 7 | alle |

Stufen (`stufe=`): 1 E · Z · 2 E · ZE · 3 E · HZE · 4 ZE : E ohne Rest · 5 mit Rest · 6 HZE : E · 7 ZE · ZE (Malkreuz 2 × 2) · 8 E · TZHE bis 10 000 · 9 TZHE : E bis 10 000 (W-C5, Klasse 4).

## Abnahme C5 (aus der App-Karte)

- Rechteck und Malkreuz bleiben in jedem Zustand konsistent: Beide lesen dieselbe Zerlegung; der Browsertest vergleicht
  Beschriftung des Rechtecks und Kopfzeile des Malkreuzes nach jedem Schritt, auch an den Rändern und nach Hilfe 1.
- Nicht teilbare Zerlegungen beim Teilen werden erkannt und mit einem Hinweis beantwortet, nicht als „falsch“:
  Der Versuch wird nicht gezählt, es erscheint „… lässt sich nicht ohne Rest durch … teilen. Zerlege anders.“;
  in der Auswertung steht `ZERL_UNGESCHICKT` als Beobachtung. Jede teilbare Zerlegung wird angenommen.

## Diagnose

- `TEILPRODUKT_FEHLT`: ein Teil nicht multipliziert (6 · 24 = 6 · 20 + 4) oder nur ein Teilprodukt genannt.
- `NULL_FEHLER`: Null vergessen oder zu viel (6 · 40 = 24).
- `ZERL_UNGESCHICKT`: Zerlegung mit nicht teilbaren Teilen (Beobachtung, siehe oben).
- `REST_ZU_GROSS`: Rest ≥ Divisor.

## Abweichungen und bekannte Grenzen

- Das Rechteck ist ein Flächenmodell mit Zeilenlinien; die Trennlinie wird mit Knöpfen (± 1, ± 10) verschoben, nicht gezogen.
- Division ohne Material (A8-Komponente); der Notizzettel zeigt die Vielfachen 1-, 2-, 5-, 10-, 20-, 50- und 100-mal.
- Beim Zerlegen erscheint der Hinweis erst, wenn alle fünf Lücken gefüllt sind und OK gedrückt wird.
- Wettstreit: beide Kinder spielen gleichzeitig am selben Bildschirm; verglichen wird nur die Zahl der Schritte.
- Heftseiten sind Platzhalter (T16).
