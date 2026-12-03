# D3 Entdeckerpäckchen, Zahlenketten, Rechenzüge

Datei: `dist/d3_entdeckerpaeckchen.html` · Klassen 1–3 · Komponenten: `cover` (Päckchen, Kette und Zug sind Teil der App)

## Übungsformen

| Nr | Modus (`modus=`) | Art | Stufen | Profile |
|---|---|---|---|---|
| 1 | `fortsetzen` Rechnen und fortsetzen | drei Ergebnisse rechnen und die vierte Aufgabe selbst schreiben | 1–3 | alle |
| 2 | `regel` Regel beschreiben | Lückensatz aus Bausteinen: erste Zahl, zweite Zahl, Ergebnis – größer / kleiner / gleich, um wie viel | 1–3 | alle |
| 3 | `stoerer` Störenfried finden | eine (richtig gerechnete) Aufgabe passt nicht ins Muster: antippen | 1–3 | alle |
| 4 | `wenn` Was passiert, wenn …? | Zahlen einer Aufgabe ändern sich: Was passiert mit dem Ergebnis? · Zahlenkette: Startzahl + 1 | 1–3 | alle |
| 5 | `erfinden` Päckchen erfinden | Regel mit vier Reglern einstellen, sodass das Ergebnis gleich bleibt oder um n wächst/fällt (jede Lösung zählt) | 2–3 | Standard, Fuchs |
| 6 | `kette` Zahlenkette mit Zielzahl | zwei Startzahlen wählen (4 oder 5 Zahlen), sodass die Zielzahl herauskommt | 1–2 | alle |
| 7 | `zug` Rechenzug rückwärts | Ziel und Wagen gegeben: Startzahl finden | 1–3 | alle |
| 8 | `raten` Muster-Raten 👥 | Kind 1 baut ein Päckchen (Editor), Kind 2 sieht zwei Aufgaben und schreibt die dritte; Weitergabe auch als Code | – | alle |
| 9 | `forscher` Muster-Fuchs 🦊 | Finde alle Startzahlen zur Zielzahl · Anzahl der Startpaare · Begründe die Konstanz von Summe/Differenz · größte zweite Startzahl · Schritt des Ergebnisses | 2 | Fuchs |

Stufen (`stufe=`): 1 bis 20 · 2 bis 100 · 3 bis 1000. · 4 bis 10 000 · 5 bis 1 000 000 (beide neu, Kl. 4; glatte Zahlen; Modi `fortsetzen`, `regel`, `stoerer`). Neu für Füchse: `summen` Summen-Forscher (Summe zweier/dreier aufeinanderfolgender Zahlen, Gauß-Summen 1 + … + n mit Plättchentreppe; Verbindung zu D6).

## Päckchen aus Regeln

Jedes Päckchen entsteht aus einer Regel `{ op, a0, b0, da, db }`: Aufgabe i ist `(a0 + i·da) op (b0 + i·db)`.
Drei Arten: Ergebnis bleibt gleich (gegensinnig bei Plus, gleichsinnig bei Minus) · nur eine Zahl ändert sich · beide ändern sich.
Der Lückensatz („Die erste Zahl wird immer um 2 größer. … Das Ergebnis bleibt gleich.“) wird aus derselben Regel gebildet.

## „Was passiert, wenn …?“ (Gruppe D)

Formen 4, 5 und 9: Wirkung vorhersagen, eine Regel mit gewünschter Wirkung bauen, die Konstanz begründen.
Nach der Antwort zeigt Form 4 die neue Aufgabe bzw. die neue Kette.

## Muster-Raten: Editor und Code

- Kind 1 wählt Plus oder Minus und stellt Startzahlen und Schritte ein; das Päckchen rechnet mit.
  „Verdecken und weitergeben“ zeigt Kind 2 die ersten beiden Aufgaben; die dritte trägt es ein.
- Code: `EP-P-12-5-2-m1` = Plus-Päckchen, Start 12 + 5, erste Zahl +2, zweite Zahl −1 (`M` = Minus-Päckchen, `m` = minus).
  Eintippen und „Päckchen laden“; Codes ohne Muster oder außerhalb des Zahlenraums werden abgelehnt.

## Abnahme D3 (aus der App-Karte)

- Muster werden aus Regeln generiert, Lückensätze stimmen mit dem Muster überein: Der Logiktest baut jedes Päckchen
  unabhängig nach und misst jede Aussage des Satzes an den Zahlen (alle Stufen, alle Regelarten).

## Diagnose

- `RECHENFEHLER` · `MUSTER_NICHT_FORTGESETZT` (richtig gerechnet, aber nicht die nächste Aufgabe des Musters).
- `REGEL_RICHTUNG` (Betrag stimmt, größer/kleiner vertauscht) · `REGEL_ERGEBNIS` (Zahlen richtig beschrieben, Ergebnis falsch).
- `KETTE_ZIEL` (Zielzahl verfehlt; die eigene Kette wird gezeigt) · `ZUG_VORWAERTS` (vorwärts statt rückwärts gerechnet).

Die App-Karte nennt für D3 keine Fehlercodes; diese sind aus den Übungsformen abgeleitet.

## Abweichungen und bekannte Grenzen

- Päckchen haben fünf Aufgaben; „Hochhäuser“ gibt es nicht eigens.
- „Muster sichtbar machen“ (Pfeile, Farben) gibt es nicht; die Hilfen nennen die Zahlen, die zu vergleichen sind.
- Der Lückensatz wird über Bausteine (Knöpfe) gefüllt, nicht über Aufklappmenüs.
- Rechenzüge haben zwei oder drei Wagen (plus, minus; Fuchs auch „mal 2“).
- Der Code wird über die Tastatur eingegeben. Heftseiten sind Platzhalter (T16).
