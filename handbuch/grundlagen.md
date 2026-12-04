<!-- Allgemeine Kapitel des Lehrerhandbuchs. Jede Überschrift "## …" ist ein Kapitel.
     Daraus entstehen PDF, DOCX, ODT und die Grundlagen auf der Übersichtsseite (python3 build.py --handbuch). -->

## Über die Lernapps
Die Sammlung umfasst 40 Mathematik-Apps für die Klassen 1 bis 3. Sie decken alle fünf Leitideen der Bildungsstandards ab: Zahlen und Operationen, Muster und Strukturen, Größen und Messen, Raum und Form sowie Daten und Zufall. Jede App bildet ein Anschauungsmittel oder ein Übungsformat aus dem Unterricht nach, etwa Rechenrahmen, Hundertertafel, Zahlenmauer, Lernuhr oder Geobrett. Sie bietet dazu mehrere Spielvarianten vom freien Erkunden bis zur Forscheraufgabe.

Jede App ist eine einzelne HTML-Datei. Sie läuft in jedem aktuellen Browser auf Tablet, Laptop und digitaler Tafel, braucht keine Installation und keine Anmeldung und lädt nichts aus dem Internet nach. Einmal heruntergeladen, funktioniert sie auch ohne Netz. Es gibt keine Werbung, keine Ranglisten und keinen Wettbewerb gegen andere Kinder.

Dieses Handbuch stellt jede App mit ihrem didaktischen Kern, Hinweisen zum Einsatz und allen Spielvarianten vor. Zu jeder Variante gibt es ein Bildschirmfoto und eine Beschreibung ihrer didaktischen Funktion.

## Apps starten und verteilen
**Das Lernapp-Regal für Kinder:** Die Startseite zeigt den Kindern große Kacheln. Beim ersten Öffnen wählt das Kind seine Klasse; das Gerät merkt sich die Wahl, der Knopf „Klasse“ oben ändert sie. Der Lautsprecher auf jeder Kachel liest den Namen der App vor. In Klasse 1 liest schon das erste Tippen auf eine Kachel den Namen vor, erst das zweite Tippen startet die App. Ein Link wie `index.html#kinder=2` öffnet direkt die Apps der Klasse 2, zum Beispiel als QR-Code an der Tafel.

![Beim ersten Öffnen wählt das Kind seine Klasse. Das Gerät merkt sich die Wahl.](grundlagen_regal_klasse.jpg)

![Das Regal der Klasse 2: ① Klasse wechseln · ② Namen der App vorlesen · ③ Zahnrad „Lehrkräfte“, 3 Sekunden gedrückt halten.](grundlagen_regal.jpg)

**Über die Übersichtsseite für Lehrkräfte:** Oben rechts im Regal das Zahnrad „Lehrkräfte“ 3 Sekunden gedrückt halten und die Rechenaufgabe lösen. Die Übersichtsseite zeigt alle Apps mit Filter nach Klasse und Bereich. Die Suche findet Stichwörter („Rechenrahmen“) und Heftnummern („K2-15“). Die Ansicht „Tabelle mit Heftbezug“ listet alle Apps mit Klasse, Leitidee, passenden Heften und Lernwegen. „Link und QR-Code“ erzeugt einen Link zu einer bestimmten Übung, Stufe und Rundenlänge, wahlweise eingebettet, gesperrt oder für Kinder, die noch nicht lesen, und mit eigenen Einstellungen der App (etwa „nur Minus“ im Rechenstrich) – für Moodle, das interaktive Heft oder die Tafel. „Starten“ öffnet eine App direkt im Browser. „HTML“ lädt die Datei herunter; per Doppelklick startet sie auf jedem Gerät. „SCORM“ lädt ein Paket für Lernplattformen wie Moodle herunter (die ganze App; einzelne Übungen mit fester Einstellung erzeugt der Kursbaukasten, siehe „Kurse in Moodle und LearningView“). Unten auf der Seite gibt es alle Apps gesammelt als ZIP-Datei.

![① Die Rechenaufgabe lösen, dann öffnet sich die Übersichtsseite für Lehrkräfte.](grundlagen_regal_zugang.jpg)

