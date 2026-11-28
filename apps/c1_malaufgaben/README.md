# C1 Malaufgaben verstehen

Datei: `dist/c1_malaufgaben.html` · Klasse 2 · Komponenten: `groups`, `cover`

## Übungsformen

| Nr | Modus (`modus=`) | Art | Stufen | Profile |
|---|---|---|---|---|
| 1 | `gleich` Gleich viele machen | ungleich gefüllte Teller umverteilen (− legt in den Vorrat, + nimmt daraus) | 1 | alle |
| 2 | `gruppen` Gruppen legen | „Lege 3 Tüten mit je 5 Bonbons“ mit zwei Zählern (Gruppen, in jeder Gruppe) | 1 | alle |
| 3 | `bild` Bild und Aufgabe | Bild (Teller, Perlenkette oder Punktefeld) → `_ mal _ = _`; das Lob nennt die Plusaufgabe | 2, 3 | alle |
| 4 | `legen` Aufgabe legen | „Lege 3 mal 4“ – Material frei wählbar: Teller, Perlenkette, Punktefeld | 2, 3 | alle |
| 5 | `passt` Passt das? | Bild (Stufe 4: Geschichte) und Aufgabe: Ja/Nein, mit Nicht-Beispielen (ungleiche Gruppen, Plus statt Mal) | 2–4 | alle |
| 6 | `geschichte` Rechengeschichte | Aufgabe zur Geschichte wählen · Geschichte aus Bausteinen füllen | 4 | alle |
| 7 | `tausch` Tausch sehen | Punktefeld drehen, neue Malaufgabe eintragen | 2, 3 | alle |
| 8 | `markt` Markt-Spiel 👥 | zwei Würfel je Kind (Tüten × Äpfel je Tüte), die Kinder setzen <, = oder > | 2 | alle |
| 9 | `forscher` Gleich viele, aber anders 🦊 | Wie viele Arten? (mit Ausprobieren) · Begründe (Primzahl) · Finde alle · Wie viele je Gruppe? · Welche Zahl hat mehr Arten? | 2 | Fuchs |

Stufen (`stufe=`): 1 Gleich viele und Gruppen · 2 Plus und Mal (Sprechweise „3 mal 4“) · 3 Malzeichen · 4 Rechengeschichten.

## Malzeichen

Solange die Einstellung „Malzeichen ist eingeführt“ aus ist (Voreinstellung), steht überall „mal“ – auch auf Stufe 3 und 4, in Hilfen
und im Lob. Mit Freischaltung erscheint der Malpunkt ab Stufe 3; Stufe 1 und 2 bleiben bei „mal“.

## Sprechweise und Tausch

„3 mal 4“ heißt hier: 3 Gruppen mit je 4. Vertauscht ein Kind beim Bild, beim Legen oder in der Geschichte die Rollen (4 mal 3),
gilt die Antwort als richtig (Tausch gilt), bekommt aber einen Hinweis und die Beobachtung `FAKTOR_ROLLE`. Nur in „Gruppen legen“
(„3 Tüten mit je 5“) ist die vertauschte Lösung falsch, weil der Auftrag die Rollen festlegt.

## Diagnose

`UNGLEICH_GRUPPEN`, `FAKTOR_ROLLE`, `ADDIERT_FAKTOREN` (3 mal 4 = 7).

## Abnahme C1 (aus der App-Karte)

Malpunkt erscheint vor Freischaltung nirgends: Logiktest über alle Aufgabentexte (10 000 Aufgaben je Form, Stufe und Profil) und
Browsertest über die sichtbaren Texte der Stufen 3 und 4 einschließlich Hilfen.

## Abweichungen und bekannte Grenzen

- Gegenstände werden nicht gezogen, sondern mit „+“ und „−“ gelegt bzw. umverteilt (Vorrat statt Ziehen von Teller zu Teller).
- Die Term-Mitschrift ist nicht frei wählbar: „Bild und Aufgabe“ fragt die Malaufgabe ab, die Plusaufgabe steht im Lob.
- Rechengeschichten haben ein festes Satzmuster („Es gibt … In jeder Gruppe sind … Zusammen sind es …“).
- Markt-Spiel wird nicht protokolliert.
