# A11 Ziffern-Schreibkurs

Datei: `dist/a11_ziffern.html` · Klasse 1 · Komponenten: `schrift` (neu: Ziffernformen, Schreibfeld mit Lineatur, Nachspur-Prüfung, Ziffernerkennung), `zahlbilder`

## Übungsformen

| Nr | Modus (`modus=`) | Art | Stufen | Profile |
|---|---|---|---|---|
| 1 | `zeigen` Zeig mir die Ziffer | Ziffer antippen: Animation schreibt vor, Sprechvers (frei) | – | alle |
| 2 | `spuren` Nachspuren | mit Startpunkt, Pfeilen, Strichnummern (Fuchs: nur Startpunkt); danach „Wie viele?“ | 1–4 | alle |
| 3 | `schreiben` Schreiben in der Lineatur | ohne Vorlage (F: mit Startpunkt); Erkennung, gespiegelt = richtig mit Hinweis | 1–4 | alle |
| 4 | `menge` Ziffer und Menge | Bild → Ziffer schreiben oder Ziffer → Bild wählen | 1–4 | alle |
| 5 | `diktat` Ziffern-Diktat | Zahl hören und schreiben | 1–4 | alle |
| 6 | `fangen` Ziffern-Fangen 👥 | Kind A schreibt, Kind B tippt die Ziffer; die Eule liest mit | – | alle |
| 7 | `raetsel` Ziffern-Rätsel 🦊 | Ein-Strich-Ziffern · Spiegel-Ziffern · ein Strich mehr | 4 | Fuchs |

Stufen (`stufe=`): 1 Ziffern 1–5 · 2 Ziffern 6–9 · 3 0 und 10 · 4 alle gemischt (die Spezifikation nennt `s1`–`s4`).

## Schulinterne Festlegungen (X6) und Einstellungen

`eins` (aufstrich | strich), `sieben` (ohne | mit), `vier` (offen | geschlossen) – Voreinstellung wie in den Heften: 1 mit Aufstrich, 7 ohne Querstrich, 4 offen. `hand` (rechts | links), `strenge` (1 großzügig, 2 mittel, 3 genau), `stift` (Stiftmodus), `verse` (Sprechverse). Die Sprechverse stehen in `texts.json` (`vers.0` … `vers.9`) und lassen sich dort schulintern anpassen.

## Erkennung

Punktwolken-Vergleich nach $P (Vatavu, Anthony, Wobbrock 2012) mit mehreren Mustern je Ziffer (alle Formvarianten und verbreitete Schreibweisen wie die „Schneemann-8“), dazu gespiegelte Muster für SPIEGEL. Unterschiedliche Strichzahl gibt einen kleinen Abschlag (4 und 5 meist mit zwei Strichen). Alles läuft auf dem Gerät.

**Abnahmetest:** `tests/lib/handschrift.js` erzeugt je Ziffer 20 Testschriften aus eigenen Handschrift-Modellen (bewusst andere Formen als die Muster: eckige 2, 3 mit flachem Dach, 0 im Uhrzeigersinn für Linkshänder …), verzerrt durch Neigung, Breite, Drehung, Zittern, Über- und Unterlängen und Strichreihenfolge. Ergebnis: jede Ziffer ≥ 18 von 20 (≥ 90 %), insgesamt etwa 97 %. Echte Kinderhandschriften lagen nicht vor; vor dem Einsatz lohnt ein Probelauf mit Schriftproben aus der Klasse.

## Fehlercodes

`STARTPUNKT`, `RICHTUNG_SCHREIB`, `FORM` (aus der Bahnprüfung bzw. Erkennung), `SPIEGEL` (nur festgehalten), `ZIFFER_MENGE`.

## Tests

`node apps/a11_ziffern/tasks.test.js` · `node tests/e2e_a11_ziffern.js [--webkit] [--shots]`
