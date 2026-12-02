# A9 Vergleichen und Ordnen

Datei: `dist/a9_vergleichen.html` · Klasse 1 · Komponenten: `towers` (neu), `cover`, `zahlbilder`

## Übungsformen

| Nr | Modus (`modus=`) | Art | Stufen | Profile |
|---|---|---|---|---|
| 1 | `mehr` Wer hat mehr? | zwei Steckwürfeltürme vergleichen: stehend, liegend, für Fuchs liegend und versetzt | 3, 1–2 | alle |
| 2 | `gleich` Gleich viele machen | Würfel aufstecken oder wegnehmen, bis beide Türme gleich hoch sind (jede Lösung zählt) | 1–2 | alle |
| 3 | `zeichen` Zeichen setzen | `<`, `>` oder `=` antippen; F mit kleinen Türmen als Hilfe, Fuchs mit Rechnung (3 + 4 ○ 8); Stufe 3 mit Bildmengen unter den Zahlen, erst nach Freigabe | 3, 1–2 | alle |
| 4 | `paare` Paare bilden | Plättchen zu Paaren legen: gerade oder ungerade? | 1–2 | alle |
| 5 | `ordnung` Wer steht wo? | Warteschlange an der Tür: „Tippe das dritte Kind an“ · „An welcher Stelle steht das rote Kind?“ | 1–2 | alle |
| 6 | `ordnen` Zahlen ordnen | Zahlenkarten der Größe nach antippen (Fuchs auch absteigend) | 1–2 | alle |
| 7 | `duell` Turm-Duell 👥 | beide würfeln und bauen, dann das passende Zeichen setzen; 6 Runden | – | alle |
| 9 | `zuordnen` Linien ziehen | Bilder oben und unten mit Linien verbinden (antippen oder ziehen), Rest wird markiert | 3 | alle |
| 8 | `forscher` Zahlen-Fuchs 🦊 | Summe gerader/ungerader Zahlen (mit Paaren) · Begründe mit Paaren · Finde alle geraden/ungeraden Zahlen · Zahlen zwischen a und b · Finde alle Zahlen für a < □ < b | 2 | Fuchs |

Stufen (`stufe=`): 3 bis 6 mit Bildern (W-A9, Schulanfang, `order: -1`, liest automatisch vor) · 1 bis 10 · 2 bis 20.

## W-A9 Bildmengen bis 6

- „Wer hat mehr?“ fragt in Stufe 3 auch „Wo sind weniger?“; Hilfe 2 verbindet die Bilder mit Linien.
- Modusfreigabe (Manifest `freigabe`): „Zeichen setzen“ Stufe 3 erscheint erst, wenn „Wer hat mehr?“ in Stufe 3 sicher ist (von den letzten 10 Aufgaben mindestens 8 ohne Hilfe). Ein Link mit `modus=zeichen&stufe=3` öffnet die Stufe immer.

## Steckwürfeltürme (`LA.Towers`)

- Türme aus gleich großen Würfeln mit Fünferstruktur (Lücke nach je fünf Würfeln); stehend oder als liegende Reihen.
- Bauen: „+“ steckt einen Würfel auf, „−“ oder Antippen des obersten Würfels nimmt einen weg.

## Relationszeichen

- Die Zeichen sind gezeichnete Kärtchen (140 px) mit 28 px Strichstärke – so sind `<` und `>` sicher zu unterscheiden.
- Einstellung „Krokodilmaul“ (Lehrkraftbereich, Voreinstellung aus): Zähne an der offenen Seite von `<` und `>`.

## Abnahme A9 (aus der App-Karte)

- Relationszeichen gut unterscheidbar (≥ 28 px Strichstärke im Kärtchen): Der Browsertest misst die gezeichnete Strichstärke.

## Diagnose

- `ZEICHEN_RICHTUNG`: `<` und `>` vertauscht (auch: Zahlen falsch herum geordnet).
- `GERADE_UNGERADE`: gerade und ungerade verwechselt.
- `ORDNUNG_KARDINAL`: bei „Tippe das dritte Kind an“ die ersten drei Kinder gewählt.

## Abweichungen und bekannte Grenzen

- Paare entstehen auf Knopfdruck („Paare bilden“), nicht durch Verbinden einzelner Plättchen mit dem Finger.
- Eierkartons kommen nicht eigens vor; die liegenden Türme mit Fünferstruktur übernehmen den Strukturvergleich.
- Die Kinder der Warteschlange unterscheiden sich durch Farbe und Zeichen auf dem Pullover (kein Figurenmaterial).
- Im Turm-Duell würfelt die App (1 bis 6) und zählt richtig gesetzte Zeichen gemeinsam, nicht je Kind.
- Heftseiten sind Platzhalter (T16).
