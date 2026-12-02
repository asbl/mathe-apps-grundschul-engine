# C7 Schriftliche Division

Datei: `dist/c7_schriftlich_dividieren.html` · Klasse 4 · Komponenten: `cover` (Schema, Verteil-Ansicht und Einmaleins-Leiste in der App) · Spezifikation: LERNAPPS_ERWEITERUNG.md, X4 C7

## Übungsformen

| Nr | Modus (`modus=`) | Art | Stufen | Profile |
|---|---|---|---|---|
| 1 | `verteilen` Verteilen mit Material | Schritt für Schritt: Teil-Dividende auf d Teller verteilen, Rest in die nächste Stelle umtauschen; das Schema zeigt denselben Schritt | 1–3 | alle |
| 2 | `begleitet` Begleitet rechnen | Sprechweise je Schritt („24 Hunderter : 4 = 6 Hunderter …“), Einmaleins-Leiste des Divisors | 1–4 | alle |
| 3 | `selbst` Selbst rechnen | Ergebnis (und Rest) ins Schema | 1–5 | alle |
| 4 | `stellen` Stellenzahl vorhersagen | Wie viele Stellen hat das Ergebnis? | 4, 5 | alle |
| 5 | `nullen` Nullen im Ergebnis | 2436 : 4 = 609 | 3 | alle |
| 6 | `probe` Mit Rest und Probe | Ergebnis, Rest und Probe `q · d + r = n` | 2, 4 | alle |
| 7 | `zehner` Durch Zehnerzahlen | 4800 : 60 wie 480 : 6 | 6 | alle |
| 8 | `detektiv` Fehlerdetektiv | Null im Ergebnis vergessen · Rest zu groß · Ziffer nicht heruntergeholt | 3, 4 | alle |
| 9 | `rennen` Rest-Rennen 👥 | dieselbe Zahl, jedes Kind wählt einen Divisor, Punkte = Rest, 5 Runden | – | alle |
| 10 | `forscher` Teiler-Fuchs 🦊 | kleinste vierstellige Zahl bzw. Anzahl mit Rest 1 beim Teilen durch 2, 3, 4, 5, 6 · 142 857 · k | 4 | Fuchs |

Stufen (`stufe=`): 1 HZE : E ohne Rest, ohne Null · 2 mit Rest · 3 Nullen im Ergebnis · 4 bis 10 000 · 5 bis 1 000 000 · 6 durch Zehnerzahlen.

## Verfahren

- Erste Teil-Dividende: so viele Ziffern, bis sie mindestens so groß wie der Divisor ist; danach je Ziffer herunterholen. Die Anzahl der Schritte ist die Stellenzahl des Ergebnisses.
- Subtraktionszeilen werden vollständig notiert (schulinterne Festlegung X6); die Kurzform ist nicht umgesetzt.
- Verteil-Ansicht und Schema rechnen aus demselben Modell (`steps`, `material`).

## Diagnose

`NULL_IM_QUOTIENT`, `REST_ZU_GROSS`, `HERUNTERHOLEN`, `STELLENZAHL`, `PROBE_OHNE_REST`, `EINMALEINS`.

## Abnahme C7

- Material- und Schema-Ansicht in jedem Schritt konsistent: Logiktest über 3000 Aufgaben (verteilte Anzahl, Rest, umgetauschter Rest + nächste Ziffer = nächste Teil-Dividende) und Browsertest Schritt für Schritt.
- Quotienten mit Nullen werden korrekt geführt (2436 : 4 = 609; eigener Modus und Fehlercode).

## Abweichungen und bekannte Grenzen

- Die Verteil-Ansicht zeichnet Plättchen auf Tellern (höchstens 9 Teller, sehr viele Plättchen werden als Zahl angegeben), keine Stellenwert-Komponente.
- Heftseiten sind Platzhalter (T16).
