# Konzept: Darts-App 2.0

**Stand:** 01.12.2026 · **Status:** Freigegeben am 01.12.2026 (bisherige Artefakt-Adresse wird überschrieben, Speicherung nur auf dem Gerät, JSON-Export vorbereitet, Schwerpunkt auf einfacher Bedienung). Stufe 1 umgesetzt als Version 2.0.0, die Dartscheiben-Eingabe (aus Stufe 2 vorgezogen) als 2.1.0. Die weiteren Stufen werden 2.2.0 und 2.3.0.
**Ausgangslage:** Shanghai-Zähler, veröffentlicht als Version `1794866150-5dc3` (gilt künftig als **1.0.0**)
**Ziel:** Ein Dart-Zähler für Handy und Tablet mit allen gängigen Darts-Varianten, überarbeiteter Oberfläche und den Projektregeln (`CLAUDE.md`, `docs/ENTWICKLUNGSSTANDARD.md` 1.1).

---

## 1. Ziele und Rahmen

| Ziel | Umsetzung |
|---|---|
| Handy und Tablet als Hauptgeräte | Mobile-First, eigene Layouts für Handy hoch/quer und Tablet hoch/quer |
| PC-Regel aus `CLAUDE.md` | Am PC feste Kopfleiste mit Reitern und Menüband, Fenster mit Knopfleiste. Das Handy-Layout bleibt davon unberührt |
| Alle gängigen Varianten | Regel-Engine mit einem Modul pro Spiel (Abschnitt 4), in drei Ausbaustufen |
| Zurück-Taste | Ein Schritt pro Druck, die App wird erst ganz am Anfang verlassen (Abschnitt 6) |
| Entwicklungsstandard 1.1 | Vollbild-Button, responsive Layout, Versionsnummer, versionierte Daten mit Migration, Testmatrix |
| Bestehende Funktion bleibt | Shanghai bleibt mit allen bisherigen Optionen erhalten. Ein laufendes Spiel und die Spielerliste werden übernommen |

**Technik:** Weiterhin **eine einzige HTML-Datei** ohne Framework und ohne Build. So bleibt sie als Claude-Artefakt veröffentlichbar und später als APK verpackbar. Im Code sind die Bereiche klar getrennt: Designsystem (CSS-Tokens), Datenhaltung, Navigation, Eingabe und Spielmodule.

---

## 2. Gestaltung (UI/UX-Überarbeitung)

Grundlage sind die Plugin-Regeln von ui-ux-pro-max: Barrierefreiheit, Touch-Bedienung, Layout, Typografie, Animation und Navigation.

### 2.1 Stil
- **Dunkles Design als Standard**, ein **helles Design** ist umschaltbar (folgt sonst der Systemeinstellung). Dunkel passt zur Dartecke und blendet nicht.
- **Kräftig und blockartig**: große Zahlen, klare Flächen, wenig Dekoration. Das Spielgeschehen steht im Mittelpunkt.
- Die Farben folgen der Dartscheibe und sind **zugleich Bedeutung**: Single neutral, **Double grün**, **Triple rot** und **Bull/Bestwert gold**. Die Bedeutung hängt nie an der Farbe allein, sie steht immer auch als Buchstabe da (S/D/T).
- **SVG-Symbole statt Emojis** (z. B. 🎯 und 🏆 werden ersetzt). So sehen sie auf allen Geräten gleich aus.

### 2.2 Farb-Tokens (dunkel)
| Token | Wert | Zweck |
|---|---|---|
| `--bg` | `#0A0F0D` | Hintergrund |
| `--surface` | `#121A16` | Karten |
| `--surface-2` | `#1A241F` | Tasten, Eingabefelder |
| `--border` | `#2A3830` | Linien |
| `--text` | `#F3F6F4` | Text (Kontrast > 15:1) |
| `--text-muted` | `#9DB0A5` | Nebentext (Kontrast ≥ 4,5:1, wird geprüft) |
| `--double` | `#2FA65F` | Double, „Bestätigen“ |
| `--triple` | `#E5484D` | Triple, „Löschen“ |
| `--gold` | `#F2C14E` | Aktiver Spieler, Zielzahl, Bull, Höchstwerte |
| `--focus` | `#FFFFFF` | Fokusring für die Tastatur |

Das helle Design bekommt dieselben Token-Namen mit eigenen Werten. Im Code stehen keine Farbwerte direkt, nur Tokens.

