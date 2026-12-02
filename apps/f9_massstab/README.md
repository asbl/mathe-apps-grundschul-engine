# F9 Maßstab und Pläne

Datei: `dist/f9_massstab.html` · Klasse 4 · Komponenten: `cover`, `measure` (Q6) · Spezifikation: LERNAPPS_ERWEITERUNG.md, X4 F9

## Übungsformen

| Nr | Modus (`modus=`) | Art | Stufen | Profile |
|---|---|---|---|---|
| 1 | `vergroessern` Vergrößern im Gitter | Original (kleine Kästchen) und Zeichengitter (große Kästchen): Ecken antippen, mit 2 bzw. 3 | 1, 2 | alle |
| 2 | `verkleinern` Verkleinern im Gitter | mit ½ bzw. ⅓ | 1, 2 | alle |
| 3 | `detektiv` Stimmt die Vergrößerung? | richtig · nur eine Richtung · 2 addiert | 2 | alle |
| 4 | `umrechnen` Maßstab umrechnen | Plan ↔ Wirklichkeit mit Maßstabsleiste; Stufe 3: 1 : 10, 1 : 100, 2 : 1; Stufe 4: 1 : 1000 bis 1 : 100 000 (m, km) | 3, 4 | alle |
| 5 | `messen` Wie weit ist es wirklich? | Plan von Waldheim: Lineal (Luftlinie) oder Faden (Weg mit Knicken), Messlinien rasten an Orten und Knicken ein | 5 | alle |
| 6 | `moebel` Möbel im Maßstab | richtig gezeichnetes Möbelstück für den Plan 1 : 50 / 1 : 100 wählen | 5 | S, Fuchs |
| 7 | `schatzkarte` Schatzkarte 👥 | Kind A versteckt und beschreibt den Weg (Richtung, Meter nach Maßstab), Kind B sucht | – | alle |
| 8 | `forscher` Maßstab-Forscher 🦊 | Fläche bei k-facher Seitenlänge (k²) · Papierfalten bis 1 m, 10 m, 100 m, Kölner Dom | 4 | Fuchs |

Stufen (`stufe=`): 1 Vergrößern/Verkleinern mit 2 · 2 mit 3, ½ · 3 Maßstab 1 : 10/100 · 4 1 : 1000 bis 1 : 100 000 · 5 Pläne.

## Prüfung der Zeichnungen

Gezeichnete Vielecke gelten als gleich, wenn sie bis auf Verschiebung, Startecke und Umlaufsinn übereinstimmen; Zwischenpunkte auf geraden Kanten werden ignoriert (`samePoly`).

## Diagnose

`NUR_EINE_RICHTUNG` (Vergrößern, Detektiv, Möbel, Fläche nur k-fach), `ADDIERT_STATT_MULT` (Breite und Höhe + 2), `MASSSTAB_UMGEKEHRT` (geteilt statt mal oder umgekehrt), `EINHEIT` (Ergebnis in cm statt m/km bzw. in m statt km).

## Abnahme F9

- Umrechnungen ergeben ganze Zahlen (Logiktest über alle Stufen; Plan · Maßstab = Wirklichkeit geprüft). Dezimalzahlen kommen nicht vor; der Ziffernblock hat kein Komma.

## Abweichungen und bekannte Grenzen

- „Möbel einrichten“ ist als Auswahl umgesetzt (richtig gezeichnetes Möbelstück wählen), nicht als freies Verschieben im Wohnungsplan.
- Himmelsrichtungen und Legende kommen in der Schatzkarte vor; ein Stadtplan mit Legende fehlt.
- Heftseiten sind Platzhalter (T16).
