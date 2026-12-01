# Darts-App

Dart-Zähler für Handy und Tablet als Claude-Artefakt: https://claude.ai/artifact/9MKQkMXdnpRuEjmFQF1kvv

**Version 2.1.0** (Stufe 1 von 3 plus Dartscheiben-Eingabe laut [`docs/KONZEPT.md`](docs/KONZEPT.md)) · Änderungen: [`CHANGELOG.md`](CHANGELOG.md)

Spiele: X01, Cricket, Cut-Throat, Shanghai, Around the Clock, Count-Up. Party-Spiele (Stufe 2) und Trainingsmodi (Stufe 3) folgen.

## Dateien

- `index.html` – die gesamte App (eine Datei, ohne Build). Aufbau im Skript: Datenhaltung → Spielregeln (`VAR.*`, ein Modul pro Spiel) → Oberfläche → Spielablauf → Aktionen.
- `archiv/shanghai-1.0.0.html` – Originalversion 1.0.0 (Shanghai-Zähler), unverändert.
- `docs/KONZEPT.md` – Konzept für Version 2.
- `tests/run.js` – Playwright-Tests (`node darts/tests/run.js` im Repository-Wurzelverzeichnis), `tests/screenshots/` – Bilder der Testmatrix.

## Daten

`localStorage` unter `darts-app:meta|players|settings|game|history|setups`. Datenmodell-Version steht in `darts-app:meta.schema` (aktuell 1). Neue Migrationen kommen in `MIGRATE[n]` (hebt Schema n auf n+1). Vorher wird automatisch eine Sicherung `darts-app:backup-schema-n` angelegt. Die Daten aus Version 1 (`shanghai`) werden beim ersten Start übernommen und bleiben erhalten.

Ein Spiel wird als Liste der Aufnahmen gespeichert (`t: [{d:[{s,m}], c}]` bzw. `{sum, n}` bei Summeneingabe). Der Spielstand wird daraus jedes Mal neu berechnet (`sim()`). Dadurch ist „Rückgängig“ beliebig weit möglich.

## Veröffentlichen

Mit dem Artifact-Tool auf dieselbe URL (`url` = obiger Link), `file_path` = `darts/index.html`. Hinterlegte Fähigkeit: `downloads` (für die JSON-Sicherung). Beim Neuveröffentlichen `capabilities` weglassen, dann bleibt sie erhalten. Gleiche URL = gleicher Speicherort, damit bleiben die Daten der Nutzer erhalten.

Spätere Android-Fassung (nur auf Anweisung): Paketkennung `de.sportundfreizeit.darts`.
