# Änderungen – Darts-App

## 2.0.0 – 01.12.2026 (Stufe 1 des Konzepts)

**Neu**
- Komplett neu gestaltet für Handy und Tablet, jeweils hoch und quer. Dunkles Design als Standard, helles Design und „Wie System“ umschaltbar.
- Spiele: **X01** (301/501/701/1001, Einstieg und Ausstieg beliebig/Double/Master, Legs und Sets), **Cricket** (mit/ohne Punkte), **Cut-Throat**, **Shanghai** (alle bisherigen Optionen), **Around the Clock** (jeder Treffer, mit Sprüngen, nur Double, nur Triple, optional Bull), **Count-Up**.
- Eingabe: Feldtastatur 1–20 mit Double/Triple-Schalter, Summeneingabe mit Schnelltasten (X01, Count-Up), Zieltasten (Shanghai, Around the Clock), Cricket-Tastenfeld.
- Nach jeder Aufnahme ein Bestätigungsfeld mit „Weiter: Name“, automatischem Weiterschalten und „Korrigieren“. Beliebig weit rückgängig, auch nach Spielende.
- Checkout-Vorschläge bis 170, passend zu Double-/Master-Out und den übrigen Pfeilen.
- Gespeicherte Spieler mit Farbe, Einrichtung merkt sich Spieler und Optionen je Spiel.
- Statistik je Spieler: Spiele, Siege, X01-Average, First-9-Average, bestes Finish, bestes Leg, 180er, Cricket-MPR; Verlauf der letzten Spiele.
- Regeln zu jedem Spiel in der App.
- Zurück-Taste geht schrittweise zurück (Fenster → Spiel → Übersicht → vorheriger Reiter → Start).
- Vollbild-Taste oben rechts (echtes Vollbild oder bildschirmfüllender Ersatz). Der Bildschirm bleibt im Spiel an.
- PC-Ansicht mit fester Kopfleiste, Reitern, Menüband und Tastatureingabe; Fenster mit Knopfleiste (Aktionen, Maximieren, Schließen).
- Datensicherung als JSON-Datei (Sichern und Laden).

**Daten und Migration**
- Neuer Speicher `darts-app:*` mit Datenmodell-Version 1.
- Beim ersten Start werden Spieler, Shanghai-Einstellungen und ein laufendes Spiel aus Version 1 (Schlüssel `shanghai`) übernommen. Der alte Eintrag bleibt unverändert als Sicherung liegen.
- Vor dem Laden einer Sicherung wird der aktuelle Stand unter `darts-app:backup-vor-import` abgelegt.

**Bekannte Einschränkungen**
- Daten liegen nur auf dem jeweiligen Gerät (so gewünscht). Wird der Browser-Speicher geleert, hilft nur die JSON-Sicherung.
- Im Claude-Artefakt wird die Sicherungsdatei über die Download-Funktion des Viewers gespeichert (mit Bestätigung). Ist sie nicht verfügbar, wird der Text zum Kopieren angezeigt.
- Echtes Vollbild ist nicht überall verfügbar (z. B. iPhone-Safari, eingebettete Ansicht). Dann greift der bildschirmfüllende Ersatz.
- Die Schriften werden von Google Fonts geladen. Offline wird die Systemschrift verwendet.

**Code-Review** (unabhängiger Prüf-Agent): 13 Befunde, alle behoben und mit Tests abgesichert. Behoben wurde unter anderem: kein Datenverlust bei defekter Speicherkennung, kein doppeltes Zurück bei Doppelklick, gültige Finishes bei der Summeneingabe, bereinigte Importdaten und Schutz vor eingeschleustem HTML. Außerdem stellt die App nach dem Neuladen die Ansicht wieder her, und die Zurück-Taste wirkt danach sofort.

**Tests** (`tests/run.js`, Playwright): 227 Prüfungen bestanden. Regeln aller Spiele, Checkouts, Migration aus Version 1, Bedienabläufe, Zurück-Taste, Vollbild, Tastatur am PC, Layout in der Testmatrix 360×800, 390×844, 800×360, 768×1024, 1024×768, 1366×768, 1920×1080, 2560×1440. Kontraste aller Farbpaare ≥ 4,5:1 in Hell und Dunkel.

## 1.0.0

- Shanghai-Zähler für 1–8 Spieler (Original in `archiv/shanghai-1.0.0.html`).
