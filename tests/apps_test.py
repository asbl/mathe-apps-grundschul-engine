#!/usr/bin/env python3
"""Tests für Apps aus einem anderen Ordner (build.py --apps/--dist/--web, LA_APPS, check_dist.py --dist/--web).
Aufruf: python3 tests/apps_test.py. Baut eine Kopie der Demo-App in einem temporären Ordner."""
import json
import os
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


def run(*args, env=None):
    return subprocess.run([sys.executable, *map(str, args)], capture_output=True, text=True, cwd=ROOT,
                          env=dict(os.environ, **(env or {})))


with tempfile.TemporaryDirectory() as tmp:
    tmp = Path(tmp)
    apps, dist = tmp / "sammlung" / "apps", tmp / "ausgabe"
    app = apps / "x1_demo"
    shutil.copytree(ROOT / "apps" / "z0_demo", app)
    m = json.loads((app / "manifest.json").read_text(encoding="utf-8"))
    m.update(id="x1", file="x1_demo.html", title="Sammlungs-Demo")
    (app / "manifest.json").write_text(json.dumps(m, ensure_ascii=False), encoding="utf-8")

    r = run("build.py", "--apps", apps, "--dist", dist, "--web", "https://example.org/apps", "--all", "--scorm")
    check(r.returncode == 0, "--apps/--dist/--web mit --all --scorm" + ("" if r.returncode == 0 else ": " + (r.stdout + r.stderr)[-400:]))
    html = (dist / "x1_demo.html").read_text(encoding="utf-8") if (dist / "x1_demo.html").exists() else ""
    check(bool(html) and not (ROOT / "dist" / "x1_demo.html").exists(), "Ausgabe im angegebenen Ordner")
    check(not (dist / "z0_demo.html").exists(), "--apps ersetzt apps/ dieses Repositorys")
    check('"web": "https://example.org/apps/"' in html, "--web: Adresse für Links und QR-Codes")
    check((dist / "index.html").exists() and (dist / "baukasten.html").exists() and (dist / "scorm" / "x1_demo_scorm.zip").exists(),
          "Übersicht, Baukasten und SCORM im Ausgabeordner")

    r = run("tests/check_dist.py", "--dist", dist)
    check(r.returncode == 1 and "example.org" in r.stdout, "check_dist ohne --web: fremde Adresse fällt auf")
    r = run("tests/check_dist.py", "--dist", dist, "--web", "https://example.org/apps/")
    check(r.returncode == 0, "check_dist --dist --web" + ("" if r.returncode == 0 else ": " + r.stdout[-400:]))

    r = run("build.py", "x1_demo", "--dist", dist, env={"LA_APPS": str(apps)})
    check(r.returncode == 0, "LA_APPS statt --apps")

    m["id"] = "z0"                                          # gleiche Kennung wie die Demo-App in apps/
    (app / "manifest.json").write_text(json.dumps(m, ensure_ascii=False), encoding="utf-8")
    r = run("build.py", "--apps", ROOT / "apps", "--apps", apps, "--dist", dist, "--all")
    check(r.returncode != 0 and "doppelt" in (r.stdout + r.stderr), "doppelte Kennung in zwei Apps-Ordnern bricht ab")

r = run("build.py", "--apps", "/gibt/es/nicht", "--all")
check(r.returncode != 0 and "Apps-Ordner fehlt" in (r.stdout + r.stderr), "fehlender Apps-Ordner: klare Meldung")

print(("FEHLGESCHLAGEN: %d" % fails) if fails else "Apps-Ordner-Tests bestanden.")
sys.exit(1 if fails else 0)
