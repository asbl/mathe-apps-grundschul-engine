# Kursbaukasten Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Lehrkräfte erzeugen auf `dist/baukasten.html` einzelne Übungssets mit fester Vorgabe als HTML-Datei, SCORM-1.2-Paket oder Link.

**Architecture:** Eine Vorgabe (JSON) wird in die fertige App-Datei eingesetzt (`<script>var LA_PRESET=…</script>` direkt nach dem `LA_DATA`-Block) oder als `?vorgabe=` übergeben. Ein neues Kernmodul `core/preset.js` liest sie, prüft sie gegen das Manifest und überträgt sie auf die vorhandenen Mechanismen: URL-Parameter (`profil`, `stufe`, `runde`, `nichtleser`, `modus`+`lock`), `settings.modesOff` und `settings.app`. Die Seite baut das ZIP im Browser selbst.

**Tech Stack:** Vanilla JS (ES2019, ohne Bibliotheken), Python-Build (`build.py`), Node-Logiktests, Playwright-E2E (Chromium und WebKit).

**Spec:** `docs/superpowers/specs/2026-12-03-kursbaukasten-design.md`

## Global Constraints

- **Bestand unverändert:** Bestehende URL-Parameter, Modus-/Stufen-IDs, Fehlercodes, `dist/*.html` und `dist/scorm/*.zip` verhalten sich ohne Vorgabe exakt wie bisher. `node tests/regression.js` bleibt grün.
- **Kein Netz in den Apps:** Apps laden nichts. Nur `dist/baukasten.html` darf `fetch(` benutzen, und zwar nur relativ auf die eigene Adresse. `tests/check_dist.py` bekommt dafür genau eine Ausnahme.
- **Kindersichtbarkeit:** Kein Link aus der Kinderansicht zum Baukasten, nur aus der Lehrkraftansicht und dem README.
- **Format:** SCORM 1.2 wie `build.py IMSMANIFEST`. Ein Paket enthält genau `imsmanifest.xml` und `index.html`.
- **Commits:** mit `git -c user.name=Bingenberger -c user.email=Bingenberger@users.noreply.github.com commit`, Nachricht endet mit `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

- **Vorgabe passt nicht (mehr) zur App**, z. B. Modus gelöscht oder Stufe unbekannt: Unbekanntes wird ignoriert, die App startet normal. Test in Task 1.
- **Alle Übungen abgewählt oder nur Übungen ohne passenden Lernweg:** Der Baukasten sperrt den Download, der Kern fällt auf alle Übungen zurück. Tests in Task 1 und 2.
- **Pflicht-Einstellung (B6 `verfahren`) fehlt in der Vorgabe:** Der Download ist gesperrt. Test in Task 2 (`problems`).
- **Umlaute und Sonderzeichen im Titel:** Dateiname ASCII (ä→ae, ß→ss), Titel im `imsmanifest.xml` XML-escaped. Test in Task 2.
- **Gleiche App normal und mit Vorgabe auf einem Gerät:** getrennte Speicherbereiche, die normale App bleibt unberührt. Test in Task 1.

---

### Task 1: Kernmodul Vorgabe (`core/preset.js`)

**Files:**
- Create: `core/preset.js`
- Modify: `build.py` (`CORE_MODULES`: `"preset"` nach `"embed"`), `core/shell.js` (`start`, `levels`, `finishRound`), `core/scorm.js` (`roundDone`), `core/teacher.js` (`tab_einstellungen`)
- Test: `tests/preset.test.js`, `tests/core.test.js` (Liste der geladenen Module ergänzen)

**Interfaces:**
- Produces:
  - `LA.preset.parse(raw: object|string|null, manifest) -> Preset|null`, wobei `Preset = { v:1, app, modi?:string[], stufe?:number, stufeFest?:bool, profil?:'F'|'S'|'Fuchs', runde?:3..30, nichtleser?:bool, app_settings?:object, abschluss?:1..50, titel?:string }`. Es bleibt nur, was zum Manifest passt; bei falscher `app` → `null`. `raw` als String = base64url-JSON (aus `?vorgabe=`).
  - `LA.preset.active: Preset|null`
  - `LA.preset.load(manifest, search) -> Preset|null`: Quelle `g.LA_PRESET`, sonst `?vorgabe=`.
  - `LA.preset.key(p) -> string` (FNV-1a über das JSON, 8 Hex-Zeichen)
  - `LA.preset.applyParams(params, p) -> params`: setzt `profil`, `runde`, `nichtleser`, `stufe`, `stufeFest`; bei genau einer Übung `modus` und `lock=true`.
  - `LA.preset.applySettings(settings, p, manifest)`: `modesOff` = alle Modi außer `modi`; überlagert `settings.app` mit `app_settings`; setzt `roundF/roundS/roundFuchs` auf `runde`.
  - `LA.preset.fixed(kind: 'app'|'modes'|'round', key?) -> bool` für den Lehrkraftbereich.
  - Speicherbereich bei aktiver Vorgabe: `storage.init(m.id + '~' + key)`.

- [ ] **Step 1: Failing tests in `tests/preset.test.js`.** Laden wie `core.test.js` und zusätzlich `preset.js`. Manifest-Attrappe nach dem Muster von B6 (Modi `abziehen` mit Stufen [1,2,3] und `ergaenzen` mit [1,2,3,4], Fuchs-Modus `knobel` mit `profiles:["Fuchs"], unlock:"fuchsFrei"`, `settings:{verfahren:'', fuchsFrei:false}`, `requiredSettings:['verfahren']`). Tests:
  - `parse` verwirft eine fremde `app` → `null`.
  - `parse` filtert unbekannte Modi und Stufen; `stufe:9` → entfällt; `runde:99` → entfällt.
  - `parse` behält `app_settings` nur für Schlüssel aus `manifest.settings`, mit dem Typ der Voreinstellung (Bool bleibt Bool).
  - `parse` mit `modi:[]` oder nur unbekannten Modi → kein `modi`-Feld (Rückfall auf alle).
  - base64url-String wird dekodiert, auch mit Umlauten im Titel (UTF-8).
  - `applyParams` mit einer Übung → `modus` und `lock:true`; mit zwei Übungen → kein `modus`.
  - `applySettings` → `modesOff` gleich `['abziehen','knobel']` bei `modi:['ergaenzen']`; `app.verfahren==='ergaenzen'`.
  - `key` ist stabil für gleiche Vorgaben und verschieden für verschiedene.
  - Speicher: Nach `storage.init('b6~'+key)` und `profiles.save()` ist der Schlüssel `ggs-lernapps:v1:b6:profiles` im Speicher-Backend unverändert (eigenes Fake-Backend).
- [ ] **Step 2: Run** `node tests/preset.test.js`. Erwartet: FAIL („LA.preset is undefined“).
- [ ] **Step 3: `core/preset.js` implementieren**, Signaturen wie oben. UTF-8-Dekodierung über `decodeURIComponent(escape(atob(..)))`, `atob` mit Fallback auf `Buffer` in Node.
- [ ] **Step 4: Einhängen.**
  - **`shell.start`:** Vor `LA.storage.init` wird `const p = LA.preset.load(m, location.search)` aufgerufen. Bei aktiver Vorgabe gilt Speicherbereich `m.id+'~'+key`, nach `profiles.load()` folgt `applySettings`, außerdem `applyParams(shell.params, p)` und `document.title = p.titel || m.title`.
  - **`shell.levels`:** Eine Stufe aus `P.stufe` gilt als freigegeben, auch wenn `P.modus` fehlt, sofern die Vorgabe aktiv ist. Bei `P.stufeFest` liefert `levels` nur die Stufe `P.stufe`, falls die Übung sie hat.
  - **`finishRound`:** Bei `P.stufeFest` keine Auf-/Abstiegsempfehlung.
  - **`scorm.roundDone`:** Status `completed` erst, wenn `pdata.rounds >= (LA.preset.active?.abschluss || 1)`, sonst `incomplete`. Der Score wird immer gesetzt.
  - **`teacher.tab_einstellungen`:** Bei aktiver Vorgabe steht oben der Hinweis „Diese Datei wurde mit dem Kursbaukasten erstellt. Grau dargestellte Einstellungen sind festgelegt.“ Die Felder, für die `fixed(..)` wahr ist, sind `disabled`.
- [ ] **Step 5: Tests ergänzen** für `scorm.roundDone` mit `abschluss:2` und Fake-API: nach Runde 1 `incomplete`, nach Runde 2 `completed`. Dann ausführen: `node tests/preset.test.js && node tests/core.test.js && python3 build.py --all && node tests/regression.js`. Erwartet: alles bestanden.
- [ ] **Step 6: Commit** „Kern: Vorgabe aus dem Kursbaukasten (core/preset.js)“.

### Task 2: Baukasten-Bibliothek (`core/baukasten/lib.js`)

**Files:**
- Create: `core/baukasten/lib.js` (UMD-artig: `module.exports` in Node, `window.BK` im Browser)
- Test: `tests/baukasten.test.js`

**Interfaces:**
- Consumes: Vorgabe-Format aus Task 1. App-Daten je App: `{ id, file, title, code, modes:[{id,title,profiles,levels:[{id,title}],unlock?}], settings, settingsInfo, requiredSettings }` (aus `build.py`, Task 3).
- Produces:
  - `BK.commonLevels(app, modi) -> [{id,title}]`
  - `BK.commonProfiles(app, modi, appSettings) -> string[]`: `unlock` mit gesetzter Einstellung zählt als alle drei.
  - `BK.problems(app, preset) -> string[]` (deutsche Sätze; leer = Download erlaubt): keine Übung, Pflicht-Einstellung leer, kein gemeinsamer Lernweg.
  - `BK.title(app, preset) -> string`, z. B. `"B6 Schriftlich subtrahieren – Ergänzen (ab Stufe 3)"`; bei `stufeFest` „(Stufe 3)“; bei mehreren Übungen werden die Titel mit „, “ verbunden, bei mehr als 3 Übungen „4 Übungen“.
  - `BK.fileStem(app, preset) -> string`: `<file-stem>_<modus-ids mit _>[_s<stufe>]`, nur `[a-z0-9_]`, höchstens 80 Zeichen.
  - `BK.inject(html: string, preset, scorm: bool) -> string`: fügt nach dem ersten `</script>`, das auf `var LA_DATA =` folgt, den Block `<script>\nvar LA_PRESET = …;\n[LA_DATA.build.scorm = true;]\n</script>` ein. JSON mit `</` → `<\/`. Wirft einen Fehler, wenn `var LA_DATA =` fehlt.
  - `BK.imsmanifest(ident, title) -> string`: inhaltsgleich zu `build.py IMSMANIFEST`. Identifier `GGS-LERNAPP-<ID>-<key>`.
  - `BK.crc32(bytes: Uint8Array) -> number`, `BK.zip(files: [{name, data: Uint8Array}]) -> Uint8Array` (STORED, feste DOS-Zeit 2026-01-01, UTF-8-Flag).
  - `BK.link(base: string, app, preset) -> string`: `<base><file>?vorgabe=<base64url>`.

- [ ] **Step 1: Failing tests:**
  - `commonLevels` ist die Schnittmenge in Manifest-Reihenfolge.
  - `commonProfiles` liefert für die Fuchs-Übung ohne `unlock` nur `['Fuchs']` und mit `fuchsFrei:true` alle drei.
  - `problems` meldet eine leere Pflicht-Einstellung und eine leere Auswahl.
  - `title` mit Umlaut; `fileStem("b6_schriftlich_subtrahieren.html", ergaenzen, s3) === "b6_schriftlich_subtrahieren_ergaenzen_s3"`.
  - `inject` an einer Mini-Vorlage im Format von `core/template.html`: Das Ergebnis mit `vm` ausgeführt liefert `LA_PRESET.app` und `LA_DATA.build.scorm === true`. Ein Titel mit `</script>` bricht nicht aus.
  - `crc32("123456789") === 0xCBF43926`.
  - `zip` wird mit `python3 -c "import zipfile…testzip()"` über `child_process` geprüft: Namen und Inhalte stimmen.
  - `imsmanifest` escaped `&` und `<`.
- [ ] **Step 2: Run** `node tests/baukasten.test.js`. Erwartet: FAIL.
- [ ] **Step 3: Implementieren** wie oben. ZIP-Aufbau: Local File Header (Signatur `0x04034b50`), Central Directory (`0x02014b50`), EOCD (`0x06054b50`), alles Little Endian über `DataView`.
- [ ] **Step 4: Run** erneut. Erwartet: PASS.
- [ ] **Step 5: Commit** „Kursbaukasten: Bibliothek (Vorgabe einsetzen, ZIP, SCORM-Manifest)“.

### Task 3: Seite `dist/baukasten.html`, Build und Regal-Link

**Files:**
- Create: `core/baukasten/template.html`, `core/baukasten/ui.js`, `core/baukasten/baukasten.css`
- Modify: `build.py` (`build_baukasten()`, aufgerufen in `main` überall dort, wo `build_index()` läuft; Daten über `link_data(m)` und `settings`/`settingsInfo`/`requiredSettings`/`heft_labels`), `core/index_template.html` (Knopf „Kursbaukasten“ in der Lehrkraftansicht neben den Sammel-ZIPs), `tests/check_dist.py` (für `baukasten.html` ist `fetch(` erlaubt, alles andere bleibt verboten)
- Test: `tests/e2e_baukasten.js`, `tests/e2e_index.js` (Knopf vorhanden, nur in der Lehrkraftansicht)

**Interfaces:**
- Consumes: `BK.*` aus Task 2, Vorgabe aus Task 1.
- Produces: `dist/baukasten.html` mit eingebetteten `BK_DATA = { apps:[…], web }`.

**UI (eine Seite, Lehrkraft-Stil wie `index_template.html`):**
1. **Suche:** Stichwort, Kürzel oder Heftnummer, danach die App-Liste. Ein Klick wählt die App.
2. **Übungen:** Kontrollkästchen, keine vorausgewählt.
3. **Stufe:** Auswahl aus `commonLevels` („Stufe frei wählbar“ = keine Angabe) plus Kontrollkästchen „Stufe festhalten“.
4. **Lernweg:** „Kind wählt“ oder einer aus `commonProfiles`.
5. **Weitere Angaben:** Aufgaben je Runde (leer = Voreinstellung, 3–30), Nichtleser-Modus, App-Einstellungen aus `settingsInfo` (Auswahl, Häkchen, Zahl). Pflichtfelder sind markiert.
6. **Moodle-Abschluss:** „abgeschlossen nach [1] Runden“.
7. **Ausgabe:** Titelzeile (vorbelegt mit `BK.title`, änderbar), Hinweise aus `problems` und die Knöpfe „HTML-Datei“, „Moodle (SCORM)“, „Link kopieren“, „Ausprobieren“. Downloads per `Blob` und `<a download>`.
8. **Ohne Netz:** Bei `location.protocol === 'file:'` erscheint ein Hinweis mit der Adresse `BK_DATA.web + 'baukasten.html'`, und die Knöpfe sind gesperrt.

- [ ] **Step 1: E2E-Test schreiben** (`tests/e2e_baukasten.js`, Muster wie `tests/e2e_index.js`, eigener `http.createServer` auf `dist/`):
  - B6 suchen und wählen.
  - Download gesperrt mit dem Hinweis auf „Verfahren“; Verfahren wählen, dann ist er frei.
  - Übung „Ergänzen“, Stufe 3, Lernweg S.
  - HTML herunterladen, im Browser öffnen: Die App startet direkt in „Ergänzen“, Stufe 3; der Titel stimmt.
  - SCORM herunterladen, mit `python3 zipfile` entpacken: Es enthält genau zwei Dateien, und der `<title>` stimmt.
  - `index.html` aus dem ZIP in einer Seite mit Fake-`window.API` öffnen (Rahmenseite mit `iframe`, Fake-API zählt `LMSSetValue`), eine Runde lösen (über `LA.shell.round`, wie in den App-E2E-Tests): `cmi.core.score.raw` und `lesson_status=completed` kommen an.
  - Link: Öffnen mit `?vorgabe=` wirkt wie die Datei.
  - `file://`: Der Hinweis erscheint.
  - Layout bei 390 px Breite: kein waagerechtes Scrollen.
- [ ] **Step 2: Run** `node tests/e2e_baukasten.js`. Erwartet: FAIL (Datei fehlt).
- [ ] **Step 3: Implementieren** (Template, UI, CSS, `build_baukasten`, Regal-Knopf, Ausnahme in `check_dist`).
- [ ] **Step 4: Run** `python3 build.py --index && node tests/e2e_baukasten.js && node tests/e2e_baukasten.js --webkit && node tests/e2e_index.js && node tests/e2e_regal.js && python3 tests/check_dist.py`. Erwartet: alles bestanden.
- [ ] **Step 5: Commit** „Kursbaukasten: Seite baukasten.html, Knopf in der Lehrkraftansicht“.

### Task 4: Handbuch, README, Gesamtprüfung, Veröffentlichung

**Files:**
- Modify: `handbuch/grundlagen.md` (neues Kapitel „## Kurse in Moodle und LearningView“ nach „Apps starten und verteilen“), `README.md` (Abschnitt „Kursbaukasten“, Vorgabe-Format, `?vorgabe=`)

- [ ] **Step 1: Kapitel schreiben.**
  - **Moodle:** „Aktivität hinzufügen → Lernpaket“, ZIP hochladen, Bewertung „Höchste Bewertung“ oder „Letzter Versuch“, Darstellung „Neues Fenster“ empfohlen für Tablets, Abschlussbedingung „Status abgeschlossen“.
  - **LearningView:** Link oder HTML-Datei als Material. Ob SCORM geht, ist nicht geprüft, deshalb in der Schule klären.
  - **Hinweise:** Fortschritt nur im SCORM-Paket geräteübergreifend; keine personenbezogenen Daten außer dem Vornamen aus Moodle.
- [ ] **Step 2: Gesamtlauf:** `python3 build.py --all --scorm --handbuch`, dann `tests/core.test.js`, `tests/preset.test.js`, `tests/baukasten.test.js`, `tests/regression.js`, `e2e_index`, `e2e_regal`, `e2e_baukasten` (Chromium und WebKit) und `check_dist`. Erwartet: alles grün.
- [ ] **Step 3: Commits** (Quellen, dann `dist`) und Push mit `GIT_SSH_COMMAND="ssh -o ConnectTimeout=20 -p 443 -o HostName=ssh.github.com" git push -q origin main`.