### 2.3 Schrift und Größen
- **Zahlen und Überschriften:** „Bebas Neue“ (Vorschlag des Plugins für Sport). Sie ist schmal, kräftig und von Weitem lesbar. Die Restpunkte stehen am Handy in etwa 96 px und am Tablet in bis zu 160 px Höhe, über `clamp()`.
- **Fließtext:** „Source Sans 3“, mindestens 16 px, Zeilenhöhe 1,5.
- Laden über Google Fonts mit Systemschrift als Rückfall. In der APK werden die Schriften mitgeliefert, damit die App offline gleich aussieht.
- Für Punkte gilt `font-variant-numeric: tabular-nums`, damit die Zahlen beim Zählen nicht springen.

### 2.4 Bedienung
- **Tasten mindestens 48 × 48 px**, die Eingabetasten im Spiel deutlich größer (≥ 64 px). Der Abstand zwischen Tasten beträgt mindestens 8 px.
- Die **Eingabe liegt unten im Daumenbereich**, der Spielstand oben.
- **Kurze Rückmeldung bei jedem Tipp:** Animation von 150–250 ms und am Android-Gerät eine kurze Vibration (abschaltbar). Bei „Bewegung reduzieren“ entfallen alle Animationen.
- **Rückgängig ist immer sichtbar** und funktioniert unbegrenzt bis zum Spielbeginn zurück, auch nach dem Spielende.
- **Bildschirm bleibt an** während eines Spiels (Screen Wake Lock, soweit das Gerät es unterstützt).
- Optional gibt es eine **Sprachansage** über die Sprachausgabe des Geräts („Einhundertachtzig!“, „Noch 32“). Sie ist standardmäßig aus.
- Jede Taste hat eine Beschriftung für Screenreader. Der Fokus ist sichtbar, und alles lässt sich auch per Tastatur bedienen.

---

## 3. Aufbau und Navigation

### 3.1 Bereiche
| Bereich | Inhalt |
|---|---|
| **Spielen** | Variantenauswahl als Kacheln, gruppiert nach Kategorien (Klassiker, Party, Training). Oben „Letztes Spiel fortsetzen“ und die zuletzt gespielten Varianten |
| **Spieler** | Gespeicherte Spieler mit Name, Farbe und Kürzel. Anlegen, umbenennen, löschen |
| **Statistik** | Pro Spieler: Average, First-9-Average, Checkout-Quote, 180er, höchstes Finish, MPR (Cricket), Siege, Verlauf der letzten Spiele |
| **Mehr** | Einstellungen (Design, Vibration, Ansage, Eingabeart), Regeln aller Varianten, Datensicherung, Version und Änderungen |

**Ablauf eines Spiels:** Variante wählen → Einrichtung (Spieler, Reihenfolge, Optionen) → Spiel → Ergebnis (Revanche, neues Spiel, Statistik).

### 3.2 Navigation je Gerät
- **Handy:** Leiste unten mit 4 Einträgen (Spielen, Spieler, Statistik, Mehr). Während des Spiels ist sie ausgeblendet, damit die Eingabe den Platz hat.
- **Tablet:** Wie beim Handy, ab etwa 900 px Breite wird daraus eine schmale Seitenleiste links.
- **PC (Maus/Tastatur):** Feste Kopfleiste mit den Reitern und einem Menüband mit den Knöpfen des aktuellen Bereichs, nach Gruppen geordnet. Im Spiel sind das z. B. *Aufnahme* (Rückgängig, Daneben, Aufnahme beenden), *Spiel* (Neustart, Beenden), *Ansicht* (Scheibe/Tastenfeld, Vollbild). Fenster haben oben eine Knopfleiste mit Titel, den Hauptaktionen, Vollbild und Schließen.
- **Erkennung:** Die PC-Ansicht richtet sich nach dem Eingabegerät (`pointer: fine` und `hover`) **und** der Breite, nicht nach der Breite allein. So bleibt ein Tablet im Querformat in der Touch-Ansicht.
- **Vollbild-Button** oben rechts in jeder Ansicht. Er nutzt die echte Fullscreen API und wechselt das Symbol. Wo das nicht unterstützt wird (z. B. iPhone-Safari), schaltet er in eine bildschirmfüllende Ansicht ohne Ränder und zeigt einen kurzen Hinweis.

