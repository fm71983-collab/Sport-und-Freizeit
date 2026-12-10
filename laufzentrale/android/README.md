# Laufzentrale für Android

Echte Android-App der Laufzentrale mit eigener Claude- und Coros-Anbindung. Die Web-App (`../index.html`, `../runpotential/`) wird unverändert in eine WebView gepackt; die Brücke `app/src/web/bridge.js` stellt ihr die Laufzeit bereit, die sie in claude.ai von `window.claude` bekommt.

| Fähigkeit | In claude.ai | In der App |
|---|---|---|
| Coros-Daten (`mcp`) | Coros-Connector von claude.ai | direkt `https://mcp.coros.com/mcp`, eigene Anmeldung (OAuth mit dynamischer Registrierung und PKCE) im App-Fenster |
| Claude (`sample`) | Abo von claude.ai | Anthropic-API mit eigenem API-Schlüssel (Streaming); Analysen mit Claude Opus 5.5, Briefing mit Claude Haiku 5.5, umstellbar |
| Rennrecherche im Internet | Connector „Parallel Search“ | serverseitige Websuche der Claude-API (`web_search`/`web_fetch`) |
| Datenspeicher (`db`) | geräteübergreifend in claude.ai | lokal auf dem Gerät (`localStorage`, Schlüssel `lzdb:<Sammlung>`) |

API-Schlüssel und Coros-Token liegen app-privat in `SharedPreferences` (`lz_secure.xml`) und sind von Cloud-Backups ausgenommen. Netzwerkzugriffe laufen nativ (`MainActivity.Bridge.request`), damit keine CORS-Grenzen greifen.

## Identität und Version

- Paketkennung: `de.fm71983.laufzentrale` (bleibt dauerhaft gleich)
- Version 1.0.0, `versionCode` 1 (in `app/build.gradle`; bei jeder ausgelieferten APK erhöhen)
- Signatur: Release-Schlüssel `laufzentrale-release.jks`, Alias `laufzentrale`, SHA-256 `AD:50:E9:65:67:5A:4B:4B:30:75:07:88:E3:0A:F0:A4:5E:2E:A2:BA:86:F5:B1:87:01:DF:70:4D:CC:8F:06:F8`. Schlüssel und Passwörter liegen **nicht** im Repository (öffentlich), sondern in den Projektdateien des Claude-Projekts unter `laufzentrale-android/`. Ohne denselben Schlüssel lassen sich spätere Versionen nicht als Update installieren.

## Bauen

Voraussetzungen: JDK 17+, Android-SDK (Plattform 35), Netzzugang zu `dl.google.com` und `maven.google.com`.

```bash
cd laufzentrale/android
cp <projektdateien>/laufzentrale-android/{keystore.properties,laufzentrale-release.jks} .
./gradlew assembleRelease
# Ergebnis: app/build/outputs/apk/release/app-release.apk
```

Vor dem Bau kopiert die Aufgabe `prepareWeb` die aktuelle `index.html` samt HTML-Gerüst und Brücke nach `app/build/generated/webassets/web/`. Änderungen am Artefakt landen also beim nächsten Bau automatisch in der App.

## Bedienung

Beim ersten Start öffnet sich „Claude & Coros verbinden“: zuerst bei Coros anmelden (Pflicht), dann optional den Claude-API-Schlüssel aus der Claude Console eintragen. Später erreichbar über Einstellungen › „Claude & Coros“ › „Verbindungen verwalten“.

Zurück-Taste: schließt zuerst ein offenes Fenster (Einstellungen, Tagesübersicht, Editor, Verbindungsfenster), geht dann zum vorherigen Reiter und verlässt erst danach die App. Vollbild-Videos/-Elemente werden zuerst verlassen.

## Tests

```bash
python3 tests/prep_web.py /tmp/lztest/web
LZ_WEB=/tmp/lztest/web node tests/bridge-test.js /tmp/lztest/shots
```

Der Test simuliert die native Schnittstelle im Browser und bildet Coros-MCP (Discovery, Registrierung, Token, SSE-Antworten, Sitzungs-ID) und die Claude-API (Streaming, falscher Schlüssel) nach. Geprüft auf 390 × 844 und 1366 × 768: Verbindungsfenster, Coros-Anmeldung, Schlüsselprüfung, Laden aller Coros-Daten, gestreamtes Briefing, Einstellungsabschnitt, Zurück-Taste (Fenster → Reiter → App verlassen), kein seitliches Scrollen, keine Skriptfehler.

Nicht geprüft: der echte Coros-Anmeldeserver (aus der Bauumgebung nicht erreichbar) und die nativen Java-Teile auf einem Gerät.
