# E3 Kalender

Datei: `dist/e3_kalender.html` · Klassen 1–2 · Komponenten: `calendar` (neu), `cover`

## Übungsformen

| Nr | Modus (`modus=`) | Art | Stufen | Profile |
|---|---|---|---|---|
| 1 | `ordnen` Wochentage ordnen | Karten der Reihe nach antippen, Beginn an einem beliebigen Tag (F: vier Tage) | 1 | alle |
| 2 | `gestern` Gestern, heute, morgen | „Heute ist Dienstag. Welcher Tag ist übermorgen?“ mit Wochenstreifen | 1 | alle |
| 3 | `monate` Monate im Jahreskreis | Monat davor/danach im Jahreskreis antippen · Nummer des Monats · Jahreszeit | 1–2 | alle |
| 4 | `datum` Datum lesen und finden | markiertes Datum als Tag.Monat. eintragen · Datum im Monatsblatt antippen · Wochentag ablesen | 2 | alle |
| 5 | `tage` Wie viele Tage bis …? | Tage zählen im Monat und über das Monatsende · Datum in 1 oder 2 Wochen antippen | 2 | alle |
| 6 | `geburtstage` Geburtstagskalender | Vornamen und Geburtstage eintragen; Liste nach Monaten, Jahreskreis | – | alle |
| 7 | `raetsel` Kalender-Rätsel 👥 | Kind 1 versteckt einen Tag, Kind 2 findet ihn mit drei Hinweisen | – | alle |
| 8 | `forscher` Kalender-Fuchs 🦊 | Wochentag des 13. · Begründe „immer 7 weiter“ · Finde alle Monate mit 31 (30) Tagen · Tage im Februar eines Jahres · Wochentag des nächsten Monatsersten | 2 | Fuchs |

| 9 | `zeitraum` Tage und Wochen zwischen zwei Daten | Ferien „einschließlich“ (erster und letzter Tag zählen), „bis“ (heute zählt nicht), Wochen und Tage; die Zählweise steht ausdrücklich in der Aufgabe (Erweiterung 1.1, W-E3) | 3 | alle |

Stufen (`stufe=`): 1 Wochentage und Monate · 2 Datum und Zeitspannen. · 3 Zeitspannen in Tagen und Wochen (neu, Kl. 4).

## Kalender (`LA.Calendar`)

- Eigene Kalenderrechnung ohne Datumsbibliothek: Schaltjahre, Tage je Monat, laufende Tagesnummer, Wochentag, Tage addieren.
- Monatsblatt eines echten Jahres (Montag bis Sonntag, Wochenenden getönt); Tage lassen sich antippen.
- Jahreskreis mit zwölf Monaten, nach Jahreszeiten gefärbt (Frühling März–Mai, Sommer Juni–August, Herbst September–November,
  Winter Dezember–Februar); Monate lassen sich antippen und mit der Tastatur wählen.

## Abnahme E3 (aus der App-Karte)

- Kalenderberechnung korrekt für 2020–2035 (Schaltjahre): Der Logiktest vergleicht jeden Tag von 2019 bis 2036
  (Wochentag, Tageszahl, Folgetag, Monatslängen) mit der Datumsrechnung der Laufzeitumgebung. Aufgaben verwenden die Jahre 2020–2035.

## Geburtstagskalender und Datenschutz

Gespeichert wird nur der erste Vorname (höchstens 14 Zeichen) mit Tag und Monat – ohne Jahr, nur auf diesem Gerät
(lokaler Speicher der App). Jeder Eintrag lässt sich löschen. Die Form ist freiwillig und lässt sich im Lehrkraftbereich abschalten.

## Diagnose

- Neu (W-E3): `ZAEHLWEISE` („einschließlich“ nicht beachtet); `TAGE_MITGEZAEHLT` auch bei „bis“-Aufgaben.

- `TAG_RICHTUNG`: in die falsche Richtung gezählt (gestern/morgen, vor/nach, Woche rückwärts).
- `TAG_EINS_DANEBEN`: um einen Tag oder Monat verzählt.
- `DATUM_VERTAUSCHT`: Tag und Monat vertauscht · `TAGE_MITGEZAEHLT`: Starttag mitgezählt.

Die App-Karte nennt für E3 keine Fehlercodes; diese sind aus den Übungsformen abgeleitet.

## Abweichungen und bekannte Grenzen

- Der Jahreskreis dreht sich nicht; der genannte Monat ist markiert.
- Kein Stundenplan; „Datum schreiben“ ist die Eingabe von Tag und Monat als Zahlen.
- Das Kalender-Rätsel gibt immer dieselben drei Hinweisarten (Wochentag, Monatshälfte, gerade/ungerade).
- Die Frage „Freitag, der 13.“ ist als Schluss vom Monatsersten auf den 13. umgesetzt.
- Heftseiten sind Platzhalter (T16).
