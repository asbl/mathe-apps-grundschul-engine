#!/usr/bin/env python3
"""Q4: erzeugt core/hefte.json (stabile Themen-IDs → aktuelle Heftnummern) aus den Übersichtstabellen
und stellt die Heftverweise der Manifeste auf Themen-IDs um.

Aufruf:  python3 tools/hefte_bauen.py <Ordner mit den CSV-Blättern> [--manifeste]
Die CSV-Blätter entstehen aus „Übersicht Mathe-Arbeitshefte Klasse 1–4.xlsx“ und
„Neunummerierung Arbeitshefte Mathe Klasse 2.xlsx“ (LibreOffice: soffice --convert-to csv … , alle Blätter).

Eine spätere Umnummerierung der Hefte ist eine Änderung der Spalte „heft“ in core/hefte.json und ein Neubau;
die Themen-IDs bleiben dabei gleich."""
import csv
import json
import os
import re
import sys
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def slug(s):
    s = s.replace('ä', 'ae').replace('ö', 'oe').replace('ü', 'ue').replace('ß', 'ss').replace('Ä', 'Ae').replace('Ö', 'Oe').replace('Ü', 'Ue')
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode()
    return re.sub(r'[^a-z0-9]+', '_', s.lower()).strip('_')


def rows(folder, name):
    f = next(Path(folder).glob('*' + name + '.csv'))
    with open(f, encoding='utf-8') as fh:
        return list(csv.DictReader(fh))


def build(folder):
    out = {}

    def add(tid, **kw):
        if tid in out:      # gleicher Kurzname in zwei Reihen (z. B. Aufgabenfamilien und Sachaufgaben): Bereich anhängen
            tid += '_' + slug(kw.get('bereich', '').split('(')[0])
        assert tid not in out, tid
        out[tid] = kw

    k1kurz = {r['Neu']: r['Kurzname'] for r in rows(folder, 'Mathe Klasse 2-Klasse 1')}
    for r in rows(folder, 'Klasse 1–4-Klasse 1'):
        n = r['Nr. neu']
        add('K1.' + slug(k1kurz[n]), klasse=1, heft=n, alt=r['Alte Nr.'], titel=r['Thema'], bereich=r['Bereich / Vorlage'])
    k2alt = {r['Neu']: (r['Alt'], r['Kurzname']) for r in rows(folder, 'Mathe Klasse 2-Klasse 2')}
    for r in rows(folder, 'Klasse 1–4-Klasse 2'):
        n = r['Nr.']
        add('K2.' + slug(k2alt[n][1]), klasse=2, heft=n, alt=k2alt[n][0], titel=r['Thema'], bereich=r['Bereich / Vorlage'])
    for k in (3, 4):
        for r in rows(folder, 'Klasse 1–4-Klasse %d' % k):
            add('K%d.%s' % (k, slug(r['Thema'])), klasse=k, heft=r['Nr.'], titel=r['Thema'], bereich=r['Bereich / Vorlage'])
    for r in rows(folder, 'Klasse 1–4-Fuchshefte'):
        add('FK%s.%s' % (r['Klasse'], slug(r['Titel'])), klasse=int(r['Klasse']), heft=r['Fuchsheft'], reihe='Fuchs', titel=r['Titel'])
    for v in out.values():
        for k in ('alt', 'bereich'):
            if k in v and not v[k]:
                del v[k]
    return out


