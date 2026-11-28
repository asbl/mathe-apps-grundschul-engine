/* E6 Sachaufgaben – Datenbank der Sachsituationen (Abnahme: mindestens 120 Situationen mit Variablen).
   Eine Zeile je Situation:  Typ | Einheit | Text | Frage | Antwortsatz
   Platzhalter: {N}, {M} Namen · {a}, {b}, {c} Zahlen · ___ Lücke im Antwortsatz
   Typen (Rechnung): P a + b · M a − b · V a − b (Vergleich) · W a + b (Signalwort „weniger“ führt in die Irre) · U a − b (Signalwort „mehr“ führt in die Irre)
                     E b − a (Ergänzen) · X a · b · D a : b · Z a + b − c (zwei Schritte) · Y a · b + c (zwei Schritte) */
(function (g) {
  'use strict';
  g.LA_E6_DB = `
P||{N} hat {a} Murmeln. {M} schenkt {N} {b} Murmeln dazu.|Wie viele Murmeln hat {N} jetzt?|{N} hat jetzt ___ Murmeln.
P||Im Bus sitzen {a} Kinder. An der Haltestelle steigen {b} Kinder ein.|Wie viele Kinder sind jetzt im Bus?|Im Bus sind jetzt ___ Kinder.
P||{N} sammelt {a} Kastanien. {M} sammelt {b} Kastanien.|Wie viele Kastanien haben sie zusammen?|Zusammen haben sie ___ Kastanien.
P||Auf dem Teich schwimmen {a} Enten. {b} Enten kommen dazu.|Wie viele Enten schwimmen jetzt auf dem Teich?|Jetzt schwimmen ___ Enten auf dem Teich.
P||In der Vase stehen {a} rote Blumen und {b} gelbe Blumen.|Wie viele Blumen stehen in der Vase?|In der Vase stehen ___ Blumen.
P||{N} hat {a} Sticker im Heft. Heute klebt {N} {b} neue Sticker ein.|Wie viele Sticker sind jetzt im Heft?|Im Heft sind jetzt ___ Sticker.
P|€|{N} hat {a} € gespart. Zum Geburtstag bekommt {N} {b} €.|Wie viel Geld hat {N} jetzt?|{N} hat jetzt ___ €.
P|m|{N} läuft erst {a} m und dann noch {b} m.|Wie weit läuft {N} insgesamt?|{N} läuft insgesamt ___ m.
P|min|{N} liest am Morgen {a} min und am Abend {b} min.|Wie lange liest {N} an diesem Tag?|{N} liest ___ min.
P|kg|Im Korb liegen {a} kg Äpfel und {b} kg Birnen.|Wie schwer ist das Obst zusammen?|Das Obst wiegt zusammen ___ kg.
P||Im Regal stehen {a} Bücher. {N} stellt {b} Bücher dazu.|Wie viele Bücher stehen jetzt im Regal?|Im Regal stehen jetzt ___ Bücher.
P||Am Vormittag kommen {a} Besucher in den Zoo, am Nachmittag {b} Besucher.|Wie viele Besucher kommen an diesem Tag?|An diesem Tag kommen ___ Besucher.
M||{N} hat {a} Bonbons. {N} gibt {M} {b} Bonbons ab.|Wie viele Bonbons hat {N} noch?|{N} hat noch ___ Bonbons.
M||Auf dem Baum sitzen {a} Vögel. {b} Vögel fliegen weg.|Wie viele Vögel sitzen noch auf dem Baum?|Auf dem Baum sitzen noch ___ Vögel.
M||Im Bus sitzen {a} Kinder. An der Schule steigen {b} Kinder aus.|Wie viele Kinder sind noch im Bus?|Im Bus sind noch ___ Kinder.
M||In der Packung sind {a} Kekse. {N} isst {b} Kekse.|Wie viele Kekse sind noch in der Packung?|In der Packung sind noch ___ Kekse.
M||{N} hat {a} Luftballons. {b} Luftballons platzen.|Wie viele Luftballons bleiben übrig?|Es bleiben ___ Luftballons übrig.
M||Im Stall stehen {a} Schafe. {b} Schafe laufen auf die Wiese.|Wie viele Schafe stehen noch im Stall?|Im Stall stehen noch ___ Schafe.
M|€|{N} hat {a} €. {N} kauft ein Spiel für {b} €.|Wie viel Geld hat {N} noch?|{N} hat noch ___ €.
M|m|Das Seil ist {a} m lang. {N} schneidet {b} m ab.|Wie lang ist das Seil jetzt?|Das Seil ist jetzt ___ m lang.
M|l|Im Fass sind {a} l Wasser. {N} schöpft {b} l heraus.|Wie viel Wasser ist noch im Fass?|Im Fass sind noch ___ l Wasser.
M|min|Der Film dauert {a} min. {N} hat schon {b} min gesehen.|Wie lange dauert der Film noch?|Der Film dauert noch ___ min.
M||Im Parkhaus stehen {a} Autos. {b} Autos fahren hinaus.|Wie viele Autos stehen noch im Parkhaus?|Im Parkhaus stehen noch ___ Autos.
M||{N} hat {a} Seiten im Heft. {b} Seiten sind schon voll.|Wie viele Seiten sind noch frei?|Es sind noch ___ Seiten frei.
V||{N} hat {a} Sammelkarten. {M} hat {b} Sammelkarten.|Wie viele Karten hat {N} mehr als {M}?|{N} hat ___ Karten mehr als {M}.
V||Im roten Korb liegen {a} Äpfel, im blauen Korb {b} Äpfel.|Wie viele Äpfel liegen im roten Korb mehr?|Im roten Korb liegen ___ Äpfel mehr.
V||Klasse 2a hat {a} Kinder. Klasse 2b hat {b} Kinder.|Wie viele Kinder hat die 2a mehr als die 2b?|Die 2a hat ___ Kinder mehr.
V||{N} springt {a} Mal mit dem Seil. {M} springt {b} Mal.|Wie groß ist der Unterschied?|Der Unterschied ist ___ Sprünge.
V|cm|{N} ist {a} cm groß. {M} ist {b} cm groß.|Wie viel größer ist {N} als {M}?|{N} ist ___ cm größer als {M}.
V|€|Der Ball kostet {a} €. Das Buch kostet {b} €.|Wie viel teurer ist der Ball als das Buch?|Der Ball ist ___ € teurer.
V|m|Der rote Turm ist {a} m hoch. Der graue Turm ist {b} m hoch.|Wie viel höher ist der rote Turm?|Der rote Turm ist ___ m höher.
V|kg|Der Hund wiegt {a} kg. Die Katze wiegt {b} kg.|Wie viel schwerer ist der Hund?|Der Hund ist ___ kg schwerer.
V||Am Montag kommen {a} Kinder in die Bücherei, am Dienstag {b} Kinder.|Wie viele Kinder kommen am Montag mehr?|Am Montag kommen ___ Kinder mehr.
V|min|{N} braucht {a} min für den Schulweg. {M} braucht {b} min.|Wie viel länger braucht {N}?|{N} braucht ___ min länger.
V||Auf der großen Wiese stehen {a} Kühe, auf der kleinen Wiese {b} Kühe.|Wie viele Kühe stehen auf der großen Wiese mehr?|Auf der großen Wiese stehen ___ Kühe mehr.
V||{N} hat {a} Punkte im Spiel. {M} hat {b} Punkte.|Wie viele Punkte liegt {N} vorn?|{N} liegt ___ Punkte vorn.
W||{N} hat {a} Murmeln. Das sind {b} Murmeln weniger, als {M} hat.|Wie viele Murmeln hat {M}?|{M} hat ___ Murmeln.
W||Im kleinen Bus sitzen {a} Kinder. Das sind {b} weniger als im großen Bus.|Wie viele Kinder sitzen im großen Bus?|Im großen Bus sitzen ___ Kinder.
W||{N} hat {a} Sticker. {N} hat {b} Sticker weniger als {M}.|Wie viele Sticker hat {M}?|{M} hat ___ Sticker.
W|€|Das Heft kostet {a} €. Es kostet {b} € weniger als das Buch.|Wie viel kostet das Buch?|Das Buch kostet ___ €.
W|cm|{N} ist {a} cm groß. {N} ist {b} cm kleiner als {M}.|Wie groß ist {M}?|{M} ist ___ cm groß.
W||Heute sind {a} Kinder im Schwimmbad. Das sind {b} weniger als gestern.|Wie viele Kinder waren gestern im Schwimmbad?|Gestern waren ___ Kinder im Schwimmbad.
W|m|Der Weg zur Schule ist {a} m lang. Er ist {b} m kürzer als der Weg zum Sportplatz.|Wie lang ist der Weg zum Sportplatz?|Der Weg zum Sportplatz ist ___ m lang.
W||{N} hat {a} Bücher gelesen. Das sind {b} weniger, als {M} gelesen hat.|Wie viele Bücher hat {M} gelesen?|{M} hat ___ Bücher gelesen.
W|kg|Der kleine Sack wiegt {a} kg. Er ist {b} kg leichter als der große Sack.|Wie schwer ist der große Sack?|Der große Sack wiegt ___ kg.
W||Im Winter kommen {a} Besucher. Das sind {b} weniger als im Sommer.|Wie viele Besucher kommen im Sommer?|Im Sommer kommen ___ Besucher.
W|min|{N} übt {a} min Flöte. Das sind {b} min weniger, als {M} übt.|Wie lange übt {M}?|{M} übt ___ min.
W||Auf dem unteren Brett stehen {a} Gläser. Das sind {b} weniger als auf dem oberen Brett.|Wie viele Gläser stehen auf dem oberen Brett?|Auf dem oberen Brett stehen ___ Gläser.
U||{N} hat {a} Murmeln. Das sind {b} Murmeln mehr, als {M} hat.|Wie viele Murmeln hat {M}?|{M} hat ___ Murmeln.
U||Im großen Bus sitzen {a} Kinder. Das sind {b} mehr als im kleinen Bus.|Wie viele Kinder sitzen im kleinen Bus?|Im kleinen Bus sitzen ___ Kinder.
U||{N} hat {a} Sticker. {N} hat {b} Sticker mehr als {M}.|Wie viele Sticker hat {M}?|{M} hat ___ Sticker.
U|€|Das Buch kostet {a} €. Es kostet {b} € mehr als das Heft.|Wie viel kostet das Heft?|Das Heft kostet ___ €.
U|cm|{N} ist {a} cm groß. {N} ist {b} cm größer als {M}.|Wie groß ist {M}?|{M} ist ___ cm groß.
U||Heute sind {a} Kinder im Schwimmbad. Das sind {b} mehr als gestern.|Wie viele Kinder waren gestern im Schwimmbad?|Gestern waren ___ Kinder im Schwimmbad.
U|m|Der Weg zum Sportplatz ist {a} m lang. Er ist {b} m länger als der Weg zur Schule.|Wie lang ist der Weg zur Schule?|Der Weg zur Schule ist ___ m lang.
U||{N} hat {a} Bücher gelesen. Das sind {b} mehr, als {M} gelesen hat.|Wie viele Bücher hat {M} gelesen?|{M} hat ___ Bücher gelesen.
U|kg|Der große Sack wiegt {a} kg. Er ist {b} kg schwerer als der kleine Sack.|Wie schwer ist der kleine Sack?|Der kleine Sack wiegt ___ kg.
U||Im Sommer kommen {a} Besucher. Das sind {b} mehr als im Winter.|Wie viele Besucher kommen im Winter?|Im Winter kommen ___ Besucher.
U|min|{N} übt {a} min Flöte. Das sind {b} min mehr, als {M} übt.|Wie lange übt {M}?|{M} übt ___ min.
U||Auf dem oberen Brett stehen {a} Gläser. Das sind {b} mehr als auf dem unteren Brett.|Wie viele Gläser stehen auf dem unteren Brett?|Auf dem unteren Brett stehen ___ Gläser.
E||{N} hat schon {a} Sammelbilder. Ins Album passen {b} Bilder.|Wie viele Bilder fehlen {N} noch?|{N} fehlen noch ___ Bilder.
E||Im Bus sind {a} Plätze besetzt. Der Bus hat {b} Plätze.|Wie viele Plätze sind noch frei?|Es sind noch ___ Plätze frei.
E|€|{N} hat {a} € gespart. Der Roller kostet {b} €.|Wie viel Geld fehlt {N} noch?|{N} fehlen noch ___ €.
E||{N} hat {a} Seiten gelesen. Das Buch hat {b} Seiten.|Wie viele Seiten muss {N} noch lesen?|{N} muss noch ___ Seiten lesen.
E|m|{N} ist schon {a} m geschwommen. Die Bahn ist {b} m lang.|Wie weit muss {N} noch schwimmen?|{N} muss noch ___ m schwimmen.
E||Auf dem Blech liegen {a} Brötchen. Es passen {b} Brötchen darauf.|Wie viele Brötchen passen noch auf das Blech?|Es passen noch ___ Brötchen auf das Blech.
E||{N} hat {a} Perlen aufgefädelt. Die Kette soll {b} Perlen haben.|Wie viele Perlen fehlen noch?|Es fehlen noch ___ Perlen.
E|min|Die Pause dauert {b} min. {a} min sind schon vorbei.|Wie lange dauert die Pause noch?|Die Pause dauert noch ___ min.
E||Im Saal stehen {a} Stühle. Es kommen {b} Gäste.|Wie viele Stühle fehlen noch?|Es fehlen noch ___ Stühle.
E|l|In der Wanne sind {a} l Wasser. Die Wanne fasst {b} l.|Wie viel Wasser passt noch hinein?|Es passen noch ___ l Wasser hinein.
E||{N} hat {a} Punkte. Für den Preis braucht man {b} Punkte.|Wie viele Punkte fehlen {N} noch?|{N} fehlen noch ___ Punkte.
E|kg|Auf der Waage liegen {a} kg Kartoffeln. {N} braucht {b} kg.|Wie viel muss {N} noch dazulegen?|{N} muss noch ___ kg dazulegen.
X||{N} kauft {a} Tüten. In jeder Tüte sind {b} Bonbons.|Wie viele Bonbons sind das zusammen?|Das sind zusammen ___ Bonbons.
X||Im Klassenraum stehen {a} Tische. An jedem Tisch sitzen {b} Kinder.|Wie viele Kinder sitzen an den Tischen?|An den Tischen sitzen ___ Kinder.
X||{N} klebt {a} Reihen Sticker. In jeder Reihe sind {b} Sticker.|Wie viele Sticker klebt {N}?|{N} klebt ___ Sticker.
X|€|{N} kauft {a} Hefte. Jedes Heft kostet {b} €.|Wie viel bezahlt {N}?|{N} bezahlt ___ €.
X||Im Regal stehen {a} Kisten. In jeder Kiste liegen {b} Bälle.|Wie viele Bälle sind das?|Das sind ___ Bälle.
X|min|{N} übt an {a} Tagen. Jeden Tag übt {N} {b} min.|Wie lange übt {N} insgesamt?|{N} übt insgesamt ___ min.
X||Auf dem Parkplatz stehen {a} Autos. Jedes Auto hat {b} Räder.|Wie viele Räder sind das?|Das sind ___ Räder.
X|m|{N} läuft {a} Runden. Eine Runde ist {b} m lang.|Wie weit läuft {N}?|{N} läuft ___ m.
X||{N} backt {a} Bleche Kekse. Auf jedem Blech liegen {b} Kekse.|Wie viele Kekse backt {N}?|{N} backt ___ Kekse.
X||In der Bücherei stehen {a} Regale. In jedem Regal sind {b} Bücher.|Wie viele Bücher sind das?|Das sind ___ Bücher.
X|kg|{N} trägt {a} Säcke. Jeder Sack wiegt {b} kg.|Wie viel trägt {N} insgesamt?|{N} trägt insgesamt ___ kg.
X||Im Garten sind {a} Beete. In jedem Beet wachsen {b} Tulpen.|Wie viele Tulpen wachsen im Garten?|Im Garten wachsen ___ Tulpen.
D||{N} verteilt {a} Bonbons gerecht an {b} Kinder.|Wie viele Bonbons bekommt jedes Kind?|Jedes Kind bekommt ___ Bonbons.
D||{a} Kinder bilden Gruppen. In jeder Gruppe sind {b} Kinder.|Wie viele Gruppen gibt es?|Es gibt ___ Gruppen.
D||{N} packt {a} Äpfel in Tüten. In jede Tüte kommen {b} Äpfel.|Wie viele Tüten braucht {N}?|{N} braucht ___ Tüten.
D|€|{b} Freunde bezahlen zusammen {a} €. Jeder bezahlt gleich viel.|Wie viel bezahlt jeder?|Jeder bezahlt ___ €.
D||{a} Eier werden in Schachteln gelegt. In jede Schachtel passen {b} Eier.|Wie viele Schachteln werden voll?|Es werden ___ Schachteln voll.
D||{N} teilt {a} Karten an {b} Spieler aus. Jeder bekommt gleich viele.|Wie viele Karten bekommt jeder Spieler?|Jeder Spieler bekommt ___ Karten.
D|m|Ein Band ist {a} m lang. {N} schneidet es in {b} gleich lange Stücke.|Wie lang ist ein Stück?|Ein Stück ist ___ m lang.
D||{a} Stühle werden in Reihen gestellt. In jeder Reihe stehen {b} Stühle.|Wie viele Reihen gibt es?|Es gibt ___ Reihen.
D|min|{N} hat {a} min Zeit für {b} Aufgaben. Jede Aufgabe soll gleich lange dauern.|Wie viel Zeit hat {N} für eine Aufgabe?|{N} hat ___ min für eine Aufgabe.
D||{a} Blumen werden zu Sträußen gebunden. Jeder Strauß hat {b} Blumen.|Wie viele Sträuße gibt es?|Es gibt ___ Sträuße.
D|kg|{a} kg Mehl werden gleichmäßig in {b} Tüten gefüllt.|Wie viel Mehl ist in einer Tüte?|In einer Tüte sind ___ kg Mehl.
D||{N} klebt {a} Fotos ins Album. Auf jede Seite passen {b} Fotos.|Wie viele Seiten braucht {N}?|{N} braucht ___ Seiten.
Z||Im Bus sitzen {a} Kinder. Es steigen {b} Kinder ein und {c} Kinder aus.|Wie viele Kinder sind jetzt im Bus?|Im Bus sind jetzt ___ Kinder.
Z||{N} hat {a} Murmeln. {N} gewinnt {b} Murmeln und verliert dann {c} Murmeln.|Wie viele Murmeln hat {N} jetzt?|{N} hat jetzt ___ Murmeln.
Z|€|{N} hat {a} € gespart und bekommt {b} € dazu. Dann kauft {N} ein Buch für {c} €.|Wie viel Geld hat {N} noch?|{N} hat noch ___ €.
Z||Im Regal stehen {a} Bücher. {N} stellt {b} Bücher dazu und leiht {c} Bücher aus.|Wie viele Bücher stehen jetzt im Regal?|Im Regal stehen jetzt ___ Bücher.
Z||Auf der Wiese sind {a} Schafe. {b} Schafe kommen dazu, {c} Schafe gehen in den Stall.|Wie viele Schafe sind noch auf der Wiese?|Auf der Wiese sind noch ___ Schafe.
Z||{N} hat {a} Sticker. {M} schenkt {N} {b} Sticker. {N} klebt {c} Sticker ins Heft.|Wie viele Sticker hat {N} noch übrig?|{N} hat noch ___ Sticker übrig.
Z|l|Im Fass sind {a} l Wasser. Es regnet {b} l dazu. {N} gießt mit {c} l die Blumen.|Wie viel Wasser ist noch im Fass?|Im Fass sind noch ___ l Wasser.
Z||Im Parkhaus stehen {a} Autos. {b} Autos fahren hinein und {c} Autos fahren hinaus.|Wie viele Autos stehen jetzt im Parkhaus?|Im Parkhaus stehen jetzt ___ Autos.
Z||In der Kiste liegen {a} Äpfel. {N} legt {b} Äpfel dazu. Die Klasse isst {c} Äpfel.|Wie viele Äpfel liegen noch in der Kiste?|In der Kiste liegen noch ___ Äpfel.
Z|m|{N} wandert {a} m bergauf und dann {b} m weiter. Danach geht {N} {c} m zurück.|Wie weit ist {N} vom Start entfernt?|{N} ist ___ m vom Start entfernt.
Z||Im Kino sitzen {a} Leute. {b} Leute kommen noch, {c} Leute gehen früher.|Wie viele Leute sitzen am Ende im Kino?|Am Ende sitzen ___ Leute im Kino.
Z||{N} hat {a} Punkte. In der zweiten Runde kommen {b} Punkte dazu, in der dritten verliert {N} {c} Punkte.|Wie viele Punkte hat {N} am Ende?|{N} hat am Ende ___ Punkte.
Y||{N} kauft {a} Tüten mit je {b} Bonbons. Zu Hause liegen schon {c} Bonbons.|Wie viele Bonbons hat {N} jetzt?|{N} hat jetzt ___ Bonbons.
Y||An {a} Tischen sitzen je {b} Kinder. {c} Kinder stehen an der Tafel.|Wie viele Kinder sind in der Klasse?|In der Klasse sind ___ Kinder.
Y|€|{N} kauft {a} Hefte für je {b} €. Dazu kauft {N} einen Stift für {c} €.|Wie viel bezahlt {N}?|{N} bezahlt ___ €.
Y||Im Regal stehen {a} Kisten mit je {b} Bällen. Auf dem Boden liegen {c} Bälle.|Wie viele Bälle sind es zusammen?|Es sind zusammen ___ Bälle.
Y|min|{N} übt an {a} Tagen je {b} min. Am Sonntag übt {N} noch {c} min.|Wie lange übt {N} in der Woche?|{N} übt ___ min.
Y||{N} klebt {a} Reihen mit je {b} Stickern. {c} Sticker klebt {N} auf den Umschlag.|Wie viele Sticker klebt {N}?|{N} klebt ___ Sticker.
Y|m|{N} läuft {a} Runden von je {b} m. Zum Auslaufen geht {N} noch {c} m.|Wie weit ist {N} unterwegs?|{N} ist ___ m unterwegs.
Y||{N} backt {a} Bleche mit je {b} Keksen. {c} Kekse sind noch von gestern da.|Wie viele Kekse gibt es jetzt?|Es gibt jetzt ___ Kekse.
Y||In {a} Schachteln liegen je {b} Eier. Im Kühlschrank liegen noch {c} Eier.|Wie viele Eier sind es zusammen?|Es sind zusammen ___ Eier.
Y|kg|{N} trägt {a} Säcke mit je {b} kg. Im Rucksack sind noch {c} kg.|Wie viel trägt {N} insgesamt?|{N} trägt insgesamt ___ kg.
Y||Im Garten sind {a} Beete mit je {b} Tulpen. Am Zaun wachsen {c} Tulpen.|Wie viele Tulpen wachsen im Garten?|Im Garten wachsen ___ Tulpen.
Y||{a} Gruppen mit je {b} Kindern gehen ins Museum. {c} Erwachsene gehen mit.|Wie viele Personen gehen ins Museum?|Ins Museum gehen ___ Personen.
`;
})(typeof globalThis !== 'undefined' ? globalThis : this);