### 3.3 Spielbildschirm je Ausrichtung
| Gerät | Aufteilung |
|---|---|
| Handy hoch | Oben: aktiver Spieler groß (Rest/Ziel, Pfeile dieser Aufnahme, Checkout-Vorschlag). Darunter eine Zeile mit den anderen Spielern. Unten das Eingabefeld (ca. 50 % der Höhe) |
| Handy quer | Zwei Spalten: links Spielstand, rechts Eingabefeld |
| Tablet hoch | Oben eine vollständige Spielstandtabelle, Mitte der aktive Spieler, unten Eingabe als Tastenfeld oder Dartscheibe |
| Tablet quer | Drei Bereiche: Spielerliste links, aktiver Spieler und Scheibe in der Mitte, Tastenfeld rechts |
| PC | Wie Tablet quer, dazu Tastatureingabe (Zahl tippen, `D`/`T` für Double/Triple, `Enter` bestätigt, `Rück` macht rückgängig) |

---

## 4. Spielvarianten

„Alle“ Varianten gibt es nicht als feste Liste, denn regional gibt es viele Abwandlungen. Vorgeschlagen werden **26 Varianten**, die in Regelwerken, Vereinen und gängigen Zähler-Apps verbreitet sind. Abweichende Hausregeln werden als **Optionen** in der Einrichtung angeboten statt als eigene Spiele.

### 4.1 Klassiker (Stufe 1)
| Variante | Kurzregel | Wichtige Optionen |
|---|---|---|
| **X01** (301/501/701/901/1001, frei) | Von der Startzahl auf genau 0 spielen | Double-In, Double-Out, Master-Out (Double oder Triple), Straight-Out. Legs/Sets mit „Best of“ oder „First to“. Überwerfen (Bust) setzt die Aufnahme zurück |
| **Cricket** | 15–20 und Bull je dreimal treffen („schließen“). Danach punkten, solange der Gegner offen hat | Punkte an/aus („No-Score“) |
| **Cut-Throat-Cricket** | Wie Cricket, die Punkte gehen aber an die Gegner. Wenigste Punkte gewinnt | – |
| **Shanghai** (bestehend) | Runde n zielt auf n. S×1, D×2, T×3. S+D+T in einer Aufnahme ist Sofortsieg | 7/9/10/20 Runden, Shanghai-Sofortsieg, Bull-Runde (alles wie bisher) |
| **Around the Clock** | 1 bis 20 der Reihe nach treffen, dann Bull | Nur Doubles, nur Triples, D/T zählt als Sprung um 2/3 Felder, mit/ohne Bull |
| **Count-Up / High Score** | Festgelegte Zahl an Runden, höchste Summe gewinnt | Rundenzahl |

### 4.2 Party und Gruppe (Stufe 2)
| Variante | Kurzregel |
|---|---|
| **Killer** | Jeder hat eine Zahl. Wer sein Double trifft, wird „Killer“ und nimmt anderen Leben, indem er deren Double trifft (Option: Leben 3/5, auch Triple zählt) |
| **Halve-It** | Feste Zielfolge (z. B. 15, 16, D, 17, 18, T, 19, 20, Bull). Wer in einer Runde das Ziel verfehlt, verliert die Hälfte seiner Punkte |
| **Bermuda-Dreieck** | Wie Halve-It mit der Folge 12, 13, 14, D, 15, 16, 17, T, 18, 19, 20, Bull |
| **Baseball** | 9 Innings, Inning n zielt auf n, Treffer sind „Runs“ (S 1, D 2, T 3). Bei Gleichstand gibt es Extra-Innings |
| **Golf** | 9 oder 18 „Löcher“, Loch n zielt auf n. D = 1, T = 2, S = 3, daneben = 5 Schläge. Wenigste Schläge gewinnt |
| **Gotcha** | Wer zuerst genau 301 erreicht, gewinnt. Wer den Punktestand eines Gegners genau trifft, setzt diesen auf 0 zurück |
| **Scram** (2 Spieler) | Runde 1: einer „schließt“ Felder, der andere punktet auf offenen Feldern. Runde 2 mit getauschten Rollen |
| **Fußball** | Bull ist der „Ballbesitz“, danach zählen Doubles als Tore. Wer zuerst 10 Tore hat, gewinnt |
| **Sudden Death** | Jede Runde scheidet der Spieler mit der niedrigsten Aufnahme aus |
| **Nine Lives** | Around the Clock mit 3 Leben. Eine Aufnahme ohne Treffer kostet ein Leben |
| **Fives (51 by 5s)** | Nur durch 5 teilbare Aufnahmen zählen, und zwar Summe ÷ 5. Wer zuerst genau 51 hat, gewinnt |
| **Mickey Mouse** | Cricket mit 12–20, Doubles, Triples und Bull |
| **Tactics** | Cricket mit 10–20 und Bull |
| **Random Cricket** | Cricket mit zufällig gelosten Feldern |

