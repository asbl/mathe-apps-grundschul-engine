# Kursbaukasten – einzelne Übungssets als HTML, SCORM-Paket oder Link

Stand: 2026-12-03 · Entwurf zur Freigabe

## Wozu

Lehrkräfte stellen Moodle-Kurse zusammen, und die Kinder üben dort auch zu Hause. Später sollen in LearningView
individuelle Förderpläne dazukommen. Dafür brauchen Lehrkräfte **eine zentrale Seite**, auf der sie jedes Übungsset
einzeln herunterladen. Bisher muss man jede App öffnen und über das Zahnrad gehen, oder man nutzt die Karten im Regal,
die aber immer die ganze App liefern.

Das Kernproblem: Die Einstellungen der Lehrkraft liegen heute im Speicher des jeweiligen Geräts. Zu Hause und in
Moodle gibt es niemanden, der sie setzt, und Moodle kann einem SCORM-Paket keine Einstellungen mitgeben. B6 zeigt ohne
eingestelltes Verfahren sogar nur einen Hinweis. Die Einstellung muss also **in der Datei** stecken.

## Ziele

- **Neue Seite für Lehrkräfte:** `dist/baukasten.html` („Kursbaukasten“), verlinkt aus der Lehrkraftansicht des Regals und
  im README, nicht in der Kinderansicht.
- **Ablauf:** App wählen → Übungen wählen (eine oder mehrere) → Stufe, Lernweg, Rundenlänge, App-Einstellungen →
  Ausgabe als **HTML-Datei**, **SCORM-1.2-Paket (Moodle)** oder **Link**.
- **Vorgabe:** Die Festlegungen heißen „Vorgabe“ und sind in der erzeugten Datei fest eingebaut. Kinder können sie in der
  App nicht ändern.
- **Fortschritt:** Im SCORM-Paket über Moodle geräteübergreifend gespeichert (Schule und zu Hause); in der HTML-Datei wie
  bisher auf dem Gerät.
- **Titel:** Moodle-Titel und Dateiname nennen App und Auswahl, z. B. „B6 Schriftlich subtrahieren – Ergänzen (ab Stufe 3)“,
  Datei `b6_schriftlich_subtrahieren_ergaenzen_s3_scorm.zip`.

## Nicht-Ziele

- **Keine Sammelpakete:** Ein Paket enthält nicht mehrere Apps. Ein Moodle-Kurs besteht aus mehreren Paketen;
  Moodle ordnet sie.
- **Keine vorgefertigten Dateien:** Es gibt keine Dateien je Übung auf Vorrat im Repository.
- **Keine weiteren Schnittstellen:** kein LTI, kein xAPI, kein SCORM 2004.
- **Kein Speichern:** Zusammenstellungen werden nicht auf einem Server gespeichert. Die Seite bleibt ohne Konten.

## Was es nicht werden darf

- **Nichts kaputt machen:** Bestehende Apps, URL-Parameter, Modus-/Stufen-IDs, Fehlercodes und die vorhandenen
  SCORM-Pakete im Regal verhalten sich unverändert. Die Vorgabe ist rein zusätzlich.
- **Keine Sackgasse:** Eine erzeugte Datei darf das Kind nicht festhalten, etwa durch eine Pflicht-Einstellung ohne Wert
  oder eine abgewählte letzte Übung. Der Baukasten lässt so etwas nicht zu.
- **Keine Daten nach außen:** Die Seite lädt nur Dateien von der eigenen Adresse.

## Rahmen

- **Nur online:** Der Baukasten holt die fertige App-Datei per `fetch` von derselben Adresse (GitHub Pages). Lokal
  geöffnet (`file://`) zeigt er einen Hinweis mit der veröffentlichten Adresse. Für Tests läuft ein lokaler HTTP-Server.
- **Ohne Fremdbibliothek:** Das ZIP baut die Seite selbst (gespeichert, unkomprimiert, CRC32). Ein Paket wird damit so groß
  wie die App, rund 0,3–0,6 MB, für Moodle unkritisch.
- **Ein Format für alle Ausgaben:** HTML, SCORM und Link nutzen dieselbe Vorgabe.

## Ansätze (besprochen)

- **A – Baukasten im Browser (gewählt):** Beliebige Zusammenstellungen mit festen Einstellungen, kaum neue Dateien.
  Nachteil: Er funktioniert nur online.
- **B – Vorgefertigte Dateien je Übung:** Am einfachsten zu bedienen, aber über 800 Dateien und mehrere hundert MB im
  Repository. Es gibt nur Voreinstellungen, B6 bliebe blockiert. Verworfen.
- **C – A und B zusammen:** Doppelte Pflege bei wenig Mehrwert. Verworfen.

## Wie es gebaut wird

### Vorgabe (Format)

