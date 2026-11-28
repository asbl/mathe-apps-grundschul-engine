# B1 Zehnerübergang („Erst bis 10“)

Datei: `dist/b1_zehneruebergang.html` · Klassen 1–2 · Komponenten: `tokenfield`, `abacus`, `numberline`, `cover`

## Übungsformen

| Nr | Modus (`modus=`) | Art | Stufen | Profile |
|---|---|---|---|---|
| 1 | `zeig` Zeig es mir | am Material handeln (Zwanzigerfeld, Rechenrahmen oder Zahlenreihe); das Schrittprotokoll schreibt mit, die App kommentiert | 2, 4 | alle |
| 2 | `zerlege` Zerlege richtig | Stufe 1: `7 + _ = 10`; sonst nur den Zerlegungsbaum füllen | 1, 3, 4 | alle |
| 3 | `schritt` Schritt für Schritt | Baum + Teilschritte; Stufe 2 mit vorgegebener Zerlegung; Fuchs ab Stufe 5 teils nur das Ergebnis | 2–6 | alle |
| 4 | `augenzu` Augen zu | Material verdeckt: Halt und Ergebnis ansagen; Hilfe 1 zeigt das Material kurz | 3–5 | alle |
| 5 | `wie` Wie rechnest du? | eigener Weg in ein oder zwei Zeilen `_ ○ _ = _`, Rechenzeichen umschaltbar | 3–5 | alle |
| 6 | `kette` Ableiten-Kette | drei Aufgaben, die zweite Zahl wächst um 1 | 3, 4 | alle |
| 7 | `bruecke` Brücke bauen ⏱ | der richtige Zerlegungsstein führt die Eule zum Zehner | 1, 3, 4 | Standard, Fuchs |
| 8 | `forscher` Strategie-Vergleich 🦊 | Finde alle passenden Wege · Begründe den geschickten Weg · Finde alle Aufgaben über die 10 · Verdoppeln · gegensinnig verändern | 5 | Fuchs |

Stufen (`stufe=`): 1 Ergänzen zur 10 · 2 Plus, Zerlegung vorgegeben · 3 Plus, selbst zerlegen · 4 Minus · 5 gemischt ·
6 bis 100 über den Zehner (z. B. 47 + 8 = 47 + 3 + 5).

## Material und Protokoll

- Das Schrittprotokoll wird allein aus dem Stand am Material berechnet und ist deshalb immer synchron:
  bis zum Zehner eine Zeile (`8 + 2 = 10`), danach die zweite (`10 + 3 = 13`). Nimmt das Kind etwas zurück, ändert sich das Protokoll mit.
- Minus im Zwanzigerfeld: Plättchen antippen streicht sie durch.
- Das gewählte Material bleibt für die folgenden Aufgaben; die Voreinstellung setzt die Lehrkraft.

## Rechenwege (Form 5)

Ein Weg zählt, wenn jede Zeile stimmt, die zweite Zeile mit dem Ergebnis der ersten beginnt, der Start eine der beiden Zahlen ist und
die Schritte zusammen die andere Zahl ergeben. Damit werden „über die 10“, Verdoppeln (7 + 7 + 1, 8 + 8 − 1), Nachbaraufgaben
(7 + 10 − 2) und das auswendig gewusste Ergebnis gleichwertig anerkannt. Die erkannte Strategie steht im Lob und als Beobachtung
im Protokoll (`WEG_ZEHN`, `WEG_DOPPEL`, `WEG_DIREKT`, `WEG_ANDERS`).

## Einstellung

Material: Zwanzigerfeld (Voreinstellung), Rechenrahmen oder Zahlenreihe.

## Diagnose

`ZERL_FALSCH`, `ZEHNERFREUND`, `ZWISCHEN_10`, `ERG±1`, `MINUS_RICHTUNG`.

## Abnahme B1 (aus der App-Karte)

- Jede korrekte Strategie in Form 5 wird erkannt: 7 + 8 über 10, als 7 + 7 + 1 und als 8 + 8 − 1 – als Logiktest und im Browsertest.
- Material und Protokoll synchron: im Browsertest für alle drei Materialien geprüft, auch nach einem Plättchen zu viel.

## Abweichungen und bekannte Grenzen

- In Form 5 wählt das Kind die Strategie nicht vorab aus einer Liste; die App erkennt sie am notierten Weg.
- „Aufgaben selbst erfinden“ (Forscher) ist als „Finde alle Aufgaben über die 10“ umgesetzt.
- Brücke bauen hat keine sichtbare Uhr; es gilt als Zeitspiel nur im Sinne der Profil-Regel (nicht im F-Profil).
- Material gibt es bis 20; Stufe 6 (bis 100) läuft ohne Material auf dem Rechenblatt.
- Wege mit mehr als zwei Zeilen lassen sich in Form 5 nicht notieren.