![Die Übersichtsseite: ① Suche nach Stichwort oder Heftnummer · ② Filter nach Klasse, darunter nach Bereich · ③ Tabelle mit Heftbezug · ④ Kursbaukasten · ⑤ Starten, HTML, SCORM sowie Link und QR-Code zu jeder App.](grundlagen_uebersicht.jpg)

![Die Ansicht „Tabelle mit Heftbezug“: alle Apps mit Klasse, Leitidee, passenden Heften und Lernwegen.](grundlagen_tabelle.jpg)

**Auf Tablets:** Die HTML-Datei kann auf dem Tablet gespeichert und von dort geöffnet werden, oder die Apps werden direkt über die Übersichtsseite gestartet. Für die dauerhafte Nutzung mit Lernständen sollte immer dasselbe Gerät mit demselben Browser verwendet werden, weil die Daten im Browser gespeichert werden.

**In der Lernplattform:** Das SCORM-Paket wird wie eine Lernaktivität hochgeladen. Die Lernplattform übernimmt dann den Namen des Kindes; Stufen, Sterne und Kompetenzstände werden in der Plattform gespeichert.

**Link und QR-Code zu einer Übung:** In jeder App öffnet das QR-Symbol oben in der Kopfzeile ein Fenster. Dort werden Übung, Stufe und Lernweg gewählt (Kleine Schritte, Standard, Forscher oder „nicht festlegen“), auf Wunsch auch „nur diese Übung“. Unter „Einstellungen der App“ stehen dieselben Einstellungen wie im Zahnrad, zum Beispiel die Rechenart im Rechenstrich oder die Figur im Zahlenstrahl. Was von der Voreinstellung abweicht, nimmt der Link mit; die Beschriftung unter dem QR-Code nennt dann „mit eigenen Einstellungen“. Kinder, die über einen solchen Link üben, haben ihren Lernstand getrennt von der normalen App. Die App zeigt den fertigen Link und den QR-Code. „Link kopieren“ legt den Link in die Zwischenablage, „QR-Code speichern“ speichert den Code mit Beschriftung als Bild, etwa für ein Arbeitsblatt oder den Wochenplan. Der Link führt immer zur Online-Fassung der App. Wer ihn öffnet oder den Code mit dem Tablet scannt, startet direkt die gewählte Übung.

![Link und QR-Code: ① Übung, darunter die Stufe · ② Lernweg · ③ nur diese Übung anbieten · ④ QR-Code mit Beschriftung · ⑤ Link kopieren.](grundlagen_link_qr.jpg)

**Links mit Voreinstellungen:** Hinter die Adresse einer App lassen sich Angaben hängen, etwa für einen Wochenplan oder einen QR-Code. Beispiel: `a3_rechenrahmen100.html?profil=S&modus=rechnen&stufe=4&lock=1`
- `profil=F`, `profil=S` oder `profil=Fuchs` legt das Lernprofil für diese Sitzung fest.
- `modus=…` startet direkt eine Spielvariante. Die Kurzbezeichnung steht in diesem Handbuch bei jeder Variante.
- `stufe=…` wählt die Stufe.
- `lock=1` hält das Kind in dieser Variante (kein Wechsel zu anderen Übungen).
- `runde=…` legt die Zahl der Aufgaben je Runde fest.
- `embed=1` blendet Profilauswahl und Menü aus, etwa zum Einbetten in eine andere Seite.
- `werkzeug=1` öffnet nur das freie Werkzeug der App, zum Beispiel für die digitale Tafel.
- `nichtleser=1` liest alles vor und zeigt Symbole statt Wörter, etwa für Links in Heften der Klasse 1.
- `klasse=1` bis `klasse=4` zeigt zuerst die Stufen dieser Klasse.

**Mehr dazu:** Der Knopf mit den vier Kästchen oben in der Kopfzeile schlägt passende andere Apps vor. Die Links funktionieren, wenn alle Apps im selben Ordner liegen, also in der Online-Fassung und im heruntergeladenen Gesamtpaket.

