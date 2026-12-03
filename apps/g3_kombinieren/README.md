# G3 Kombinier-Werkstatt

Datei: `dist/g3_kombinieren.html` · Klassen 2–3 · Komponenten: `combi` (neu), `cover`

## Übungsformen

| Nr | Modus (`modus=`) | Art | Stufen | Profile |
|---|---|---|---|---|
| 1 | `finde` Finde alle | Möglichkeiten zusammenstellen; jede neue wandert in die Sammlung, Doppelte: „Hast du schon.“ | 1–3 | alle |
| 2 | `ordne` Ordne und ergänze | Tabelle oder Baum zeigt die Ordnung mit Lücken; fehlende Möglichkeiten ergänzen | 2–3 | alle |
| 3 | `wieviele` Wie viele sind es? | Anzahl bestimmen, ohne alle zu legen | 2–3 | alle |
| 4 | `reihenfolge` Waffel oder Becher? | gleich oder verschieden? · alle Eis in der Waffel (mit Reihenfolge) oder im Becher (ohne) finden | 3 | alle |
| 5 | `duell` Wer findet mehr? 👥 | abwechselnd eine neue Möglichkeit; Doppelte geben keinen Punkt | – | alle |
| 6 | `forscher` Kombinier-Fuchs 🦊 | Begründe „ein neues T-Shirt kommt dazu“ · neue Anzahl · Finde alle fehlenden · rückwärts (Anzahl Hosen) · Türme zählen | 3 | Fuchs |

Stufen (`stufe=`): 1 Kleidung und Türme mit wenigen Möglichkeiten · 2 Tabelle und Baum · 3 Reihenfolge und Rechnen. · 4 große Anzahlen (neu, Kl. 4). Neu: `grosszahl` Produktregel mit drei Ebenen (Baumdiagramm als Hilfe), Zahlenschloss mit/ohne Wiederholung, Händeschütteln (ohne Reihenfolge) und Siegerpodest (mit Reihenfolge); neue Fehlercodes `EBENE_VERGESSEN`, `WIEDERHOLUNG`.
Kontexte: Ankleidepuppe (T-Shirt × Hose, in Stufe 3 auch Mütze), Türme aus Farbwürfeln, Zahlen aus Ziffernkarten, Eis in Waffel und Becher.

## Kombinier-Baukasten (`LA.Combi`)

- Zwei Aufgabentypen: `produkt` (je Platz eine Auswahl) und `folge` (k aus n, mit oder ohne Wiederholung, mit oder ohne Reihenfolge).
- `all` zählt alle Möglichkeiten in systematischer Reihenfolge auf; `key` bildet die Normalform (ohne Reihenfolge sortiert).
- Bauplatz, Sammlung mit Zähler, Ordnungshilfen „Tabelle“ (bei zwei Plätzen) und „Baum“ (nach dem ersten Teil geordnet).

## Abnahme G3 (aus der App-Karte)

- **Vollständigkeits- und Doppeltprüfung algorithmisch:** Lösungen entstehen durch Aufzählen (`LA.Combi.all`), nie aus Listen.
  Der Logiktest vergleicht die Anzahlen für alle Fälle bis n = 5, k = 3 mit den Zählformeln (Produkt, Fakultäten, Binomialzahlen).
- **Gleichheit mit/ohne Reihenfolge korrekt:** In der Waffel sind „Vanille–Schoko“ und „Schoko–Vanille“ verschieden, im Becher gleich
  (Logiktest); der Browsertest legt im Becher die umgekehrte Reihenfolge und erhält „Hast du schon. Hier ist die Reihenfolge egal.“

## Diagnose

Die App-Karte nennt keine Fehlercodes; abgeleitet sind:

- `SUMME_STATT_PRODUKT`: Anzahlen zusammengezählt statt kombiniert (3 + 4 statt 3 · 4; „nur 1 mehr“ bei einem neuen Teil).
- `REIHENFOLGE`: Reihenfolge gezählt, wo sie egal ist, oder umgekehrt.

## Abweichungen und bekannte Grenzen

- Die Ordnungshilfe „Baum“ ist eine nach dem ersten Teil gegliederte Liste, kein gezeichnetes Baumdiagramm mit Ästen über alle Stufen.
- „Ordne deine Lösungen“ ist als Ergänzen in einer vorgegebenen Ordnung umgesetzt; eigenes Umsortieren der Sammlung gibt es nicht.
- Gefundene Möglichkeiten lassen sich nicht wieder aus der Sammlung nehmen (es können nur gültige, neue hineinkommen).
- Heftseiten sind Platzhalter (T16).
