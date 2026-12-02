# B8 Rechenbilder und Rechengeschichten

Datei: `dist/b8_rechengeschichten.html` · Klasse 1–2 · Komponenten: `zahlbilder`, `reasons` (Satzbausteine, Q8) · Bilder von symbole.urff.app: auto, bus, kind, ente, baum, vogel, teller, muffin

## Übungsformen

| Nr | Modus (`modus=`) | Art | Stufen | Profile |
|---|---|---|---|---|
| 1 | `passiert` Was passiert? | Film ansehen → Aufgabe legen | 1, 2, 3, 6 | alle |
| 2 | `zeichen` Plus oder minus? | Film und Geschichte → Rechenzeichen; Signalwörter in die Irre | 3, 6 | alle |
| 3 | `rueckwaerts` Film rückwärts | Plusszene rückwärts → Umkehraufgabe | 4, 6 | alle |
| 4 | `stellen` Aufgabe → Szene | Parkplatz selbst stellen (vorher / was passiert) | 1–3 | alle |
| 5 | `erzaehlen` Geschichte erzählen | Satzbausteine in Reihenfolge; Aufnahme optional (Q8) | 1–3 | alle |
| 6 | `zusammen` Zusammen oder dazu? | Bild mit roten und blauen Bällen oder Dazukommen-Film: beides Plus | 1, 3, 6 | alle |
| 7 | `mehr` Wie viele mehr? | Türme oder Murmeln vergleichen; Minus- oder Ergänzungsaufgabe | 5, 6 | alle |
| 8 | `kino` Rechenkino 👥 | Kind A baut verdeckt einen Film, Kind B legt die Aufgabe | – | alle |
| 9 | `erfinder` Geschichten-Erfinder 🦊 | Minus ohne Wegnehmen · Aufgabenfamilie | 4, 5 | Fuchs |

Stufen (`stufe=`): 1 Plus bis 6 · 2 Minus bis 6 · 3 Plus und Minus bis 10 · 4 Umkehraufgaben und Familien · 5 Vergleichen und Ergänzen · 6 bis 20 (Klasse 2). Die Spezifikation nennt `s1`–`s6`.

## Szenen

Der Zustand einer Szene ist eine reine Funktion der Zeit t ∈ [0, 1] (`LA.app.plan`, `LA.app.itemAt`): vorwärts läuft t nach 1, rückwärts nach 0. Damit ist der Rückwärtslauf exakt invers; die Tests prüfen das für alle Szenen. Jede Szene hat Vorher (t = 0) und Nachher (t = 1); die Animation dauert höchstens 2,2 Sekunden. Statt Keksen gibt es Muffins (das Keks-Bild zeigte zwei Kekse und wurde bei der Vorprüfung aussortiert), Murmeln und Bälle zeichnet die App selbst (das Murmel-Bild zeigte drei Murmeln).

## Fehlercodes

`OP_FALSCH`, `SCHLUESSELWORT` (gezielte Testgeschichten mit irreführendem Wort), `REIHENFOLGE`, `UMKEHR_FALSCH`, `VERGLEICH_ADDIERT`.

## Tests

`node apps/b8_rechengeschichten/tasks.test.js` · `node tests/e2e_b8_rechengeschichten.js [--webkit] [--shots]`