# Klartext-Verweise der Manifeste (Version 1.0) → Themen-IDs. Klasse 1 nutzte die alten Nummern 1–24.
K2_TITEL = {
    'Ansichten': [37], 'Aufgabenfamilien': [16], 'Auslegen': [34], 'Einmaleins-Tafel': [25],
    'Einmaleins: Malaufgaben verstehen': [24], 'Einmaleins: Punktefelder': [18], 'Einmaleins: Reihen': [20, 26, 27, 28],
    'Einmaleins: schwere aus leichten Aufgaben': [26, 27, 28], 'Einmaleins: Nachbaraufgaben': [26, 27, 28],
    'Einmaleins': [24, 25], 'Ergänzen, Vermindern, Unterschied': [15], 'Flächen': [34, 40], 'Formenfolgen': [31],
    'Geld': [42, 48], 'Geobrett': [40], 'Glücksrad, sicher/möglich/unmöglich': [53], 'Glücksrad': [53],
    'Hundertertafel': [4], 'Kalender und Wochentage': [50], 'Kombinieren': [47, 53], 'Kästchendiagramm': [53],
    'Körper, Würfelgebäude, Baupläne': [33], 'Lagewörter': [32], 'Längen messen': [45],
    'Mal und Geteilt: Grundlagen': [17, 18, 21], 'Meter': [46], 'Plus und Minus bis 100': [11, 12, 13, 14],
    'Plus und Minus': [10], 'Rechendetektiv': [13, 14], 'Rechenstrich': [7], 'Rechnen mit Überschreiten': [8],
    'Rechnen ohne Überschreiten': [6], 'Sachaufgaben': [52], 'Strichlisten': [47], 'Symmetrie': [41],
    'Säulendiagramm': [53], 'Wege im Plan': [32], 'Wiederholung': [1], 'Würfelnetze': [39], 'Zahlen bis 100': [3],
    'Zahlenstrahl und Ordnen': [5], 'Zehnerzahlen und Bündeln': [2], 'Zeit': [44, 50], 'cm/mm': [51], 'Baupläne': [39],
}


def convert_ref(ref, hefte):
    """'K1-3F S. ?' → ['K1.zehner_und_einer S. ?'] (F steckt in der Liste „F“ des Manifests)."""
    m = re.match(r'^(.*?)(\s+S\.\s*.*)?$', ref.strip())
    head, page = m.group(1).strip(), (m.group(2) or '').strip()
    by = lambda k, field, val: [t for t, v in hefte.items() if t.startswith(k + '.') and v.get(field) == str(val)]
    ids = None
    if (x := re.match(r'^K1-(\d+)F?$', head)):
        ids = by('K1', 'alt', x.group(1))
    elif (x := re.match(r'^K2-(\d+)F?$', head)):
        ids = by('K2', 'heft', x.group(1))
    elif (x := re.match(r'^K2F? „(.+)“(?: F)?$', head)):
        ids = [i for n in K2_TITEL[x.group(1)] for i in by('K2', 'heft', n)]
    elif (x := re.match(r'^K([34])-(\d+)F?$', head)):
        ids = by('K' + x.group(1), 'heft', x.group(2))
    elif (x := re.match(r'^Fuchs K(\d)-(\d+)$', head)):
        ids = by('FK' + x.group(1), 'heft', x.group(2))
    if not ids:
        raise SystemExit('Kein Thema für Heftverweis: ' + ref)
    return [i + (' ' + page if page else '') for i in ids]


def convert_manifests(hefte):
    """Ersetzt nur die Heft-Objekte (je Kompetenz eine Zeile „"hefte": {…}“); die übrige Schreibweise bleibt."""
    n = 0

    def repl(mm):
        obj = json.loads(mm.group(1))
        for k, refs in obj.items():
            new = []
            for r in refs:
                for x in ([r] if re.match(r'^F?K\d\.', r) else convert_ref(r, hefte)):
                    if x not in new:
                        new.append(x)
            obj[k] = new
        return '"hefte": ' + json.dumps(obj, ensure_ascii=False)

    dirs = [Path(p) for p in os.environ.get('LA_APPS', '').split(os.pathsep) if p] or [ROOT / 'apps']      # wie build.py
    for f in sorted(m for d in dirs for m in d.glob('*/manifest.json')):
        text = f.read_text(encoding='utf-8')
        new = re.sub(r'"hefte": (\{[^{}]*\})', repl, text)
        json.loads(new)
        if new != text:
            f.write_text(new, encoding='utf-8'); n += 1
    print(n, 'Manifeste umgestellt')


if __name__ == '__main__':
    hefte = build(sys.argv[1])
    (ROOT / 'core' / 'hefte.json').write_text(
        '{\n' + ',\n'.join('  %s: %s' % (json.dumps(k), json.dumps(v, ensure_ascii=False)) for k, v in hefte.items()) + '\n}\n', encoding='utf-8')
    print(len(hefte), 'Themen in core/hefte.json')
    if '--manifeste' in sys.argv:
        convert_manifests(hefte)
