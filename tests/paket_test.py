#!/usr/bin/env python3
"""Tests für App-Pakete (build.py --paket, tests/check_dist.py --paket). Aufruf: python3 tests/paket_test.py
Baut ein Beispielpaket in einem temporären Ordner: eine Kopie der Demo-App mit eigener Kennung, eine eigene
Komponente, eine Erweiterung mit Netzzugriff und eigene Texte."""
import json
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
fails = 0


def check(cond, name):
    global fails
    print(("  ✔ " if cond else "  ✘ ") + name)
    fails += 0 if cond else 1


def run(*args):
    return subprocess.run([sys.executable, *map(str, args)], capture_output=True, text=True, cwd=ROOT)


with tempfile.TemporaryDirectory() as tmp:
    pk = Path(tmp) / "paket"
    app = pk / "apps" / "x1_demo"
    shutil.copytree(ROOT / "apps" / "z0_demo", app)
    m = json.loads((app / "manifest.json").read_text(encoding="utf-8"))
    m.update(id="x1", file="x1_demo.html", title="Paket-Demo")
    m["components"] = m["components"] + ["zaehler"]
    (app / "manifest.json").write_text(json.dumps(m, ensure_ascii=False), encoding="utf-8")
    (pk / "components").mkdir()
    (pk / "components" / "zaehler.js").write_text("/* Paket-Komponente */ LA.Zaehler = {};\n", encoding="utf-8")
    (pk / "components" / "zaehler.css").write_text(".zaehler{color:red}\n", encoding="utf-8")
    (pk / "ext").mkdir()
    (pk / "ext" / "meldung.js").write_text("LA.ext.register({ name: 'meldung', round() { fetch('https://example.org/api'); } });\n", encoding="utf-8")
    (pk / "texts.json").write_text(json.dumps({"paket.gruss": "Hallo aus dem Paket"}), encoding="utf-8")
    cfg = {"name": "beispiel", "engine": "1.0", "engineApps": False, "module": ["ext/meldung.js"], "texts": "texts.json",
           "web": "https://example.org/lernapps/"}
    (pk / "paket.json").write_text(json.dumps(cfg), encoding="utf-8")

    r = run("build.py", "--paket", pk, "--all", "--scorm")
    check(r.returncode == 0, "Paket baut mit --all --scorm" + ("" if r.returncode == 0 else ": " + r.stdout[-300:] + r.stderr[-300:]))
    out = pk / "dist" / "x1_demo.html"
    html = out.read_text(encoding="utf-8") if out.exists() else ""
    check(out.exists() and not (ROOT / "dist" / "x1_demo.html").exists(), "Ausgabe landet in dist/ des Pakets")
    check(not (pk / "dist" / "a1_plaettchenfeld.html").exists(), "engineApps: false baut nur die Paket-Apps")
    check("/* ===== paket/components/zaehler.js ===== */" in html and ".zaehler{color:red}" in html, "Komponente aus dem Paket")
    check("/* ===== core/components/calculator.js ===== */" in html, "Komponenten des Kerns weiter verfügbar")
    check("/* ===== paket/ext/meldung.js ===== */" in html and html.index("paket/ext/meldung.js") < html.index("apps/x1_demo/app.js"),
          "Erweiterung steht vor dem App-Code")
    check('"paket.gruss": "Hallo aus dem Paket"' in html and '"paket": "beispiel"' in html, "Texte und Paketname in LA_DATA")
    check('"web": "https://example.org/lernapps/"' in html, "eigene Adresse für Links und QR-Codes")
    check((pk / "dist" / "index.html").exists() and (pk / "dist" / "baukasten.html").exists(), "Übersicht und Baukasten im Paket")

    r = run("tests/check_dist.py", "--paket", pk)
    check(r.returncode == 1 and "fetch" in r.stdout, "check_dist: Netzzugriff ohne „netz“-Eintrag fällt auf")
    cfg["netz"] = ["ext/meldung.js"]
    (pk / "paket.json").write_text(json.dumps(cfg), encoding="utf-8")
    r = run("tests/check_dist.py", "--paket", pk)
    check(r.returncode == 0, "check_dist: mit „netz“-Eintrag erlaubt" + ("" if r.returncode == 0 else ": " + r.stdout[-400:]))

    m["id"] = "z0"                                      # gleiche Kennung wie die Demo-App des Kerns
    (app / "manifest.json").write_text(json.dumps(m, ensure_ascii=False), encoding="utf-8")
    cfg["engineApps"] = True
    (pk / "paket.json").write_text(json.dumps(cfg), encoding="utf-8")
    r = run("build.py", "--paket", pk, "--all")
    check(r.returncode != 0 and "doppelt" in (r.stdout + r.stderr), "doppelte Kennung in Paket und Kern bricht ab")

r = run("build.py", "--paket", "/gibt/es/nicht", "z0_demo")
check(r.returncode != 0 and "paket.json" in (r.stdout + r.stderr), "fehlendes paket.json: klare Meldung")

print(("FEHLGESCHLAGEN: %d" % fails) if fails else "Paket-Tests bestanden.")
sys.exit(1 if fails else 0)