### 4.3 Training (Stufe 3)
| Variante | Kurzregel |
|---|---|
| **Bob's 27** | Start mit 27 Punkten, D1 bis D20 nacheinander. Treffer bringen das Doppelte des Doubles, Fehlwurf zieht es ab. Bei 0 ist Schluss |
| **Checkout-Training** | Zufälliges Finish (z. B. 2–170) in 3 bzw. 9 Pfeilen. Gemessen wird die Quote |
| **121 / Catch 40** | Festes Finish mit begrenzten Pfeilen. Wer trifft, bekommt das nächste |
| **Double-Training** | Alle Doubles der Reihe nach oder zufällig. Zählt die Pfeile pro Treffer |
| **Treble-Training** | Wie Double-Training mit Triples (Schwerpunkt T20/T19) |
| **Scoring-Training (99 Darts)** | 33 Aufnahmen auf 20 (oder 19), Average und Verlauf |

### 4.4 Für alle Varianten
- **1–8 Spieler**, in X01 und Cricket auch **Teams** (2 gegen 2)
- **Startspieler** wechselt pro Leg und Revanche
- **Ausbullen** um den Anwurf (optional)
- **Computergegner** in mehreren Stärken für X01, Cricket und Around the Clock (Vorschlag, siehe Frage 3 in Abschnitt 10)
- **Checkout-Vorschläge** in X01 (2–170, berechnet und dabei an Double-/Master-Out angepasst)

---

## 5. Eingabe

Vier Eingabearten, je nach Variante voreingestellt und umschaltbar:

1. **Segment-Tastenfeld**: 1–20 im Raster, dazu 25/Bull und Daneben. Davor die Schalter **Double** und **Triple**, die nach einem Pfeil automatisch zurückspringen. Das ist der Standard für X01, Killer, Gotcha und Ähnliches.
2. **Summen-Eingabe (X01)**: Ziffernblock für die Summe der Aufnahme wie bei Turnier-Zählern. Dazu Schnelltasten für häufige Werte (26, 41, 45, 60, 81, 85, 100, 140, 180). Beim Checkout fragt die App nach der Zahl der Pfeile (für die Statistik).
3. **Zielfeld-Tasten**: Bei Spielen mit festem Ziel (Shanghai, Around the Clock, Halve-It, Golf, Baseball …) gibt es nur Single, Double, Triple und Daneben wie bisher. Bei Cricket je Feld eine Taste mit Treffermenge.
4. **Dartscheibe (SVG)**: Antippen des getroffenen Segments. Die Trefferfläche wird beim Tippen vergrößert, damit Triple- und Double-Ringe auch am Handy treffbar sind. Gedacht vor allem für das Tablet.

Grundsätzlich gilt: Jeder Pfeil lässt sich sofort korrigieren. Eine Aufnahme wird nach 3 Pfeilen nicht automatisch abgeschlossen, sondern erst nach kurzer Anzeige mit „Weiter“ oder automatisch nach 1,5 s (einstellbar). So lassen sich Tippfehler noch beheben.

---

## 6. Zurück-Taste

Jeder Navigationsschritt legt einen Eintrag mit `history.pushState` an. `popstate` geht genau einen Schritt zurück:

1. Ein offenes **Fenster** (Dialog, Regeln, Spielende) wird geschlossen.
2. **Im Spiel:** Zurück führt zur Variantenauswahl. Das laufende Spiel bleibt gespeichert und ist über „Fortsetzen“ wieder erreichbar. Es geht dabei nichts verloren, deshalb gibt es keine Sicherheitsabfrage. *Rückgängig* ist bewusst eine eigene Taste, keine Zurück-Funktion.
3. **Einrichtung → Variantenauswahl → zuletzt besuchter Reiter → Startseite.**
4. Erst auf der Startseite ohne offenes Fenster verlässt die App sich beim nächsten Druck.

Das gilt genauso in einer späteren Android-Fassung (WebView-Zurück wird an die App weitergereicht).

---

## 7. Daten, Versionen und Migration

