# E5 Balkenwaage

Datei: `dist/e5_waage.html` · Klassen 2–3 · Komponenten: `balance` (neu), `cover`

## Übungsformen

| Nr | Modus (`modus=`) | Art | Stufen | Profile |
|---|---|---|---|---|
| 1 | `schwerer` Schwerer oder leichter? | zwei Gegenstände; F liest die Waage ab, S und Fuchs sagen erst voraus (Waage festgehalten) | 1 | alle |
| 2 | `gleichgewicht` Ins Gleichgewicht bringen | Paket mit aufgedrucktem Gewicht, rechts Gewichtsstücke auflegen | 1–2 | alle |
| 3 | `bestimmen` Gewicht bestimmen | Gegenstand auswiegen und das Gewicht in Gramm eintragen | 1–2 | alle |
| 4 | `einheit` g oder kg? | passende Einheit wählen · kg ↔ g umwandeln, auch „1 kg 50 g = ? g“ | 2 | alle |
| 5 | `ergaenzen` Ergänzen zu 1 kg | links 1 kg, rechts ein Paket; fehlendes Gewicht eintragen (Stücke dürfen aufgelegt werden) | 2 | alle |
| 6 | `raetsel` Waagen-Rätsel 👥 | Kind 1 legt verdeckt einen Gegenstand auf, Kind 2 wiegt und findet ihn | – | alle |
| 7 | `forscher` Waagen-Fuchs 🦊 | Gleichungswaage · Finde alle Gewichte eines Stückesatzes · Welcher Satz wiegt 1–15 g (1–7 g)? · Begründe „groß heißt nicht schwer“ · möglichst wenige Stücke | 2 | Fuchs |

| 8 | `tonne` Tonne, Kilogramm, Gramm | g, kg oder t wählen; t ↔ kg, kg ↔ g mit Komma (Erweiterung 1.1, W-E5) | 3 | alle |

Stufen (`stufe=`): 1 Vergleichen und Gramm bis 100 g · 2 Gramm und Kilogramm. · 3 Tonnen und Kommazahlen (neu, Kl. 4).

Die Gleichungs-Waage wird in die neue App D5 ausgelagert (Verknüpfung folgt mit D5); der bestehende Fuchs-Modus bleibt erhalten.

## Waage (`LA.Balance`)

- Alle Gewichte sind ganze Gramm. Gewichtsstücke 1 g bis 1 kg kommen über Knöpfe auf die Schale; „Zurück“ und „Alles weg“ nehmen sie herunter.
- Neigung: proportional zur Differenz (gemessen an der leichteren Seite), begrenzt auf 13°; schon 1 g Unterschied ist sichtbar (mindestens 1,5°).
- „Festgehalten“: Die Waage bleibt gerade, bis die App sie loslässt (Vorhersage vor dem Ablesen).
- 18 Alltagsgegenstände mit hinterlegtem Gewicht und Größe; große leichte (Ballon, Watte, Kissen, Ball) und kleine schwere (Stein, Kugel, Seife).

## Diagnose

- Neu (W-E5): `KOMMA_FALSCH` (1,5 kg = 15 g oder 1005 g).

- `GROESSE_GEWICHT`: das größere, aber leichtere Ding für schwerer gehalten (vgl. Lehrkrafthinweis K3-33).
- `UMWANDLUNG_NULLEN`: Ergebnis um den Faktor 10, 100 oder 1000 daneben, Zahlen aneinandergehängt (1 kg 50 g = 150 g oder 1500 g), 1 kg als 100 g gerechnet.

## Abweichungen und bekannte Grenzen

- Gewichtsstücke werden über Knöpfe aufgelegt, nicht gezogen; sie liegen immer auf der rechten Schale.
- „Gewicht bestimmen“ variiert das hinterlegte Gewicht eines Gegenstands um höchstens ein Viertel, damit genug verschiedene Aufgaben entstehen.
- In den Gleichungswaagen heißt die Unbekannte immer „Kugel“.
- Die Frage nach den 4 Gewichtsstücken ist eine Auswahl aus vier Sätzen; das Wiegen mit Stücken auf beiden Schalen kommt nicht vor.
- Die App-Karte nennt für E5 keine Abnahmepunkte; geprüft sind Neigung, Rechnen in Gramm und beide Fehlercodes.
- Heftseiten sind Platzhalter (T16).
