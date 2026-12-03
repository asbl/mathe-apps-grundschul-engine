# D1 Zahlenmauern

Datei: `dist/d1_zahlenmauern.html` · Klassen 1–3 · Komponenten: `cover` (die Mauer ist Teil der App)

## Übungsformen

| Nr | Modus (`modus=`) | Art | Stufen | Profile |
|---|---|---|---|---|
| 1 | `hoch` Von unten nach oben | Grundsteine gegeben, alle Steine darüber eintragen; Stufe 5 mit Minus-Regel (Unterschied) | 1–5 | alle |
| 2 | `luecken` Lücken überall | Lücken auch in der unteren Reihe (Ergänzen nötig); eindeutig lösbar | 1–4 | alle |
| 3 | `wenn` Was passiert, wenn …? | ein Grundstein wird größer: Veränderung des Decksteins vorhersagen, dann zeigt die Mauer die farbige Spur | 1–4 | alle |
| 4 | `ziel` Zielzahl | Grundsteine so wählen, dass der Deckstein stimmt (viele Lösungen, jede zählt) | 1–3 | alle |
| 5 | `alle` Alle Lösungen | Deckstein und drei erlaubte Zahlen: alle Mauern finden und merken | 1–2 | Standard, Fuchs |
| 6 | `bauer` Mauerbauer 👥 | Kind 1 trägt Steine ein und gibt weiter (auch als Code), Kind 2 baut fertig | – | alle |
| 7 | `forscher` Zählzahlen 🦊 | Deckstein ohne Bauen (1-2-1, 1-3-3-1) · Begründe „Mittelstein zählt doppelt“ · Finde alle Mauern mit geradem Deckstein · Wachstum in der Vierer-Mauer | 3 | Fuchs |

Stufen (`stufe=`): 1 Dreier-Mauer bis 20 · 2 bis 100 · 3 Vierer-Mauer bis 100 · 4 bis 1000 · 5 Minus-Regel. · 6 Vierer-Mauer bis 10 000 · 7 Dreier-Mauer bis 1 000 000 (beide neu, Kl. 4; glatte Grundsteine, damit Kopfrechnen möglich bleibt) · 8 Mauern mit Plättchen bis 10 (W-D1 Stufe 0, Kl. 1, steht vorne, liest vor). Neue Stufen: `hoch` 6–8, `luecken` und `wenn` 6–7.

## „Was passiert, wenn …?“ (Gruppe D)

Die Ebene „Was passiert, wenn …? Warum?“ steckt in den Formen 3, 4, 5 und 7: Veränderung vorhersagen, Zielzahl treffen,
alle Lösungen suchen, Zählzahlen begründen. Bei „Zielzahl“ rechnet die Mauer nach jeder Antwort mit den Grundsteinen
des Kindes nach oben und zeigt, was herauskommt.

## Mauerbauer: Editor und Code

- Kind 1 tippt Steine an und trägt Zahlen ein (mindestens zwei, nicht alle). „Weitergeben“ prüft, ob sich die Mauer fertig
  bauen lässt; sonst erscheint ein Hinweis. Danach sind die Steine fest, Kind 2 füllt den Rest, „Prüfen“ kontrolliert.
- Code zum Weitergeben an ein anderes Gerät: `ZM-3-12-5-8` – Dreier-Mauer, Steine von unten nach oben
  (drei Grundsteine, zwei Steine der zweiten Reihe, Deckstein), `x` für leere Steine, leere Steine am Ende entfallen.
  Beispiel: `ZM-3-x-4-x-12-x-20`. Der Code wird in das Feld getippt und mit „Mauer laden“ geöffnet.

## Abnahme D1 (aus der App-Karte)

- Lösbarkeitsprüfung für Lückenmauern: Die gegebenen Steine legen die Mauer eindeutig fest (Rangprüfung im Generator;
  im Logiktest zusätzlich durch Probieren aller Mauern bestätigt). Bewusst mehrdeutig ist nur „Zielzahl“ –
  im Auftrag steht „Es gibt viele Lösungen“.
- Zahlenraumgrenze für alle Steine: Logiktest über alle Stufen und Profile, auch für die veränderte Mauer in Form 3.

## Diagnose

- `ADD_FEHLER`: Stein ist nicht die Summe der Steine darunter; Mittelstein nur einfach gezählt.
- `ERGAENZ_FEHLER`: Lücke in der unteren Reihe falsch.
- `RICHTUNG`: addiert statt ergänzt (Lückenmauer) bzw. addiert statt Unterschied (Minus-Mauer) und umgekehrt.

## Abweichungen und bekannte Grenzen

- Mauern mit 3 oder 4 Grundsteinen, keine Fünfer-Mauern; Mauerbauer und „Alle Lösungen“ nur mit Dreier-Mauern.
- Steine werden nicht eingefärbt; die farbige Spur erscheint als Hilfe und nach der Antwort, nicht als frei bedienbarer Knopf.
- „Alle Lösungen“ hat je Aufgabe zwei bis vier Mauern (gespiegelte Mauern zählen einzeln).
- Der Code wird über die Tastatur eingegeben.
- Heftseiten sind Platzhalter (T16).
