#!/usr/bin/env python3
"""Prüft die gebauten Dateien in dist/ (T13.5): Dateigröße und keine Netzwerkzugriffe im Quelltext.
Erlaubt sind nur Namespace-URIs (z. B. http://www.w3.org/2000/svg) und die veröffentlichte Adresse der Apps
(build.WEB: Ziel der Direktlinks und QR-Codes, wird nie geladen) sowie die Ziel-Origin von LearningView (postMessage, wird nie geladen).

    python3 tests/check_dist.py                    # dist/ dieses Repositorys
    python3 tests/check_dist.py --paket <ordner>   # dist/ eines App-Pakets (paket.json): dazu dessen Adresse („web“);
                                                   # Module unter „netz“ dürfen Netzzugriffe enthalten und werden übersprungen
"""
import json
import re
import sys
import zipfile
from pathlib import Path

DIST = Path(__file__).resolve().parent.parent / "dist"
TARGET, LIMIT = 400 * 1024, 800 * 1024
EXTRA_WEB, NET_SECTIONS = [], []
if "--paket" in sys.argv:
    _root = Path(sys.argv[sys.argv.index("--paket") + 1]).resolve()
    _cfg = json.loads((_root / "paket.json").read_text(encoding="utf-8"))
    DIST = _root / _cfg.get("dist", "dist")
    if _cfg.get("web"):
        EXTRA_WEB.append(re.escape(re.sub(r"^https?://", "", _cfg["web"])))
    # Abschnitt eines Netz-Moduls: von seiner Marke (build.py, „paket/<pfad>“) bis zur nächsten Marke
    NET_SECTIONS = [re.compile(r"/\* ===== paket/" + re.escape(f) + r" ===== \*/\n.*?(?=/\* ===== |\Z)", re.S) for f in _cfg.get("netz", [])]
ALLOWED = re.compile(r"https?://(" + "".join(w + "|" for w in EXTRA_WEB) + r"www\.w3\.org/|www\.imsproject\.org/xsd/|www\.adlnet\.org/xsd/|www\.imsglobal\.org/xsd/|bingenberger\.github\.io/mathe_lernapps/|symbole\.urff\.app|learningview\.org(?![/\w.])|creativecommons\.org/licenses/by/4\.0/)")
FORBIDDEN = [r"https?://", r"\bfetch\s*\(", r"XMLHttpRequest", r"\bWebSocket\b", r"\bEventSource\b", r"sendBeacon", r"\bimport\s*\(", r"<link\b", r"<script[^>]+\bsrc=", r"@import", r"url\(\s*(?!['\"]?data:)"]
fails = 0


def check(name: str, text: str) -> None:
    global fails
    for sec in NET_SECTIONS:                    # erlaubte Netz-Module eines Pakets (siehe oben)
        text = sec.sub("", text)
    for pat in FORBIDDEN:
        if name == "baukasten.html" and pat == r"\bfetch\s*\(":      # Kursbaukasten: holt die App-Dateien von derselben Adresse (relativ)
            bad = [m for m in re.finditer(r"\bfetch\s*\(([^,)]*)", text) if m.group(1).strip() != "app.file"]
            for m in bad:
                print(f"  ✘ {name}: fetch nur mit app.file erlaubt: {m.group(0)!r}")
            fails += len(bad)
            continue
        for m in re.finditer(pat, text):
            if pat.startswith("https?") and ALLOWED.match(text, m.start()):
                continue
            line = text.count("\n", 0, m.start()) + 1
            print(f"  ✘ {name}:{line}: verbotenes Muster {pat!r}: …{text[max(0, m.start() - 30):m.end() + 40]!r}")
            fails += 1


files = sorted(DIST.glob("*.html"))
if not files:
    sys.exit("Keine HTML-Dateien in dist/ – erst build.py ausführen.")
for f in files:
    size = f.stat().st_size
    state = "ok" if size <= TARGET else ("über dem Ziel 400 KB" if size <= LIMIT else "ÜBER DER OBERGRENZE 800 KB")
    print(f"{f.name}: {size / 1024:.0f} KB ({state})")
    if size > LIMIT:
        fails += 1
    check(f.name, f.read_text(encoding="utf-8"))
for z in sorted((DIST / "scorm").glob("*.zip")):
    with zipfile.ZipFile(z) as zf:
        names = sorted(zf.namelist())
        if names != ["imsmanifest.xml", "index.html"]:
            print(f"  ✘ {z.name}: unerwarteter Inhalt {names}")
            fails += 1
        check(z.name + "/index.html", zf.read("index.html").decode("utf-8"))
        check(z.name + "/imsmanifest.xml", zf.read("imsmanifest.xml").decode("utf-8"))
    print(f"scorm/{z.name}: {z.stat().st_size / 1024:.0f} KB")
print("Größen- und Netzprüfung " + ("FEHLGESCHLAGEN" if fails else "bestanden."))
sys.exit(1 if fails else 0)