## Kurse in Moodle und LearningView
**Der Kursbaukasten:** Auf der Übersichtsseite für Lehrkräfte führt der Knopf „Kursbaukasten: Übungen für Moodle“ zu einer eigenen Seite. Dort wird eine App gewählt, dann eine oder mehrere Übungen, auf Wunsch die Stufe („Stufe festhalten“ verhindert Auf- und Absteigen), der Lernweg, die Zahl der Aufgaben je Runde, der Nichtleser-Modus und die Einstellungen der App, zum Beispiel das Verfahren der Subtraktion. Diese Vorgabe steckt fest in der erzeugten Datei: Die Kinder können sie nicht ändern, auch nicht zu Hause. Der Kursbaukasten funktioniert nur über die Internet-Adresse der Apps, er erzeugt die Dateien im Browser und lädt nichts hoch.

![Der Kursbaukasten, hier für die schriftliche Subtraktion: ① Übungen · ② Stufe · ③ Stufe festhalten · ④ Lernweg · ⑤ Einstellungen der App, hier das Verfahren als Pflichtangabe.](grundlagen_baukasten.jpg)

**Drei Ausgaben:**
- „Moodle-Lernpaket (SCORM)“ für Moodle und andere Lernplattformen.
- „HTML-Datei“ zum Verschicken oder Speichern auf dem Tablet.
- „Link kopieren“, etwa für LearningView oder einen Wochenplan.

„Ausprobieren“ öffnet die Übung so, wie die Kinder sie sehen.

![① Aufgaben je Runde · ② Nichtleser-Modus · ③ in Moodle abgeschlossen nach wie vielen Runden · ④ Titel · ⑤ Moodle-Lernpaket · ⑥ HTML-Datei · ⑦ Link kopieren · ⑧ Ausprobieren.](grundlagen_baukasten_download.jpg)

**In Moodle:** Im Kurs „Bearbeiten einschalten“, dann „Aktivität oder Material anlegen“ und **Lernpaket** wählen. Die ZIP-Datei hochladen; der Name kommt aus dem Paket. Bei der Bewertung „Höchste Bewertung“ oder „Letzter Versuch“ wählen. Auf Tablets ist die Darstellung „Neues Fenster“ oft angenehmer. Als Abschlussbedingung eignet sich „Status: abgeschlossen“. Wann ein Paket als abgeschlossen gilt, legt der Kursbaukasten fest: nach einer oder mehreren Runden. Die Punkte entsprechen dem Anteil der Aufgaben, die in der letzten Runde ohne Hilfe richtig waren. Moodle übernimmt den Vornamen des Kindes und speichert Stufen und Sterne, deshalb gilt der Lernstand in der Schule und zu Hause.

**Ein Kurs mit mehreren Übungen:** Jede App wird ein eigenes Lernpaket. Für einen Kurs werden mehrere Pakete nacheinander angelegt, etwa „Ergänzen bis 1000“ und danach „Probe“. Für ein Förderkind kann ein eigenes Paket mit kleineren Schritten und fester Stufe entstehen.

**In LearningView:** Die Apps arbeiten mit LearningView zusammen. Dann speichert LearningView den Lernstand jedes Kindes, und die Lehrkraft sieht die Ergebnisse der ganzen Klasse.
- **Aufgabe anlegen:** Die HTML-Datei der App (Übersichtsseite, Knopf „HTML“) als Anhang einer Aufgabe hochladen. Als Abgabeform „keine“ wählen. Pro Aufgabe nur eine App anhängen.
- **Einstellen:** Im Aufgaben-Editor erscheint neben „Inhalt anzeigen“ der Knopf „Einstellungen“. Dort werden Übungen, Stufe (auf Wunsch festgehalten), Lernweg, Aufgaben je Runde, der Nichtleser-Modus und die Einstellungen der App gewählt. Gespeichert wird automatisch; LearningView übernimmt die Einstellung beim Speichern der Aufgabe. Ohne Auswahl stehen alle Übungen offen. Bei Aufgaben mit Niveaustufen gilt die Einstellung je Niveau, so können Kinder mit kleinen Schritten und Forscherkinder dieselbe Aufgabe in verschiedenen Fassungen bekommen.
- **Üben:** Das Kind öffnet die Aufgabe und übt sofort, ohne Profilwahl. Ist kein Lernweg festgelegt, wählt es beim ersten Start selbst. Stufen, Sterne und Protokoll speichert LearningView, deshalb gilt der Stand auf jedem Gerät. Nach jeder Runde meldet die App den Anteil der Aufgaben, die ohne Hilfe richtig waren; LearningView zeigt ihn als Prozentwert auf der Aufgabenkachel.
- **Klassenübersicht:** Öffnet die Lehrkraft die Aufgabe im Kurs ohne ausgewähltes Kind, zeigt die App alle Kinder mit ihrer Einstufung je Kompetenz. Ein Tipp auf einen Namen öffnet die Auswertung dieses Kindes mit Fehlertypen. Beim ersten Mal fragt LearningView, ob die Lernstände an die App übergeben werden dürfen.
- **Lösung eines Kindes:** In der Einzelansicht zeigt die App die Auswertung des gewählten Kindes, nur zum Lesen.
- **Grenzen:** In LearningView gibt es keinen Bereich für Lehrkräfte in der App, keinen QR-Code, keine Links zu anderen Apps und keinen CSV-Export. Dateien aus dem Kursbaukasten laufen ebenfalls, ihre Vorgaben sind dann aber fest. Die Anbindung ist neu: Bitte zuerst mit einer Testaufgabe ausprobieren.