```json
{ "v": 1, "app": "b6_schriftlich_subtrahieren", "modi": ["ergaenzen"], "stufe": 3, "stufeFest": false,
  "profil": "S", "runde": 10, "nichtleser": false, "app_settings": { "verfahren": "ergaenzen" },
  "abschluss": 1, "titel": "B6 Schriftlich subtrahieren – Ergänzen (ab Stufe 3)" }
```

Alle Felder außer `v` und `app` sind freiwillig. Werte prüft der Kern gegen das Manifest; Unbekanntes wird ignoriert,
wie heute bei URL-Parametern.

### Einbau in die Datei

Der Baukasten fügt vor dem ersten App-Skript ein `<script>LA.preset = {…}</script>` ein. Beim SCORM-Paket setzt er
zusätzlich `build.scorm` auf `true`, entweder durch Ersetzen im eingebetteten `LA.data` oder durch einen zweiten
Vorab-Schalter. Für den Link wird die Vorgabe als `?vorgabe=<base64url-JSON>` angehängt (neuer, zusätzlicher
URL-Parameter; für LearningView und andere Plattformen ohne SCORM).

### Kern (neu: `core/preset.js`)

- **Laden:** liest `LA.preset` oder `?vorgabe=`, prüft gegen das Manifest und legt sich beim Laden über die Einstellungen
  (`profiles.root.settings`, inklusive `app`). Die Vorgabe überschreibt, wird aber **nicht** im Gerätespeicher abgelegt.
  Eine spätere normale Nutzung derselben App auf dem Gerät bleibt unberührt.
- **`modi`:** Übungen außerhalb der Auswahl sind aus (wie `modesOff`). Bei genau einer Übung startet die App direkt in dieser
  Übung (wie `modus` + `lock`).
- **`stufe`:** Startstufe. Mit `stufeFest` gibt es kein Auf- oder Absteigen, sonst geht es adaptiv weiter wie bisher.
  Stufen gehören im Manifest zur einzelnen Übung (`modes[].levels`). Der Baukasten bietet deshalb nur Stufen an, die alle
  gewählten Übungen haben; bei einer Übung sind es ihre eigenen.
- **`profil`:** Lernweg fest. Ohne Angabe wählt das Kind bzw. gilt der Lernweg des Profils. Der Baukasten bietet nur
  Lernwege an, die alle gewählten Übungen erlauben (`modes[].profiles`). Fuchs-Übungen mit `unlock` gelten als für alle
  frei, wenn die Vorgabe die Einstellung setzt.
- **Lehrkraftbereich in der Datei:** bleibt erreichbar (Auswertung, Export). Von der Vorgabe festgelegte Einstellungen
  sind dort sichtbar, aber gesperrt („vom Kursbaukasten festgelegt“).
- **SCORM:** Status „completed“ nach `abschluss` Runden (Voreinstellung 1, wie heute). Punkte = Ergebnis der letzten
  Runde (wie heute). Die Vorgabe steckt im Paket, nicht in `suspend_data`.

### Seite `baukasten.html`

- **Erzeugung:** von `build.py --index` aus den Manifesten (Übungen, Stufen, Lernwege, `settings`, `settingsInfo`,
  `requiredSettings`, Heftbezug).
- **Aufbau:** App-Suche wie im Regal (Stichwort oder Heftnummer), dann ein Formular nur mit Werten aus dem Manifest.
  Pflicht-Einstellungen müssen gesetzt sein, bevor man herunterladen kann.
- **Vorschau:** Knopf „Ausprobieren“ öffnet die App mit der Vorgabe als Link in einem neuen Tab.
- **Gestaltung:** im Stil der Lehrkraftansicht. Kein Zugangsschutz nötig, da sie nur Dateien erzeugt; Kinder finden keinen
  Link dorthin.
- **Lehrerhandbuch:** neues Kapitel „Kurse in Moodle und LearningView“ mit Schritt-für-Schritt-Anleitung (Lernpaket
  hinzufügen, Bewertung: höchste/letzte Bewertung).

### Tests

- **Logik:** `tests/preset.test.js` mit Prüfung, Überlagerung, kein Schreiben in den Speicher, Sackgassen-Schutz.
- **Browser:** `tests/e2e_baukasten.js`. Die Seite unter lokalem HTTP-Server bedienen, HTML und ZIP herunterladen, ZIP
  entpacken und `imsmanifest.xml` prüfen. Die erzeugte Datei mit einer nachgebauten SCORM-API (`window.API`) öffnen:
  Vorgabe wirkt, Score und Status kommen an.
- **Bestand:** Regression, Regal, Index und Dist-Prüfung wie bisher.

## Dem Bauenden überlassen

Gestaltung im Detail, Dateinamen-Kürzel, wie `build.scorm` umgeschaltet wird, Aufteilung der Seite in Dateien.
