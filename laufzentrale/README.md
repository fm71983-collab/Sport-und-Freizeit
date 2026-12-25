# Laufzentrale

Lauf-Dashboard als Claude-Artefakt: https://claude.ai/artifact/Si9LrtxufGk51tpDwVEijX

Stand im Repository = Artefakt-Version 54 (25.12.2026): Wochenleiste auf „Heute“ seitlich wischbar (`STRIP`, `stripTo`; 12 Wochen zurück, voraus bis Planende; am PC Pfeile; Test `tests/wochenleiste.js`); davor v53 (`1798184875-1af8`, 25.12.2026): zehn Verbesserungen aus dem GitHub-Vergleich: neue Coros-Werkzeuge (`queryEvoLab`, `queryDailyHealthData` statt der vier alten Namen), Schuh/Wetter/Pulserholung je Lauf aus `queryActivityDetail` (Schuh: Hand > Coros > Wahl vor dem Lauf > Regel), Pulserholung im Verlauf, Monotonie nach Foster aus Puls-TRIMP, Fragen nach dem Lauf (letzte 3 Tage, Felder `feel`, `tired`, `pain`, `note`, `fbSkip` in `shoeRuns`), höhenbereinigte Puls-Drift, Verpflegungsplan (`fuelBg`), Meilensteine mit Eddington-Zahl, Datensicherung mit Einspielen (Einstellungen, Fähigkeit `downloads`); Test `tests/verbesserungen.js` mit `tests/mock-verbesserungen.js`; davor v50 (25.12.2026): 3D-Strecke in der Rennanalyse (Kachel „Strecke in 3D“ in der Ergebniskarte, Knopf „3D“ bei „Bisherige Rennen“; Fenster `r3Bg`, Funktionen `r3*`/`openR3`, eigenes WebGL2-Modul ohne Bibliothek, startet erst beim Öffnen; Spuren in `tracks` enthalten jetzt zusätzlich `alt` in Dezimetern und `t` in Sekunden, ältere werden beim ersten 3D-Öffnen einmal neu aus Coros geladen; Test `tests/strecke-3d.js`); davor v49 (`1797889824-b787`, 21.12.2026): Reiterleiste am Handy bündig mit dem Bildschirmende (Premium-Look, hoch und quer); davor v48: Schuh der Einheit in den Aktivitätsdetails (anzeigen und ändern); davor v47: Am Handy kein automatischer Fokus in Textfelder (`softFocus`, Tastatur nur bei Tipp); davor v46: „Zur Aktivität“ im Tages-Pop-up wechselt zum Reiter Aktivitäten (auch aus Kachel-Fenstern); davor v45: Schuh-Nutzung „Vorschlagen für“ (Feld `use`: Rennen bis 10 km/ab HM, Schlüssel, Lang, Locker, Trail; ohne `use` gilt die Rolle); davor v44: Schuhe mit Feld „Gekauft am“ (`bought`), Preis mit Cent; davor v43: Rennkarten kompakt (Bereitschaft einzeilig, Schuh in der Kopfzeile, Aktionen am Handy wischbar, PC-Spalten ab 400 px); davor v42: Bei offenem Fenster steht der Hintergrund still (`html.ov-on`), nur das Fenster scrollt; davor v41: Schuh-Nachfrage nur für Läufe ab 12.12.2026 (`SHOE_ASK_FROM`); davor v40: Wochenbilanz im Plan als kompakte Leiste (vier Werte in einer Zeile, am Handy ohne Unterzeilen); davor v39: Schuhkarten kompakt (zwei pro Zeile am Handy, Kennzahlen-Raster, Symbol-Aktionen); davor v38: Kachel-Ansicht ohne Scrollen (`data-layout="tiles"`, Einstellung „Ansicht“; Bereiche werden für das Fenster `secBg` verschoben, Hauptbereich je Reiter über `TILE_MAIN`), Symbole je Kachel, Ring mit Verlauf; davor v37: neuer Standard-Look „Premium“ (`data-skin="pro"`, Schrift Inter Tight, einmalige Umstellung über `skinV: 2`, alte Looks wählbar), es werden nur die Schriften des aktiven Looks geladen, schnellere Zahlenformate (`nfFmt`), Diagramme gesammelt gezeichnet (`chartInto`/`flushCharts`); davor v36: Schuhe mit getrenntem Ersteinsatz und km-Stand-Stichtag (Felder `since`, `startKm`, `kmAt`, `kmTs`; ältere Läufe werden zugeordnet, aber nicht doppelt gezählt); davor v35: Morgenbericht und Tagesvorschlag mit „Auf die Uhr“ auf „Heute“, Bestleistungen (1 km bis Marathon) und Jahresrückblick in „Aktivitäten“, Rennbereitschaft in Prozent bei den Rennen, neuer Reiter „Schuhe“ (Verwaltung, automatische Zuordnung, Abfrage vor dem Lauf, Nachfrage beim Start, gewichtete Abnutzung, Rest-km, Rotation, Rennschuh-Schutz, Ersatz-Planung, Leistung je Schuh, Beschwerden, Kosten/km, Lieblingsmodelle).