Ein Link oder eine HTML-Datei, die nur als Material in den Förderplan aufgenommen wird, speichert den Lernstand weiterhin auf dem jeweiligen Gerät.

## So ist jede App aufgebaut
Nach dem Start wählt das Kind sein Tier (sein Profil) oder tippt auf „Gast“. Ein Gast wählt danach, wie er üben möchte: Kleine Schritte, Standard oder Forscher. Auf der Startseite der App wählt das Kind eine Übung und eine Stufe und tippt auf „Los“. Eine Runde besteht aus mehreren Aufgaben, oben zeigen Punkte den Fortschritt. Am Ende gibt es eine kurze Rückmeldung und bis zu drei Sterne für den eigenen Fortschritt. Aufgaben, die nur mit Hilfe gelöst wurden, kommen am Ende der Runde noch einmal in veränderter Form.

![Die Profilauswahl: ① jedes Kind tippt auf sein Tier · ② Gast für Kinder ohne eigenes Profil.](grundlagen_app_profile.jpg)

![Die Startseite einer App: ① Übung wählen · ② Stufe wählen · ③ Los · ④ Hilfe · ⑤ Link und QR-Code zu einer Übung · ⑥ Mehr dazu: passende andere Apps · ⑦ Zahnrad für Lehrkräfte.](grundlagen_app_start.jpg)

![Während der Runde: ① Punkte zeigen, wie viele Aufgaben geschafft sind · ② Hilfe.](grundlagen_app_runde.jpg)

Oben rechts gibt es immer einen Knopf für Hilfe. Bei jedem Text gibt es einen Knopf zum Vorlesen, sofern das Gerät eine deutsche Stimme hat. Das Zahnrad führt, drei Sekunden gedrückt gehalten, in den Bereich für Lehrkräfte.

Manche Spielvarianten sind keine Runden, sondern Werkzeuge oder Spiele: Freie Werkzeuge zum Erkunden haben keine Aufgaben und keine Wertung. Partnerspiele sind für zwei Kinder an einem Gerät gedacht. Spiele mit Zeit sind gekennzeichnet und lassen sich abschalten.

## Drei Lernwege: Kleine Schritte, Standard, Forscher
Jedes Kind übt in einem von drei Lernprofilen. Die Lehrkraft stellt es im Bereich für Lehrkräfte ein; ein Kind sieht nur seine eigenen Inhalte, ein öffentliches „Level“ gibt es nicht.

![Ein Gast wählt selbst, wie er üben möchte. Kinder mit eigenem Profil üben im Lernweg, den die Lehrkraft eingestellt hat.](grundlagen_app_lernweg.jpg)

**Kleine Schritte (lila Eule)** entspricht den F-Heften:
- 5 Aufgaben je Runde.
- Die Aufgaben werden automatisch vorgelesen.
- Vor der Runde zeigt die App ein gelöstes Beispiel („So geht es“).
- Spiele mit Zeit sind ausgeblendet.
- Das Material bleibt häufiger sichtbar, die Zahlen sind kleiner.
- Für einen Stufenaufstieg braucht es 9 von 10 Aufgaben ohne Hilfe. Auf Wunsch gibt die Lehrkraft den Aufstieg frei.

