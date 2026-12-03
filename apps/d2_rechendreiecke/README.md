# D2 Rechendreiecke

Datei: `dist/d2_rechendreiecke.html` · Klassen 1–3 · Komponenten: `cover` (das Dreieck ist Teil der App)

Innen liegen drei Felder (oben, unten links, unten rechts). Außen steht an jeder Seite die Summe der beiden Nachbarfelder innen.

## Übungsformen

| Nr | Modus (`modus=`) | Art | Stufen | Profile |
|---|---|---|---|---|
| 1 | `plaettchen` Plättchen legen | innen liegen Plättchen, außen die drei Summen eintragen | 1 | alle |
| 2 | `aussen` Außenzahlen berechnen | innen Zahlen, außen eintragen | 2–4 | alle |
| 3 | `luecken` Gemischte Lücken | drei Felder gegeben (innen und außen gemischt), drei Lücken; eindeutig lösbar | 2–4 | alle |
| 4 | `nuraussen` Nur außen gegeben | Umkehrproblem: die drei Innenzahlen finden (immer lösbar) | 2–3 | Standard, Fuchs |
| 5 | `wenn` Was passiert, wenn …? | eine Innenzahl wird größer: Um wie viel wächst die Summe außen? Welche Außenzahlen ändern sich? Welche Zahl steht dann dort? | 2–3 | alle |
| 6 | `tausch` Dreieck-Tausch 👥 | Editor: Kind 1 erfindet ein Dreieck mit Lücken, Kind 2 löst es; Weitergabe auch als Code | – | alle |
| 7 | `forscher` Dreieck-Fuchs 🦊 | Begründe „außen doppelt so groß wie innen“ · Lösbar oder nicht (mit Grund) · Finde alle lösbaren Dreiecke · Summe innen ohne Lösen · außen überall dieselbe Zahl | 3 | Fuchs |

Stufen (`stufe=`): 1 Plättchen bis 10 · 2 Zahlen bis 20 · 3 bis 100 · 4 Zehner und Hunderter bis 1000. Die Grenze gilt für die Außenzahlen. · 5 Hunderter bis 10 000 · 6 glatte Zahlen bis 1 000 000 (beide neu, Kl. 4; Modi `aussen` und `luecken`). Die Stufe 0 mit Plättchen bis 10 (W-D2) ist die bestehende Stufe 1.

## „Was passiert, wenn …?“ (Gruppe D)

Form 5 fragt die Wirkung einer Veränderung ab; nach der Antwort zeigt das Dreieck die neuen Zahlen und hebt die beiden
betroffenen Außenfelder hervor. Die Begründung („jede Innenzahl steckt in zwei Außenzahlen“) folgt in Form 7.

## Dreieck-Tausch: Editor und Code

- Kind 1 tippt Felder an und trägt Zahlen ein. „Weitergeben“ prüft das Dreieck: Es muss genau eine Lösung haben
  (sonst: „Trage noch mehr Zahlen ein“ bzw. „So geht das Dreieck nicht auf“) und mindestens eine Lücke.
- Danach stehen die Zahlen fest, Kind 2 füllt die Lücken, „Prüfen“ markiert falsche Felder.
- Code für ein anderes Gerät: `RD-a-b-c-ab-bc-ac` mit `x` für Lücken, zum Beispiel `RD-3-x-x-8-x-7` oder `RD-x-x-x-8-11-9`.
  Der Code wird eingetippt und mit „Dreieck laden“ geöffnet; unlösbare oder mehrdeutige Codes werden abgelehnt.

## Abnahme D2 (aus der App-Karte)

- Unlösbare Aufgaben nur im Fuchs-Modus und dort als solche erkennbar: Alle Aufgaben der Formen 1 bis 5 werden aus einem
  gültigen Dreieck erzeugt und sind eindeutig lösbar (im Logiktest durch Probieren aller Dreiecke bestätigt). Unlösbare
  Außenzahlen kommen nur im Dreieck-Fuchs vor – als Frage „Gibt es passende Innenzahlen?“ mit dem Grund
  (Summe außen ungerade · eine Außenzahl größer als die beiden anderen zusammen); die Hilfe sagt „Es gibt keine Lösung“.

## Diagnose

- `ADD_FEHLER`: Außenzahl ist nicht die Summe der beiden Nachbarn.
- `NACHBAR_FALSCH`: Außenzahl aus den falschen Innenfeldern berechnet; bei „Was passiert, wenn …?“ ein nicht betroffenes Außenfeld gewählt.
- `ERGAENZ_FEHLER`: Innenzahl falsch ergänzt.

Die App-Karte nennt für D2 keine Fehlercodes; diese sind an D1 angelehnt.

## Abweichungen und bekannte Grenzen

- In Stufe 1 liegen die Plättchen schon in den Feldern; das Kind bestimmt die Außenzahlen (kein eigenes Legen).
- Im Editor gibt es Zahlen bis 999, keine Plättchen.
- Der Code wird über die Tastatur eingegeben.
- Heftseiten sind Platzhalter (T16).
