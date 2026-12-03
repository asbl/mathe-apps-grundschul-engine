# E2 Lernuhr und Zeitspannen

Datei: `dist/e2_lernuhr.html` · Klassen 1–3 · Komponenten: `clock` (neu), `cover`

## Übungsformen

| Nr | Modus (`modus=`) | Art | Stufen | Profile |
|---|---|---|---|---|
| 1 | `stellen` Uhr stellen | Uhrzeit als Ziffern oder in Worten („halb drei“) an der Uhr einstellen | 1–5 | alle |
| 2 | `lesen` Uhr lesen | Uhr ablesen und als `_ : _ Uhr` eintragen; Stufe 6 mit den Stunden 13 bis 24 | 1–6 | alle |
| 3 | `zuordnen` Welche Uhr passt? | zur Digitalzeit die richtige von drei Uhren wählen (zwei zeigen typische Fehler) | 2–4 | alle |
| 4 | `vornach` Vormittag oder Nachmittag? | 14 Uhr ↔ 2 Uhr nachmittags | 6 | alle |
| 5 | `spaeter` Später und früher | Uhrzeit nach (Fuchs: auch vor) einer Zahl von Minuten | 3–5 | alle |
| 6 | `spanne` Zeitspannen am Zeitstrahl | Dauer zwischen zwei Uhrzeiten als `_ h _ min`; Stufe 8: Minuten und Sekunden | 7–8 | alle |
| 7 | `fahrplan` Fahrplan lesen | Fahrzeit zwischen zwei Haltestellen · Wartezeit an der Haltestelle | 7 | alle |
| 8 | `tag` Mein Tag | Ereignis im Tagesablauf der ungefähren Uhrzeit zuordnen | 1–2 | alle |
| 9 | `memory` Uhren-Memory 👥 | Paare aus Uhr und Uhrzeit | – | alle |
| 10 | `forscher` Uhren-Forscher 🦊 | Zeiger übereinander (mit Uhr zum Ausprobieren) · Umsteigezeit · Begründe den Stundenzeiger um „halb“ · Finde alle Uhrzeiten zu einer Zeigerstellung · Minuten zwischen zwei Zahlen | 7 | Fuchs |

| 11 | `nacht` Über Mitternacht und mehrere Tage | Schlafdauer über Mitternacht, Klassenfahrt über mehrere Tage (Wochentag + Uhrzeit); Zeitstrahl mit Tageswechsel (Erweiterung 1.1, W-E2) | 9 | alle |
| 12 | `umsteigen` Fahrplan mit Umsteigen | zwei Linien, nächster Anschluss nach der Ankunft | 9 | alle |
| 13 | `zeitumrechnen` Zeiteinheiten umwandeln | s ↔ min ↔ h ↔ Tage, min in h und min | 10 | alle |

Stufen (`stufe=`): 1 volle Stunden · 2 halbe · 3 Viertelstunden · 4 fünf Minuten · 5 Minuten · 6 24 Stunden · 7 Zeitspannen · 8 Sekunden. · 9 über Mitternacht, Umsteigen (neu, Kl. 4) · 10 Sekunden, Minuten, Stunden, Tage (neu, Kl. 4).

## Uhr (`LA.Clock`)

- Stundenzeiger kurz und dick, Minutenzeiger lang und dünn (rot), Ziffern 1–12; je nach Stufe innen 13–24 und außen die Fünfer-Minuten.
- Die Zeiger sind immer gekoppelt: Der Minutenzeiger nimmt den Stundenzeiger mit, wie bei der echten Uhr.
- Stellen: Minutenzeiger mit einem Finger ziehen (läuft er über die 12, geht die Stunde mit) oder Knöpfe
  „Stunde vor/zurück“ und „Minuten vor/zurück“; Tastatur: Pfeiltasten und Bild auf/ab.
- Digitalanzeige und Tag/Nacht-Hintergrund (Sonne/Mond) werden je Übungsform zugeschaltet.
- Zeiten sind Minuten seit Mitternacht (0 bis 1439); die Analoguhr unterscheidet Vormittag und Nachmittag nicht,
  beim Lesen zählen deshalb 3:15 und 15:15 (außer in Stufe 6).

## Einstellung (T16)

Sprechweise der Uhrzeit: „viertel nach zwei · halb drei · viertel vor drei“ (Voreinstellung wie in den Heften K2)
oder „viertel drei · halb drei · drei viertel drei“.

## Abnahme E2 (aus der App-Karte)

- Sprechweisen konfigurierbar: Einstellung im Lehrkraftbereich; Logiktest und Browsertest prüfen die Wirkung auf die Aufgabentexte.
- Keine ungültigen Uhrzeiten: Alle Zeiten liegen zwischen 0:00 und 23:59; der Logiktest prüft jede erzeugte Zeit und jede Uhrzeit in den Texten.

## Diagnose

- Neu (W-E2): `TAGESWECHSEL` (über Mitternacht ohne Tageswechsel gerechnet), `ANSCHLUSS` (Anschluss genommen, der schon abgefahren war); `ZEITSPANNE_100` auch beim Umwandeln.

- `ZEIGER_VERTAUSCHT`: Zeiger beim Stellen, Lesen oder Auswählen verwechselt.
- `HALB_FALSCH`: „halb drei“ als 3:30 gestellt oder gelesen.
- `STUNDE_NICHT_MITGEFUEHRT`: in „Welche Uhr passt?“ die Uhr gewählt, deren Stundenzeiger genau auf der Zahl steht.
- `ZEITSPANNE_100`: mit 100 Minuten je Stunde (oder 100 Sekunden je Minute) gerechnet.

## Abweichungen und bekannte Grenzen

- Die Zeiger lassen sich nicht entkoppeln (laut Karte nur für Stufe 1 vorgesehen); der Fehler „Stunde nicht mitgeführt“
  wird deshalb über die Auswahlaufgabe erfasst.
- Der Zeitstrahl wird gezeigt (Bögen als Hilfe und nach der Lösung), nicht selbst gezeichnet.
- „Mein Tag“ ordnet Ereignisse Uhrzeiten zu; ein Ordnen mehrerer Ereignisse gibt es nicht.
- Fahrplan: eine Linie mit vier Haltestellen; Umsteigen kommt nur in der Forscheraufgabe vor.
- Heftseiten sind Platzhalter (T16).