**Standard (graue Eule)** entspricht den Standardheften:
- 8 Aufgaben je Runde.
- Material ist abrufbar.
- Alle Stufen stehen offen.
- Für einen Stufenaufstieg braucht es 8 von 10 Aufgaben ohne Hilfe.

**Forscher (Fuchs)** entspricht der Fuchs-Reihe:
- Gleicher Zahlenraum, aber anspruchsvollere Aufgaben.
- 6 Aufgaben je Runde.
- Zusätzlich gibt es die Forscheraufgaben: alle Lösungen finden, begründen, Behauptungen prüfen, eigene Aufgaben erfinden.
- Material ist öfter verdeckt.

Die Rundengrößen lassen sich im Bereich für Lehrkräfte ändern. Viele Apps passen außerdem Aufgaben und Hilfen an das Profil an; das ist bei den Spielvarianten beschrieben.

## Rückmeldung ohne Rot
Die Rückmeldung ist in allen Apps gleich, damit die Kinder ein einheitliches System erleben:
- **Richtig:** grüne Markierung und ein kurzes, sachbezogenes Lob, zum Beispiel „Du hast die 10 voll gemacht.“
- **Falsch, erster Versuch:** orange Umrandung und „Schau noch einmal genau hin.“ Es gibt kein Rot, kein Kreuz und keinen Fehlerton.
- **Falsch, zweiter Versuch:** eine Hilfe passend zur Aufgabe, zum Beispiel Material einblenden oder einen Teilschritt vorgeben.
- **Falsch, dritter Versuch:** Die App zeigt die Lösung mit dem Weg, meist am Material. Das Kind bestätigt mit „Verstanden“. Die Aufgabe zählt als „mit Hilfe gelöst“ und kommt später noch einmal.

Der Hilfe-Knopf funktioniert genauso: einmal tippen für die Hilfe, zweimal tippen für die Lösung mit Weg.

![Falsch im ersten Versuch: orange Umrandung und die Bitte, noch einmal genau hinzuschauen.](grundlagen_app_falsch.jpg)

![Falsch im zweiten Versuch: Die App gibt eine Hilfe passend zur Aufgabe.](grundlagen_app_hilfe.jpg)

## Vom Handeln zum Automatisieren
Die Apps mit Anschauungsmitteln folgen dem Vier-Phasen-Modell der Ablösung vom Material (nach Wartha und Schulz). Die Phase steht in diesem Handbuch bei jeder Spielvariante.
- **Phase 1, Handeln am Material:** Das Kind schiebt, legt oder streicht selbst. Die App schreibt Zahl und Aufgabe mit.
- **Phase 2, Beschreiben mit Sicht auf das Material:** Das Kind sagt, was zu tun ist; die App führt es aus.
- **Phase 3, Beschreiben ohne Sicht:** Das Material liegt unter einem Tuch („Augen zu“). Das Kind stellt sich die Handlung vor und antwortet; danach wird zur Kontrolle aufgedeckt.
- **Phase 4, symbolisch:** Das Kind rechnet ohne Material; das Material gibt es nur noch als Hilfe.

Der Abdeck-Modus ist das wichtigste didaktische Merkmal der Apps gegenüber dem Papierheft. Er macht den Schritt vom Handeln zum Vorstellen gezielt übbar.

Weitere Grundsätze gelten in allen Apps: Strukturen statt Zählen (Kraft der Fünf und der Zehn, Blitzblick), Darstellungswechsel zwischen Handlung, Bild, Zahl und Sprache, Verstehen vor Automatisieren und produktives Üben mit der Frage „Was fällt dir auf? Warum ist das so?“.

## Anforderungsbereiche
Jede Spielvariante ist einem Anforderungsbereich der Bildungsstandards zugeordnet:
- **AB I, Reproduzieren:** Grundwissen und Routinen anwenden.
- **AB II, Zusammenhänge herstellen:** Beziehungen erkennen und nutzen.
- **AB III, Verallgemeinern und Reflektieren:** begründen, verallgemeinern, eigene Aufgaben erfinden.

Die Forscheraufgaben liegen in den Bereichen II und III.