Neue Sammlungen im Datenspeicher: `details` (Schuh, Wetter, Pulserholung je Lauf, Schlüssel LabelId), `history` (Läufe früherer Jahre kompakt, Schlüssel JJJJ). Neue Sammlungen immer auch in `BK_COLS` (Datensicherung) eintragen. Weitere: `efforts` (Bestwerte und Split-Summen je Lauf, Schlüssel LabelId), `shoes`, `shoeRuns` (manuelle Zuordnung und Beschwerden je Lauf), `shoeDays` (Schuhwahl vor dem Lauf je Datum); Jahresfazit in `reviews` unter `year-JJJJ`. Die Schuhliste selbst liefert Coros nicht, nur den Schuh je Lauf; der Startbestand stammt aus Screenshots der Coros-Schuhliste vom 12.12.2026 (Knopf „aus deiner Coros-Liste übernehmen“).

Veröffentlicht wird mit dem Publish-Gerüst (erste Zeile `<!doctype html>…<body>` und am Ende `</body></html>`) vor bzw. nach dem Inhalt von `index.html`; so ergibt der Stand von Version 34 byte-genau die damalige Live-Datei.

Herkunft: Export aus `fm71983-collab/claude-verbrauch`, Branch `ccr-3bbca5d6-a27vf2`; die drei Commits wurden mit `git am` samt Verlauf übernommen.

## Dateien

- `index.html` – die Hauptseite (Quelltext ohne das beim Veröffentlichen ergänzte HTML-Gerüst). Ansichten: Heute, Aktivitäten, Plan, Rennen, Schuhe, RunPotential.
- `runpotential/index.html` – eigenständige Unterseite, wird in der Ansicht „RunPotential“ per `<iframe>` geladen.
- `capabilities.json` – die beim Veröffentlichen hinterlegten Fähigkeiten: `db`, `user`, `sample` sowie MCP-Zugriff auf Coros (Aktivitäten, Schlaf, HRV, Erholung, Trainingsplan, Workouts anlegen) und Parallel Search (`web_search`, `web_fetch`).
- `docs/LIESMICH-Entscheidungen.md` – Entscheidungen und Verlauf der bisherigen Sitzung.
- `docs/herkunft-git/` – Commit-Nachrichten, Dateiänderungen und Patches aus dem Ursprungs-Repository.
- `docs/SHA256SUMS-export.txt` – Prüfsummen des Exportpakets.
- `tests/` – Mock der Claude-Laufzeit (`mock.js`), Playwright-Testskripte (`run.js`, `run2.js`), Screenshots PC/Handy, Beispiel-Prompts.

## Veröffentlichen

Neu veröffentlichen mit dem Artifact-Tool auf dieselbe URL (`url` = obiger Link): `file_path` = `laufzentrale/index.html`, `files` = `{"runpotential/index.html": "laufzentrale/runpotential/index.html"}`. Fähigkeiten weglassen, damit die hinterlegten erhalten bleiben.

## Standard

Die Laufzentrale ist eine bestehende App: Der Entwicklungsstandard 1.1 (`../docs/ENTWICKLUNGSSTANDARD.md`) wird erst bei einer ausdrücklich beauftragten Überarbeitung eingearbeitet.

## HTML-Datei und APK

Gibt es für die Laufzentrale bewusst nicht (Entscheidung vom 08.11.2026, siehe `docs/LIESMICH-Entscheidungen.md`): Die App lebt von KI und Coros-Zugriff über claude.ai. Nach Änderungen nur das Artefakt veröffentlichen; ein HTML/APK-Angebot entfällt.