- **Speicherort:** `localStorage` unter dem neuen Schlüssel `darts-app` mit Feld `schema: 1`. Pro Bereich gibt es getrennte Einträge (`darts-app:players`, `:settings`, `:game`, `:history`), damit ein Fehler nicht alles betrifft.
- **Migration von 1.0.0:** Beim ersten Start wird der alte Schlüssel `shanghai` gelesen. Spielerliste, Shanghai-Einstellungen und ein laufendes Spiel werden übernommen. Der alte Eintrag bleibt als Sicherung unverändert liegen und wird nicht gelöscht.
- **Weitere Migrationen** laufen schrittweise (`1→2→3`). Vorher wird der alte Stand als Sicherungskopie abgelegt.
- **Datensicherung:** Export und Import als JSON-Datei unter „Mehr → Datensicherung“. Das ist wichtig, weil Browser lokalen Speicher löschen können (privates Fenster, Speicher leeren).
- **Gleiche Adresse:** Die neue Fassung wird auf **dieselbe Artefakt-URL** veröffentlicht. Damit bleibt der Speicherort gleich und die Daten werden übernommen.
- **Versionen:** Shanghai gilt als **1.0.0**. Die neue Fassung beginnt mit **2.0.0** (Stufe 1), danach **2.1.0** (Stufe 2) und **2.2.0** (Stufe 3). Die Versionsnummer und die Änderungsübersicht sind in der App unter „Mehr“ sichtbar und stehen in `darts/CHANGELOG.md`.
- **Original bleibt erhalten:** `darts/archiv/shanghai-1.0.0.html`, dazu die Versionsgeschichte des Artefakts.
- **Spätere APK:** Paketkennung wird jetzt festgelegt (Vorschlag `de.sportundfreizeit.darts`), der Signaturschlüssel kommt erst mit dem ersten APK-Bau. Gebaut wird nur auf Anweisung.

---

## 8. Tests

- **Playwright** mit der Testmatrix aus Abschnitt 8.1: 360×800, 390×844, 768×1024, 1024×768, 1366×768, 1920×1080 und 2560×1440. Dazu Handy quer (800×360). Screenshots vorher/nachher.
- **Regeltests je Variante** mit festen Wurffolgen, z. B. X01-Bust, Double-Out, Cricket-Schließen und -Punkten, Shanghai-Sofortsieg, Killer-Leben, Halve-It-Halbierung.
- **Zurück-Taste:** Abfolge Dialog → Spiel → Einrichtung → Auswahl → Start → Verlassen.
- **Vollbild:** An/Aus, Escape, Rückfall ohne Fullscreen API, Neuaufbau des Layouts nach dem Wechsel.
- **Migration:** Alter `shanghai`-Stand (mit laufendem Spiel) wird geladen, danach weiterspielen und Daten prüfen. Beschädigte Daten führen zu einem sicheren Start, die Sicherung bleibt erhalten.
- **Kontraste** aller Tokens in Hell und Dunkel ≥ 4,5:1.

---

## 9. Vorgehen und Aufwand

| Stufe | Inhalt | Version | Aufwand (grob) |
|---|---|---|---|
| 1 | Grundgerüst, Designsystem, Navigation, Zurück-Taste, Vollbild, Datenhaltung und Migration, Spielerverwaltung, Eingabearten 1–3, **X01, Cricket, Cut-Throat, Shanghai, Around the Clock, Count-Up**, Statistik-Grundlage | 2.0.0 | eine längere Sitzung |
| 2 | Party-Varianten (14), Dartscheiben-Eingabe, Teams | 2.1.0 | eine Sitzung |
| 3 | Trainingsmodi (6), Statistik-Ansicht mit Verlauf, Computergegner, Sprachansage | 2.2.0 | eine Sitzung |

**Subagenten (sparsam, nach Abschnitt 10 des Standards):**
- **Regel-Recherche** (Stufe 1 und 2): Die Regeln der weniger bekannten Varianten werden gegen mehrere Quellen geprüft, bevor sie programmiert werden.
- **Responsive-/Vollbild-Prüfung** nach jeder Stufe über die gesamte Testmatrix.
- **Code-Review** nach Stufe 1, weil dort die Architektur festgelegt wird.

Integration und Abschlusstests übernimmt der Hauptagent. Nach jeder Stufe wird das Artefakt veröffentlicht. HTML-Datei und APK gibt es wie vereinbart nur auf Anweisung.

---

## 10. Offene Fragen zur Freigabe

1. **Umfang:** Passen die 26 Varianten und die Reihenfolge der drei Stufen, oder fehlt eine Variante, die ihr spielt?
2. **Statistik und Speicherung:** Reicht die Speicherung auf dem jeweiligen Gerät mit JSON-Sicherung? Die Alternative wäre ein geräteübergreifender Speicher im Artefakt, dann wären die Spieler auf Handy und Tablet dieselben.
3. **Computergegner:** gewünscht (Stufe 3) oder weglassen?
4. **Artefakt-Adresse:** Soll die neue Fassung die bisherige URL ersetzen (empfohlen wegen der Datenübernahme)? Das Original bleibt im Repository und in der Versionsgeschichte erhalten.
