#!/usr/bin/env python3
"""Tests für den Handbuch-Generator (Bilder in den Grundlagen). Aufruf: python3 tests/handbuch_test.py"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import handbuch as H  # noqa: E402

fails = 0


def check(cond, name):
    global fails
    print(("  ✔ " if cond else "  ✘ ") + name)
    fails += 0 if cond else 1


html = H.md("Text davor.\n\n![① Klasse · ② **Lehrkräfte**](grundlagen_regal.jpg)\n\nText danach.")
check('<figure class="shot">' in html, "Bildzeile wird zur Abbildung")
check('src="hbimg:grundlagen_regal.jpg"' in html, "Bildquelle als Platzhalter")
check("<figcaption>① Klasse · ② <strong>Lehrkräfte</strong></figcaption>" in html, "Bildunterschrift mit Auszeichnung")
check(html.index("Text davor") < html.index("<figure") < html.index("Text danach"), "Reihenfolge bleibt")
check(H.img_src(html, lambda n: "handbuch/bilder/" + n).count('src="handbuch/bilder/grundlagen_regal.jpg"') == 1, "Platzhalter wird ersetzt")
check(H.figure_names(html) == ["grundlagen_regal.jpg"], "Bildnamen auflisten")

missing = [n for c in H.grundlagen() for n in H.figure_names(c["html"]) if not (H.BILDER / n).exists()]
check(not missing, "alle Bilder der Grundlagen vorhanden " + ", ".join(missing))
check(sum(len(H.figure_names(c["html"])) for c in H.grundlagen()) >= 15, "mindestens 15 Bilder in den Grundlagen")
extra = H.index_extra()["grundlagen"]
check(all("hbimg:" not in c["html"] for c in extra), "Übersichtsseite ohne Platzhalter")

print(f"{'Handbuch-Tests bestanden.' if not fails else str(fails) + ' Handbuch-Tests fehlgeschlagen.'}")
sys.exit(1 if fails else 0)