## Stufen und Stufenaufstieg
Jede App hat mehrere Stufen, die aufeinander aufbauen, zum Beispiel vom Zahlenraum bis 20 bis zum Zahlenraum bis 1000. Bei jeder App sind die Stufen in diesem Handbuch aufgeführt. Eine Spielvariante nutzt nur die Stufen, die zu ihr passen.

Am Ende einer Runde schlägt die App die nächste Stufe vor, wenn von den letzten 10 Aufgaben dieser Stufe mindestens 8 ohne Hilfe richtig waren (im Profil „Kleine Schritte“ 9). War eine Runde schwach (unter 50 Prozent), bietet die App eine leichtere Stufe an. Die Lehrkraft kann Stufen für einzelne Kinder sperren und im Profil „Kleine Schritte“ verlangen, dass sie jeden Aufstieg freigibt. Kinder, die bereit für die nächste Stufe sind, werden dann im Bereich für Lehrkräfte angezeigt.

![Ende einer Runde: Sterne für den eigenen Fortschritt, eine sachbezogene Rückmeldung und der Vorschlag, die nächste Stufe zu probieren.](grundlagen_app_ergebnis.jpg)

## Der Bereich für Lehrkräfte
**Zugang:** Das Zahnrad oben rechts drei Sekunden gedrückt halten und eine kleine Einmaleinsaufgabe lösen. Das ist eine Kindersicherung, kein Passwortschutz.

![① Zugang zum Bereich für Lehrkräfte mit einer Einmaleinsaufgabe.](grundlagen_lk_zugang.jpg)

**Reiter „Kinder“:** Kinder mit Vornamen oder Spitznamen anlegen (keine Nachnamen), Tiersymbol, Lernprofil und Klasse wählen, Stufen freigeben oder sperren. Hier wird auch das Lernprofil für Gäste festgelegt. Mit der Klasse zeigt der Startbildschirm zuerst die Stufen dieser Klasse und der Klasse darunter; „Mehr Stufen“ zeigt alle.

![Reiter „Kinder“: ① Symbol, Name, Lernprofil und Klasse je Kind · ② liest noch nicht · ③ freigegebene Stufen · ④ ein neues Kind anlegen.](grundlagen_lk_kinder.jpg)

**Kinder, die noch nicht lesen:** Für Kinder der Klasse 1 ist „liest noch nicht“ automatisch angehakt; das lässt sich je Kind ändern. Dann liest die App jede Aufgabe und jede Rückmeldung vor, Knöpfe zeigen Symbole (▶ los, ✓ fertig, ↺ noch einmal), und die Übungen haben Bilder: Das erste Tippen sagt, was die Übung ist, das zweite startet sie. Dafür braucht das Gerät eine deutsche Vorlesestimme. Fehlt sie, zeigt der Bereich für Lehrkräfte, wie man sie installiert.

![Die Startseite im Nichtleser-Modus: Bilder bei den Übungen und das Symbol ▶ statt „Los“.](grundlagen_app_nichtleser.jpg)

**Reiter „Auswertung“:** Für jedes Kind die Einstufung je Kompetenz, der Verlauf und die häufigsten Fehlertypen mit Beispielen. Dazu Verweise auf passende Hefte zum Wiederholen, mit aktueller Heftnummer und Titel. Hat die Lehrkraft Sprachaufnahmen erlaubt, stehen hier auch die aufgenommenen Begründungen zum Anhören und Löschen.

![Reiter „Auswertung“ mit Beispieldaten: ① Kind wählen · ② Einstufung je Kompetenz mit Verlauf und passenden Heften zum Wiederholen.](grundlagen_lk_auswertung.jpg)

**Reiter „Klasse“:** Alle Kinder und Kompetenzen in einer Übersicht.

![Reiter „Klasse“: alle Kinder und Kompetenzen auf einen Blick (Beispieldaten).](grundlagen_lk_klasse.jpg)

**Reiter „Einstellungen“:** Aufgaben je Runde, Vorlesen und Ton, Ziffernblock links oder rechts, Spiele mit Zeit erlauben, Freigabe des Aufstiegs im Profil „Kleine Schritte“, einzelne Übungen ein- oder ausschalten. Dazu kommen die Einstellungen der jeweiligen App, etwa Kugelfarben am Rechenrahmen oder das Verfahren der schriftlichen Subtraktion.

