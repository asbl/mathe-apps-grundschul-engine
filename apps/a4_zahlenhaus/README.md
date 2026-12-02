# A4 Zahlenhaus und Schüttelbox

Datei: `dist/a4_zahlenhaus.html` · Klassen 1–2 · Komponenten: `numberhouse`, `shakebox`, `tokenfield`, `cover`

## Übungsformen

| Nr | Modus (`modus=`) | Art | Stufen | Profile |
|---|---|---|---|---|
| 1 | `schuetteln` Schütteln und eintragen | Box schütteln, Zerlegung als `_ \| _` eintragen oder „Steht schon im Haus“ wählen | 6, 1, 2 | alle |
| 2 | `haus` Haus vervollständigen | ein Fenster fehlt → Zahl eintippen | 1–5 | alle |
| 3 | `versteckt` Versteckte Plättchen | Box mit einer verdeckten Seite: Wie viele sind verdeckt? | 6, 1–3 | alle |
| 4 | `ordnen` Ordnen | Stockwerke ordnen (ziehen oder Pfeilknöpfe) oder die Lücke in der geordneten Reihe füllen (Hauszahlen ab 3) | 1, 2 | alle |
| 5 | `falsch` Falsches Fenster | das Stockwerk mit falscher Summe antippen | 1, 2, 4 | alle |
| 6 | `blitz` Zehnerfreunde-Blitz ⏱ | `7 + _ = 10` mit Leitner-Kartei; Stufe 5: Zwanzigerfreunde | 3, 5 | Standard, Fuchs |
| 7 | `raetsel` Hausnummer-Rätsel 👥 | A schüttelt und deckt eine Seite zu, B nennt die andere, Aufdecken prüft | 6, 1, 2 | alle |
| 8 | `forscher` Zerlegungsforscher 🦊 | Wie viele Zerlegungen? · Begründe · Finde alle · drei Teile · Anzahl bei drei Teilen | 2 | Fuchs |

Stufen (`stufe=`), in dieser Reihenfolge angezeigt: 6 Hauszahlen 2–5 mit Bildern (W-A4: ein Gegenstand pro Bild von symbole.urff.app statt Plättchen; Aufträge und Hilfen werden immer vorgelesen, Manifest `vorlesen: true`) · 1 Hauszahlen 2–5 · 2 Hauszahlen 6–10 · 3 Zehnerfreunde · 4 bis 20 mit der 10 als Teil · 5 Zwanzigerfreunde.

Werkzeugmodus (`?werkzeug=1`): Schüttelbox und Haus; jede neue Zerlegung kommt ins Haus, doppelte werden benannt, Hauszahl 2–10.

## Material

- Schüttelbox: Knopf „Schütteln“; mit Bewegungssensor reicht auch das Schütteln des Geräts (auf iPads fragt das Gerät beim
  ersten Tippen nach der Erlaubnis). Ohne Sensor funktioniert alles über den Knopf. Verdeckte Plättchen stehen nicht im Bild.
- Zahlenhaus: Hauszahl im Dach, Stockwerke mit zwei Fenstern. Sortieren per Ziehen oder mit den Pfeilknöpfen (auch per Tastatur).
- Hilfe 1 blendet das Plättchenfeld ein (Zehner- bzw. Zwanzigerfeld), Hilfe 2 füllt das Haus bzw. deckt die Box auf.

## Einstellungen

- Tauschzerlegungen (3 | 4 und 4 | 3) zählen als eigene (Voreinstellung) oder als gleiche Zerlegung. Das wirkt in
  „Schütteln und eintragen“ und im Werkzeugmodus.
- Plättchenfeld von Anfang an zeigen (sonst erst als Hilfe).

## Blitz und Kartei

Jede Aufgabe ist eine Karte in fünf Fächern (im Profil des Kindes gespeichert). Sofort richtig in unter 3 Sekunden: ein Fach weiter.
Richtig, aber langsamer: bleibt. Falsch: zurück in Fach 1. Fällige Karten aus niedrigen Fächern kommen zuerst. Es gibt keine
sichtbare Uhr. Im F-Profil ist der Blitz nicht sichtbar.

## Diagnose

`TEIL_GANZES` (Teile ergeben nicht die Hauszahl), `DOPPELT`, `UNVOLLST`, `ZEHNERFREUND`, dazu `Z±1`.

## Abnahme A4 (aus der App-Karte)

- Funktioniert ohne Bewegungssensor: Der Browsertest bedient nur den Knopf.
- Keine doppelte Zerlegung als neu gewertet: als Logiktest und im Browsertest (Werkzeug und Übung) geprüft.
- Tauschzerlegungen einstellbar: beide Einstellungen im Logik- und im Browsertest geprüft.

## Bekannte Grenzen

- Der Bewegungssensor ist nur mit künstlichen Ereignissen im Testbrowser geprüft, nicht auf einem echten Tablet.
- In „Schütteln und eintragen“ ist die Zerlegung je Aufgabe vorbestimmt (gleiche Aufgaben bei gleichem Startwert); das Haus
  beginnt in jeder Aufgabe mit ein bis drei vorgegebenen Stockwerken und wird nicht über die Runde hinweg gesammelt.
  Frei sammeln lässt sich im Werkzeugmodus.
- Hilfe 2 füllt nur das gefragte Stockwerk, nicht das ganze Haus von 0 + n bis n + 0.
- „Vollständigkeit begründen“ ist als Lückenaufgabe und als Forscher-Begründung (Auswahl) umgesetzt, nicht als freier Text.
- Hausnummer-Rätsel und Werkzeug werden nicht protokolliert.
