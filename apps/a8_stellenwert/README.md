# A8 Stellenwertmaterial und Stellentafel

Datei: `dist/a8_stellenwert.html` · Klassen 1–4 · Komponenten: `placevalue`, `cover`

## Übungsformen

| Nr | Modus (`modus=`) | Art | Stufen | Profile |
|---|---|---|---|---|
| 1 | `frei` Legen und Schreiben | Werkzeug: Material legen → Schreibweise (`1 H 3 Z 5 E = 135`), Zahlwort, Stellentafel; Aufräumen, Leeren; Stufe 5 mit Tausenderwürfeln, 6 und 7 nur Stellentafel (7: mit Spalte M) | 1–3, 5–7 | alle |
| 2 | `buendeln` Bündel-Werkstatt | ungebündelte Menge (z. B. 3 Z 17 E) → bündeln → Zahl eintippen; Stufe 4 auch: Einer wegnehmen mit Wechseln | 1–4 | alle |
| 3 | `material` Zahl in Material | Zahl oder Zahlwort mit möglichst wenig Teilen legen (F: nur Zahl); Stufe 5 mit Tausenderwürfeln, 6–7 Plättchen | 1–7 | alle |
| 4 | `geheim` Geheimschrift | `4H 2E` oder `2E 4H` → 402; Stellentafel erscheint erst als Hilfe; Stufen 5–7 bis HT (`4ZT 5H` → 40 500) | 2–7 | alle |
| 5 | `arten` Verschiedene Darstellungen | eine Zahl auf drei Arten legen, jede Art mit „Merken“ festhalten | 2, 3 | alle |
| 6 | `verschieben` Plättchen verschieben | Plättchen in der Stellentafel in eine andere Spalte ziehen, neue Zahl eintippen | 2, 3, 5–7 | alle |
| 7 | `mal10` Mal 10 und durch 10 | Knopf lässt jedes Teil eine Stelle rücken, Ergebnis eintippen | 3 | alle |
| 8 | `laden` Tausch-Laden 👥 | zwei Würfel, Einer nehmen, bei 10 tauschen, bis 100 (Stufe 3: Zehner sammeln bis 1000) | 2, 3 | alle |
| 10 | `stufen` Stufenzahlen | · 10, · 100, · 1000 und : 10, : 100, : 1000: alle Plättchen rücken 1 bis 3 Spalten; „Ansage“: vorher sagen, wohin (P3) · „Ergebnis“: Knopf verschiebt, Zahl eintippen | 5–7 | alle |
| 9 | `forscher` Plättchen-Forscher 🦊 | größte Zahl · kleinste Zahl · Wie viele Zahlen? · Begründe das Verschieben · Finde alle Zahlen mit k Plättchen; Stufe 7: Plättchen-Zahlen bis zur Million (Wie viele Zahlen von 100 000 bis 199 999 mit 3 Plättchen?) | 3, 7 | Fuchs |

Stufen (`stufe=`): 1 bis 20 (Z, E) · 2 bis 100 · 3 bis 1000 (H, Z, E) · 4 Nullstellen und Entbündeln · 5 bis 10 000 (T) · 6 bis 100 000 (ZT) · 7 bis 1 000 000 (HT; im Werkzeug auch M).

## W-A8 Große Stellentafeln

- `LA.PlaceValue` kennt jetzt die Varianten `THZE`, `ZT`, `HT` und `M` (bisher `ZE`, `HZE` – unverändert). Ab ZT gibt es kein Material mehr, nur Plättchen; der Hinweis „10 Tausenderwürfel passen nicht mehr auf den Tisch …“ erklärt das.
- Tausenderwürfel werden schräg als 3D-Würfel gezeichnet (Vorderseite 10 × 10).
- `PlaceValue.shifted(state, n, places)` und der Animationsschritt `{ shift: n }` verschieben alle Plättchen um n Spalten (Stufenzahlen).
- Abnahme: 7 Spalten auf 1024 × 768 je mindestens 48 px breit, Knöpfe mindestens 48 px (Browsertest misst).
- Große Zahlen erscheinen nach Q1 mit schmalem Leerzeichen (40 500); Fehlercodes wie bisher (`NULL_FEHLT` auch für 40 500 → 4 500, `STELLE_VERTAUSCHT`).

## Das Material

- Würfel, Stangen und Platten haben denselben Maßstab: Eine Stange ist so lang wie 10 Würfel und zeigt 10 Würfel, eine Platte zeigt 10 × 10.
- Die Stellentafel neben dem Material zeigt immer denselben Zustand als Plättchen (Fünferreihen).
- „+“ und „−“ in der Kopfzeile legen ein Teil dazu oder nehmen eines weg; auch das Antippen des Feldes legt ein Teil.
- „Bündeln“ wird möglich und leuchtet, sobald 10 Teile in einer Spalte liegen; „Wechseln“ tauscht ein Teil in 10 kleinere.
  Beide Animationen dauern rund 0,7 s. „Aufräumen“ bündelt, bis höchstens 9 Teile je Spalte liegen.
- Obergrenzen: 30 Einer, 30 Zehner, 10 Hunderter.

## Einstellung

Stellenwertfarben H / Z / E: grün / rot / blau (Voreinstellung), blau / rot / grün, gelb / rot / blau oder einfarbig grau.

## Diagnose

`NULL_FEHLT` (402 → 42), `STELLE_VERTAUSCHT`, `NICHT_GEBUENDELT` (3 Z 17 E → 317), `ZAEHLT_WUERFEL`, dazu `Z±1` und `Z±10`.
`NICHT_GEBUENDELT` und `ZAEHLT_WUERFEL` werden auch als Beobachtung notiert, wenn die Antwort stimmt (Zahl richtig, aber nicht
gebündelt bzw. alles mit einzelnen Würfeln gelegt). Das Kind bekommt dann einen Tipp statt einer Fehlermeldung.

## Abnahme A8 (aus der App-Karte)

- Bündel-Animation unter 1 s: im Browsertest gemessen.
- Synchronität beider Ansichten: nach Legen, Bündeln, Wechseln und Aufräumen im Browsertest verglichen.
- Höchstens 9 Teile je Spalte nach „Aufräumen“: als Logiktest und im Browsertest geprüft.

## Abweichungen von der App-Karte

- Bündeln und Entbündeln laufen über die Knöpfe „Bündeln“ und „Wechseln“ je Stellenwert, nicht über Lasso bzw. Antippen einer
  Stange mit Rückfrage. Die Knöpfe sind groß genug für kleine Finger und per Tastatur bedienbar.
- Bis 100 (Stufen 1 und 2) bleiben 10 Zehner als Zehner liegen; der Hunderter kommt erst ab Stufe 3.

## Bekannte Grenzen

- Die Forscherfrage aus der Karte („Vielfaches von 9“) ist als Auswahl-Begründung umgesetzt (9, 90 oder 99 mehr), nicht als freier Text.
- Tausch-Laden und Legen und Schreiben werden nicht protokolliert.
- Stufe 4 der Bündel-Werkstatt nimmt nur Einer weg (ein Wechsel Zehner → Einer), kein Wechsel über zwei Stellen.