![Reiter „Einstellungen“: Rundenlänge je Lernweg, Vorlesen und Ton und weiter unten die Übungen und die Einstellungen der App.](grundlagen_lk_einstellungen.jpg)

**Reiter „Daten“:** Bildnachweis (bei Apps mit Bildern von symbole.urff.app), Auswertung als CSV-Tabelle exportieren, alles als Sicherung speichern, die Klassenliste exportieren und in eine andere App übernehmen, Ergebnisse oder alles zurücksetzen.

![Reiter „Daten“: Export als Tabelle oder Sicherung, Import der Klassenliste, Zurücksetzen.](grundlagen_lk_daten.jpg)

Die Einstellungen gelten für das Gerät und den Browser. Wer mehrere Tablets nutzt, legt die Klassenliste einmal an und überträgt sie mit „Nur Klassenliste“ auf die anderen Geräte und in andere Apps.

## Diagnose
Jede App protokolliert für jede Aufgabe, ob sie ohne Hilfe, mit Hilfe oder gar nicht gelöst wurde, wie lange das Kind brauchte und welcher Fehlertyp vorlag. Die Fehlertypen sind für jede App festgelegt, zum Beispiel Zahlendreher, Zählfehler um eins oder vergessener Übertrag. Daraus ergibt sich je Kompetenz eine Einstufung wie in den Auswertungsbögen der Diagnosetests:
- **sicher:** mindestens 80 Prozent ohne Hilfe richtig
- **teilweise sicher:** 50 bis 79 Prozent
- **Förderbedarf:** unter 50 Prozent

Grundlage sind die letzten 20 Aufgaben je Kompetenz. Bei weniger als 10 Aufgaben steht „noch zu wenig Daten“. Manche Apps erfassen außerdem Beobachtungen bei richtigen Antworten, etwa dass ein Kind Kugeln einzeln schiebt statt in Gruppen. Das ist ein Hinweis auf zählendes Rechnen.

![Die häufigsten Fehlertypen eines Kindes mit Beispielen, hier Zahlendreher am Rechenrahmen (Beispieldaten).](grundlagen_lk_fehler.jpg)

## Datenschutz
Die Apps übertragen nichts ins Internet. Alle Daten bleiben im Browser des Geräts: Vorname oder Spitzname, Tiersymbol, Einstellungen und Arbeitsergebnisse. Nachnamen sollen nicht eingetragen werden. Im privaten Modus des Browsers oder beim Start per Doppelklick in Safari kann der Browser nichts dauerhaft speichern; die App weist im Bereich für Lehrkräfte darauf hin. Im SCORM-Paket speichert die Lernplattform den Arbeitsstand. In einer LearningView-Aufgabe speichert LearningView den Arbeitsstand. Die App erhält beim Üben keinen Namen; Namen sieht nur die Lehrkraft in der Klassenübersicht, nachdem sie die Übergabe in LearningView erlaubt hat. Sprachaufnahmen sind ausgeschaltet, bis die Lehrkraft sie erlaubt. Sie bleiben auf dem Gerät, werden nie exportiert und nicht an eine Lernplattform übertragen.

## Zeichen in diesem Handbuch
Bei jeder Spielvariante stehen kurze Angaben:
- **Kurzname** für Links mit `modus=…`
- **Phase** 1 bis 4 der Ablösung vom Material
- **AB** Anforderungsbereich I, II oder III
- **Stufen**, in denen die Variante vorkommt
- **Profile**, für die sie freigegeben ist: Kleine Schritte, Standard, Forscher
- **zu zweit:** Partnerspiel an einem Gerät
- **mit Zeit:** Spielform mit Zeit, im Profil „Kleine Schritte“ ausgeblendet
- **Werkzeug:** freie Form ohne Wertung

## Lizenz
Die Lernapps, ihre Texte, die Maskottchen und dieses Handbuch sind gemeinfrei nach CC0 1.0. Sie dürfen ohne Nachfrage und ohne Namensnennung genutzt, verändert und weitergegeben werden. Die eingebettete Schrift beruht auf Andika New Basic von SIL International und steht unter der SIL Open Font License 1.1. Der Quelltext liegt offen auf GitHub.
