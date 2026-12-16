# Architektur von Alles Baby

Stand: App 2.31, 16.12.2026. Die aktuelle Cache-Version steht in `public/sw.js`.

Dieses Dokument ist für alle, die den Code von Alles Baby zum ersten Mal sehen. Es erklärt, wie die App aufgebaut ist, wo was steht und worauf man achten muss. Für Gestaltung und Texte gilt der Styleguide `docs/styleguide-pwa.md`, für das Veröffentlichen die `README.md`.

**Zeilennummern** stehen hier bewusst nicht, weil sie sich bei jeder Änderung verschieben. Gesucht wird nach Funktionsnamen (zum Beispiel `function portionFactor`) oder nach den Abschnittsüberschriften im Code. Die Überschriften sehen so aus: `// ════════════════ BEIKOST ════════` (große Abschnitte) und `// ── Kita ──` (Unterabschnitte). Am schnellsten geht die Suche über alle Dateien in `public/js/` (im Editor „In Dateien suchen“).

---

## 1. Überblick

### 1.1 Was die App ist

Eine Web-App (PWA) ohne Build-Schritt und ohne Bibliotheken im Browser. Netlify veröffentlicht den Ordner `public/` so, wie er ist. Alles, was die App braucht, liegt in diesem Ordner: Schriften, Icons, Rezepte, Lebensmittel.

| Datei | Inhalt |
|---|---|
| `public/index.html` | Nur noch das Grundgerüst: Kopf mit Icons und Manifest, das HTML der Oberfläche (Ladebildschirm, Kopfzeile, Inhaltsbereich, Navigation, Fenster) und die Einbindungen von CSS und JavaScript. Etwa 230 Zeilen. |
| `public/css/basis.css` | Schriften, Farben und Abstände (Tokens aus dem Styleguide), Grundgerüst, Navigation, Karten, Knöpfe, Formulare. |
| `public/css/bereiche.css` | Icons und alle Bereiche der App. |
| `public/js/01-…` bis `09-…` | Das JavaScript, nach Bereichen aufgeteilt, siehe 1.3. |
| `public/rezepte.json` | 184 Rezepte. Wird beim Start geladen. Regeln: Projektdokument „Regeln für Rezept-Lieferungen“. |
| `public/prep_guide.json` | 96 Lebensmittel mit Zubereitungshinweisen und Aliasen (andere Schreibweisen). Wird beim Start geladen. |
| `public/spielideen.json` | 75 Spielideen mit Phase, Bereich und Kern-Kennzeichen, dazu die Umbenennungsliste. Wird beim Start geladen. Format: Abschnitt 8. |
| `public/entwicklung.json` | Meilensteine, Phasen, Spielzeug und Lieder. Wird beim Start geladen. Format: Abschnitt 8. |
| `public/tag_katalog.json` | Die 38 Rezept-Tags mit Gruppe und Anzeigename. Wird beim Start geladen. Einzige Stelle, an der Tags gepflegt werden. |
| `public/sw.js` | Service Worker: Offline-Betrieb und Aktualisierung. |
| `public/manifest.json` | Angaben für die Installation auf dem Startbildschirm. |
| `public/fonts/`, `public/licenses/` | Schriften Outfit und Figtree (lokal, keine Google-Server) und ihre Lizenzen. |
| `netlify/functions/hit.mjs` | Nimmt anonyme Zählmeldungen entgegen (`/api/hit`). |
| `netlify/functions/stats.mjs` | Statistikseite mit Passwort (`/statistik`). |
| `netlify/lib/stats.mjs` | Gemeinsame Zähl-Logik der beiden Funktionen. |
| `netlify.toml` | Netlify-Einstellungen: veröffentlichter Ordner, Funktionen, Header. |
| `docs/` | Styleguide, Tag-Katalog (Arbeitsfassung), Spielideen-Text, dieses Dokument. |
| `tests/` | Automatische Prüfungen (siehe `README.md`, Abschnitt Tests). |

### 1.2 Bereiche der App und wo sie im Code stehen

Unten gibt es fünf Tabs. Jeder Tab hat eine Zeichenfunktion, die HTML als Text zurückgibt. Die Liste steht in `const RENDERS` (in `09-sicherung-statistik-start.js`), `render` und `go` im Abschnitt `TABS`.

| Tab | Zeichenfunktion | Abschnitt im Code | Inhalt |
|---|---|---|---|
| 0 Home | `renderHome` | `HOME` | Startseite mit Karten (Stillen und Fläschchen, Schlaf, Beikost, Outfit, Phase, Momente, Vorsorge, Weihnachten). Welche Karten erscheinen: `HOME_CARDS`, Unterabschnitt „Home anpassen“. |
| 1 Schlaf | `renderSleep` | `SCHLAF (2.6)` | Timer, Vorhersage des nächsten Schläfchens, Nachtragen. |
| 2 Essen | `renderBeikost` | `BEIKOST`, `BEIKOSTREIFE`, `REZEPTFILTER (2.7)`, `PORTIONSRECHNER (2.20)`, `Unser Kochbuch (2.27)` | Zwei Unterseiten (`S.beikostHubTab`): Lebensmittel (Leitfaden mit Zubereitung, „probiert“, Reaktionen) und Rezepte (Liste, Filter, Sammlungen, Kochbuch). |
| 3 Entwicklung | `renderEntwicklung` | `PHASEN-ANSICHT`, Funktionen `renderJourney`, `renderPhaseView` | Zeitstrahl mit Meilensteinen und Phasen, Spielideen, Lieder, Spielzeug. |
| 4 Mehr | `renderMehr` | `MEHR`, `APP-INFO SUBPAGES`, `SUB PAGES` | Liste der Unterseiten, siehe unten. |

**Unterseiten** öffnen sich mit `openSubPage(name)` (setzt `subPage` und springt in Tab 4). `renderMehr` entscheidet anhand von `subPage`, welche Seite gezeichnet wird:

| `subPage` | Funktion | Inhalt |
|---|---|---|
| `milestones` | `renderMilestones` | Meilensteine abhaken |
| `notes` | `renderNotes` | Notizen |
| `activities` | `renderActivities` | Spielideen als eigene Seite |
| `teething` | `renderTeething` | Zahnen |
| `profile` | `renderProfile` | Baby-Angaben, Messwerte mit Verlauf |
| `homeCustomize` | `renderHomeCustomize` | Startseite anpassen |
| `outfit` | `renderOutfit` | Outfit Guide mit Wetter (Abschnitt `OUTFIT GUIDE`) |
| `support` | `renderSupport` | Einen Kaffee spendieren |
| `legal` (auch `hinweise`, `impressum`, `datenschutz`) | `renderLegal` | Hinweise, Impressum, Datenschutzerklärung |
| `backup` | `renderBackup` | Datensicherung (Abschnitt `DATENSICHERUNG`) |
| `memories` | `renderMemories` | Momente zum Teilen (Abschnitt `MOMENTE ZUM TEILEN (2.12)`) |
| `vorsorge` | `renderVorsorge` | Vorsorgeuntersuchungen (Unterabschnitt `Vorsorge`) |
| `kita` | `renderKita` | Kitaeingewöhnung (Unterabschnitt `Kita`) |

Weitere Inhalte ab dem ersten Geburtstag (Familienkost, Geburtstagsfeier, Lauflernschuhe) stehen im Abschnitt `ERSTES JAHR UND DANACH (2.19)`.

### 1.3 Dateien im Ordner `public/js/`

Die Dateien werden in `index.html` als normale Skripte mit `defer` in fester Reihenfolge geladen (kein Modul, kein Build-Schritt). Die Nummer vorn ist die Reihenfolge. Alle Dateien teilen sich einen gemeinsamen Gültigkeitsbereich: Was oben in einer Datei mit `let`, `const` oder `function` steht, ist in allen anderen bekannt, sobald die Datei geladen ist.

| Datei | Inhalt (Abschnitte im Code) |
|---|---|
| `01-grundlagen.js` | Höhe des Bildschirms auf iPhones, Icons (`ICON_PATHS`, `icon`), Baby-Profil, App-Icon, Onboarding, Plausibilität, Namensvergleich |
| `02-inhalte-zustand.js` | Laden der Inhalte (`initContent`, `applyContent`, `initPrepGuide`, `initRecipes`), Zuordnung von Zutaten zu Lebensmitteln, Kochbuch, Zustand `S` (`STATE`), Hilfsfunktionen, Kopfzeile, Foto, Speichern und Laden (`DB (localStorage)`: `sanitizeState`, `buildPersistState`, `loadLocal`) |
| `03-oberflaeche-home.js` | Start (`launch`), Tabs und `render`, Hinweise, Portionsrechner (`portionFactor`, `scaleAmount`), geöffnetes Rezept (`renderRecipeBody`), Home, Beikostreife, Schlaf, Kalender |
| `04-beikost.js` | Essen-Tab: Lebensmittel-Leitfaden, „probiert“ und Reaktionen, Zubereitungsfenster, Rezeptliste (`renderBeikost`) |
| `05-mehr-entwicklung.js` | Mehr-Tab, App-Infos und Rechtstexte, Unterseiten, Entwicklung und Phasen (`renderEntwicklung`, `renderJourney`, `phaseIdeas`), Messwerte, Baby-Angaben |
| `06-outfit.js` | Outfit Guide: Wetter (Open-Meteo), UV, Kleidungsempfehlung, Home-Karte |
| `07-rezeptfilter.js` | Tag-Katalog (`TAG_CATALOG`), Rezeptfilter (`RF`, `rfFiltered`), Filterblatt, „Immer für Hanna“, Kopfbereich des Rezept-Tabs, Sammlungen |
| `08-momente-erstes-jahr.js` | Momente zum Teilen, Erstes Jahr und danach (Familienkost, Geburtstag, Vorsorge, Kita, Lauflernschuhe) |
| `09-sicherung-statistik-start.js` | Datensicherung, anonyme Statistik, Barrierefreiheit, Freigabe der Klick-Funktionen, Liste `RENDERS`, Startpunkt `INIT` |

**Regel für Code, der beim Laden sofort läuft** (alles, was nicht in einer Funktion steht, zum Beispiel `const X=[funktionA,funktionB]` oder `setInterval(funktion,…)`): Er darf nur Namen aus derselben oder einer früheren Datei benutzen. Sonst bricht die Datei beim Laden mit einem ReferenceError ab. Deshalb steht zum Beispiel `RENDERS` in der letzten Datei. Innerhalb von Funktionen ist die Reihenfolge egal, weil sie erst nach dem Laden aller Dateien aufgerufen werden.

**Neue Datei:** in `index.html` als `<script defer src="/js/…"></script>` an der passenden Stelle eintragen und in `ASSETS` von `sw.js` aufnehmen (sonst fehlt sie offline, `tests/offline.py` meldet das).

---

## 2. Zustand: das Objekt `S`

### 2.1 Aufbau

Alle Bereiche teilen sich ein Objekt `S` (Abschnitt `STATE`). Die Vorgabewerte stehen dort in `let S={...}`. Wichtige Felder:

| Feld | Inhalt |
|---|---|
| `notes` | Notizen `{text, date, id}` |
| `ms`, `msDate` | Abgehakte Meilensteine und ihr Datum (Schlüssel `Woche-Index`, zum Beispiel `"26-3"`) |
| `naps`, `activeNap`, `sleepDaily` | Schlaf: Einträge, laufender Timer, Tageswerte |
| `feedings` | Stillen und Fläschchen (höchstens 500, die ältesten fallen weg) |
| `beikost.tried`, `beikost.reactions` | Probierte Lebensmittel (Kennung des Lebensmittels zu Datum) und Reaktionen |
| `beikostCustom`, `beikostAgeOverride`, `beikostCollapsed`, `beikostSigns`, `beikostReady` | Eigene Lebensmittel, Altersfreigaben, aufgeklappte Kategorien, Reifezeichen |
| `prepNotes` | Eigene Notizen zu Lebensmitteln |
| `recipesCooked` | Rezept-Kennung zu Datum „zuletzt gekocht“ (`YYYY-MM-DD`) |
| `recipeBook` | Unser Kochbuch: Rezept-Kennung zu Zeitpunkt des Hinzufügens (ISO-Text) |
| `recipeExpanded` | Welches Rezept gerade aufgeklappt ist (höchstens eines) |
| `recipePrefs`, `portionAdults` | Einstellungen „Immer für Hanna“ (Alter, Ernährung, ohne Ei und so weiter) und Zahl der Erwachsenen im Portionsrechner |
| `ideaTried`, `ideaFav` | Spielideen „ausprobiert“ (Titel zu Datum) und Lieblinge (Titel zu `true`). **Der Titel ist die Kennung.** |
| `profileWeight`, `profileHeight`, `teething` | Messwerte und Zähne |
| `moments`, `momentsInit`, `momentsNotify`, `momentsLastPopup`, `memoriesSeen` | Momente zum Teilen |
| `vorsorge`, `kitaStart`, `kitaCheck`, `footCm`, `famSteps`, `famHidden`, `famRulesAck`, `bdayCeleb` | Vorsorge, Kita, Lauflernschuhe, Familienkost, Geburtstag |
| `homeHidden`, `seasonHidden`, `roomTemp`, `safetyAck`, `rfHintClosed`, `bkStartOpen`, `bkStartHidden` | Anzeige-Einstellungen |
| `icalUrl`, `icalEvents`, `icalImport` | Kalender-Import (Funktion zurzeit abgeschaltet, Daten bleiben erhalten) |
| `beikostHubTab`, `beikostRecipeQuery`, `beikostRecipeFilter`, `beikostRecipeSearchOpen` | Zuletzt gewählte Unterseite und Suche im Essen-Tab |
| `beikostAddMsg` | Nur zur Laufzeit (kurze Bestätigung), wird beim Laden immer geleert |

Nicht in `S`, sondern als eigene Variablen: `curTab` und `subPage` (wo man gerade ist), `RF` (Rezeptfilter der aktuellen Sitzung, wird nicht gespeichert), `RECIPES`, `PREP_GUIDE`, `PREP_GUIDE_ALIASES`, `BEIKOST_BASE_FOODS` (geladene Inhalte).

### 2.2 Speichern und Laden

Alles steht im Abschnitt `DB (localStorage)`.

- **`dbSave()`** schreibt `S` nach jeder Änderung als JSON unter dem Schlüssel `h_s`. Vorher läuft `buildPersistState`.
- **`buildPersistState(base)`** ruft `sanitizeState` auf und entfernt das Profilfoto (`avatar`, `avatarUrl`). Das Foto liegt in einem eigenen Schlüssel, damit ein großes Bild nicht den ganzen Speicher sprengt (Safari erlaubt etwa 5 Megabyte).
- **`loadLocal()`** liest `h_s`, repariert den Inhalt mit `sanitizeState` und legt ihn über die Vorgabewerte von `S`. Das Foto kommt aus `h_avatar`. Ein Foto aus sehr alten Ständen (im Zustand gespeichert) wird einmalig umgezogen (`migrateLegacyAvatar`).
- **`sanitizeState(raw)`** ist die wichtigste Schutzfunktion. Sie nimmt beliebige, auch kaputte oder alte Daten und gibt einen gültigen Zustand zurück: falsche Typen werden zu leeren Werten, ungültige Datumsangaben fallen weg, unbekannte Kennungen werden gefiltert. **Jedes Feld, das gespeichert werden soll, muss hier stehen.** Ein Feld, das nur in den Vorgabewerten von `S` steht, aber nicht in `sanitizeState` übernommen wird, wird beim nächsten Laden auf den Vorgabewert zurückgesetzt.
- **`detectLostState()`** warnt, wenn das Onboarding schon einmal durchlaufen wurde (`h_init` vorhanden), aber `h_s` fehlt. Dann hat der Browser die Daten gelöscht.
- Speichern scheitert, wenn der Speicher voll ist oder im privaten Modus. Dann zeigt `warnSaveFailed` einen Hinweis.

**Regel:** `sanitizeState`, `buildPersistState` und `loadLocal` nur ändern, wenn es nicht anders geht, und nur mit dem Datentest (`tests/daten.py`). Für Familien gibt es keine Sicherung auf einem Server. Wer alte Daten falsch liest, löscht sie.

### 2.3 Alle Speicherschlüssel

Geprüft gegen den Code am 15.12.2026 (Suche nach `localStorage.` und `sessionStorage.`).

**localStorage (bleibt dauerhaft auf dem Gerät)**

| Schlüssel | Konstante im Code | Inhalt |
|---|---|---|
| `h_s` | `LS_KEY` | Der ganze Zustand `S` als JSON (ohne Foto) |
| `h_init` | `STATE_INIT_KEY` | Zeitpunkt des ersten Onboardings. Dient zum Erkennen von Datenverlust. |
| `h_probe` | `PROBE_KEY` | Wird nur kurz geschrieben und gelöscht, um zu prüfen, ob Speichern möglich ist |
| `babyName` | `BABY_NAME_KEY` | Name des Kindes |
| `birthDate` | `BABY_BIRTH_KEY` | Geburtsdatum `YYYY-MM-DD` |
| `dueDate` | `BABY_DUE_KEY` | Errechneter Termin `YYYY-MM-DD` (für das korrigierte Alter) |
| `beikostStartDate` | `BABY_BEIKOST_KEY` | Beginn der Beikost |
| `babyPronoun` | `BABY_PRONOUN_KEY` | `er`, `sie` oder leer (dann neutral) |
| `h_avatar` | `AVATAR_KEY` | Profilfoto als Daten-URL |
| `hanna_recipes` | `RECIPES_LS` | Zwischenspeicher der zuletzt geladenen `rezepte.json`, damit Rezepte auch offline da sind |
| `outfitWeatherCache` | `OUTFIT_WEATHER_KEY` | Zuletzt geladenes Wetter |
| `outfitLocationCache` | `LOCATION_KEY` | Gewählter Ort mit Koordinaten |
| `h_geoCache` | `NOMINATIM_CACHE` | Ortsnamen zu Koordinaten (höchstens 20 Einträge) |
| `h_lastBackup` | `BACKUP_LAST_KEY` | Zeitpunkt der letzten Datensicherung |
| `h_backupSnooze` | (direkt im Code) | „Später erinnern“ bei der Datensicherung |
| `h_statsConsent` | `STATS_CONSENT_KEY` | Einwilligung zur Statistik: `yes` oder `no` |
| `h_statsConsentAt` | `STATS_CONSENT_AT` | Zeitpunkt der Entscheidung |
| `h_statsPendingInstall` | `STATS_PENDING_INSTALL` | Installation vor der Einwilligung, wird erst nach „Ja“ gemeldet |
| `h_clicksAfterOnboarding` | `STATS_CLICKS` | Zählt die ersten Klicks nach dem Onboarding (die Frage zur Statistik erscheint erst danach) |
| `h_statsOff` | `STATS_OFF_KEY` | Alter Schalter bis 2.12, wird beim Lesen in `h_statsConsent` übernommen |

**sessionStorage (nur bis die App geschlossen wird)**

| Schlüssel | Inhalt |
|---|---|
| `_prepGuideCache` | `prep_guide.json` für die laufende Sitzung |
| `_prepNotes` | Alter Ort für Lebensmittel-Notizen bis 1.7. Wird einmal nach `S.prepNotes` übernommen und gelöscht. |
| `h_restored` | Merker nach dem Wiederherstellen einer Sicherung, zeigt einmal „Willkommen zurück“ |

**Datensicherung** (Abschnitt `DATENSICHERUNG`): `buildBackup` erzeugt eine JSON-Datei mit Profil (Name, Daten, Pronomen), dem bereinigten Zustand und dem Ort, `backupFileName` gibt ihr den Namen. Beim Wiederherstellen liest `onBackupFile` die Datei, `parseBackup` prüft sie, `confirmImport` schreibt Profil, `h_s` (über `buildPersistState`), `h_init` und den Ort zurück und lädt die App neu.

---

## 3. Ablauf

### 3.1 Start

Der Startpunkt ist ganz unten in `09-sicherung-statistik-start.js` (`INIT`): `window.addEventListener('load', ...)`.

1. `initStats()` startet die Statistik (sendet nur mit Einwilligung, siehe Abschnitt 5).
2. `applyBabyProfile()` liest Name, Geburtsdatum und Termin. `registerServiceWorker()` meldet `sw.js` an.
3. `initContent()` lädt `spielideen.json`, `entwicklung.json` und `tag_katalog.json` gleichzeitig, `applyContent()` verteilt sie auf `MILESTONES`, `JOURNEY_PHASES`, `PLAY_IDEAS`, `PHASE_TOYS`, `SONGS`, `TAG_CATALOG` und die Umbenennungsliste `IDEA_RENAMES`. **Das muss vor `loadLocal()` passieren**, weil `sanitizeState` beim Laden die Umbenennungsliste braucht. Fehlt eine Datei (kein Netz und noch nie geladen), startet die App trotzdem, nur ohne diese Inhalte. Gespeicherte Daten gehen dabei nicht verloren.
4. `needsOnboarding()`: Fehlen Name, Geburtsdatum oder Termin, zeigt `showOnboarding()` die Einrichtung und der Start endet hier. Nach dem Onboarding lädt die App neu.
5. `loadLocal()` lädt den Zustand, `detectLostState()` prüft auf Datenverlust.
6. `initPrepGuide()` lädt `prep_guide.json` (erst aus `_prepGuideCache`, sonst aus dem Netz).
7. `initRecipes()` lädt `rezepte.json`: Zuerst wird der Zwischenspeicher `hanna_recipes` genommen (sofort da), dann die frische Datei aus dem Netz (`cache:'no-store'`). Klappt das Netz nicht, bleibt der Zwischenspeicher.
8. `launch()` blendet den Ladebildschirm aus, setzt Kopfzeile und Altersanzeige und zeichnet Tab 0 mit `go(0)`. Danach wird im Hintergrund das Wetter geholt.

Schlägt etwas fehl, versucht die App trotzdem zu starten. Geht auch das nicht, erscheint „Ladefehler“ mit einem Knopf zum Neuladen.

### 3.2 Zeichnen der Oberfläche

Es gibt kein Framework. Jede Seite ist eine Funktion, die HTML als Text zurückgibt.

- **`render(options)`** ruft die Zeichenfunktion des aktuellen Tabs auf (`RENDERS[curTab]`) und setzt das Ergebnis in `#cnt-inner`. Danach: Hinweise (`renderToast`), Foto, Scrollposition. Im Essen-Tab bleibt die Scrollposition erhalten, sonst geht es nach oben. Mit `{preserveScroll:true}` bleibt sie überall erhalten.
- **`go(i)`** wechselt den Tab, **`openSubPage(name)`** öffnet eine Unterseite.
- **Teilweises Neuzeichnen** aus Leistungsgründen: Rezeptkarten werden beim Öffnen und beim Kochbuch einzeln ersetzt (`toggleRecipeExpand`, `rerenderRecipeCard`), der Rezeptfilter ersetzt nur Kopfbereich und Liste (`rfRefresh`).
- **Fenster** (Modale): `openAppModal(titel, html)` und `closeModal()`. Das Fenster beginnt beim Öffnen immer oben.
- **Kurze Hinweise:** `showToast(text)`, mit „Rückgängig“: `showUndoToast(text, funktion)`.
- **Texte mit dem Kind:** Platzhalter `__BABY__`, `__ER__`, `__IHM__`, `__IHN__`, `__SEIN__` werden mit `resolveBaby` ersetzt (Funktion `babyPronouns`). Nie „er“ oder „sein“ fest schreiben.
- **Sicherheit:** Alles, was aus Daten oder Eingaben kommt, geht durch `escHtml`, bevor es ins HTML kommt.

### 3.3 Klicks

Klicks stehen direkt im HTML als `onclick="funktion(...)"` (etwa 190 Stellen). Seit der Aufteilung (normale Skripte statt Modul) ist jede Funktion, die oben in einer Datei mit `function` steht, automatisch global erreichbar. Die zentrale Liste `Object.assign(window,{ ... })` in `09-sicherung-statistik-start.js` (Abschnitt `FREIGABE FÜR KLICKS IM HTML`) ist geblieben, damit sichtbar ist, welche Funktionen aus dem HTML aufgerufen werden.

**Stolperfalle:** Eine gelöschte oder umbenannte Funktion muss aus der Liste raus, sonst bricht die letzte Datei beim Start mit einem ReferenceError ab und die App bleibt beim Ladebildschirm stehen. Neue Klick-Funktionen bitte in die Liste aufnehmen (zur Übersicht).

Fast jeder Klick ruft am Anfang `tapFeedback()` auf (kurze Vibration auf Android), ändert `S`, speichert mit `dbSave()` und zeichnet mit `render()` neu.

---

## 4. Service Worker (`public/sw.js`)

- **Zwischenspeicher beim Installieren:** die Liste `ASSETS` (Startseite, `index.html`, alle Dateien aus `css/` und `js/`, Manifest, alle fünf JSON-Dateien, Schriften, Icons).
- **CSS und JavaScript** (`/css/`, `/js/`) kommen wie `index.html` zuerst aus dem Netz, offline aus dem Zwischenspeicher. So passen Skripte und Seite immer zusammen, genau wie früher, als der Code in `index.html` stand.
- **Startseite:** zuerst aus dem Netz, bei fehlendem Netz aus dem Zwischenspeicher. So sieht man nach einer Veröffentlichung sofort den neuen Stand.
- **JSON-Dateien:** zuerst aus dem Netz. Damit kommen neue Rezepte und Lebensmittel ohne Zutun an, auch ohne neue Cache-Version. Offline greift der Zwischenspeicher.
- **Alles andere** (Schriften, Icons): zuerst aus dem Zwischenspeicher.
- `/api/` und `/statistik` gehen nie über den Zwischenspeicher.
- **Cache-Version:** `const CACHE = 'babyapp-v…'` (Zahl um eins hochzählen). Beim Aktivieren löscht der Service Worker alle Zwischenspeicher mit anderem Namen. **Bei jeder Veröffentlichung hochzählen.** Sonst behalten installierte Apps alte Schriften, Icons oder (bei fehlendem Netz) eine alte `index.html`.
- Neue Dateien in `public/`, die offline gebraucht werden, müssen in `ASSETS` eingetragen werden.
- Header: In `netlify.toml` (Repository) und als Datei `_headers` im Paket zum Hochladen von Hand. `sw.js` wird nie im Browser zwischengespeichert (`Cache-Control: no-cache`).

---

## 5. Externe Dienste und Statistik

| Dienst | Wofür | Wann | Wo im Code |
|---|---|---|---|
| Open-Meteo (`api.open-meteo.com`, `geocoding-api.open-meteo.com`) | Wetter und Ortssuche für den Outfit Guide | Beim Start im Hintergrund, wenn ein Ort gespeichert ist, und auf der Outfit-Seite | Abschnitt `OUTFIT GUIDE`, Funktion `requestOutfitLocation` |
| OpenStreetMap Nominatim | Ortsname zu den Koordinaten des Standorts | Nur wenn der Standort freigegeben wurde | `NOMINATIM_CACHE` |
| Buy Me a Coffee | Nur ein Link | Wenn jemand tippt | `renderSupport` |
| Eigene Statistik `/api/hit` | Anonyme Zählung | Nur mit Einwilligung | Abschnitt `ANONYME NUTZUNGSSTATISTIK` |

**Statistik im Detail:**
- Gesendet wird nur auf `app.allesbabyapp.de` (`STATS_HOST`). Tests und Vorschauen senden nichts.
- Gesendet wird nur nach „Ja, gerne“ (`h_statsConsent` = `yes`). Die Frage erscheint erst nach ein paar Klicks nach dem Onboarding. Nach „Nein“ fragt die App frühestens nach 180 Tagen wieder.
- Ereignisse (`sendStat`): `start` (App oder Browser; nach mehr als 30 Minuten im Hintergrund zählt das Öffnen neu), `dauer` (vier Stufen: unter einer Minute, 1 bis 5, 5 bis 15, über 15 Minuten), `install` (Android).
- Inhalt: nur Ereignis und Stufe. Keine Kennung, keine Inhalte aus der App. Der Server speichert keine IP-Adressen und löscht nach 13 Monaten (`netlify/lib/stats.mjs`).
- Jede neue externe Einbindung vorher abstimmen und die Datenschutzerklärung anpassen (`renderLegal`, Teil „datenschutz“).

---

## 6. Rezepte

### 6.1 Laden und Zutaten

`initRecipes` lädt `rezepte.json` in `RECIPES`, `getRecipes()` liefert die Liste. Zutaten werden über `ensureIngredientFood` den Lebensmitteln aus `prep_guide.json` zugeordnet (mit Aliasen und Mustern wie `BASE_FOOD_PATTERNS`). Daraus entstehen die Markierungen „neu“ und „Reaktion“ an den Zutaten und der Filter „nur mit Probiertem“.

### 6.2 Rezeptfilter (Abschnitt `REZEPTFILTER (2.7)`)

- **`RF`** hält die Auswahl der Sitzung: `forHanna` (an das Kind angepasst), `ageOverride`, `sel` (gewählte Tags je Gruppe), `compatible` (nur mit Probiertem). `RF` wird nicht gespeichert.
- **`rfBase`** prüft einmal pro Durchgang die teuren Bedingungen: Alter (`ageRecommendation` gegen das korrigierte Alter `corrMonths()`), Nitrat-Sperre, Ernährung aus `recipePrefs`, Suche. Das Ergebnis wird zwischengespeichert (`_rfCache`, Schlüssel `rfCacheKey`).
- **`rfFiltered`** wendet die gewählten Tags an. In der Gruppe `frei-von` müssen alle gewählten Tags passen, in allen anderen Gruppen reicht einer.
- **Tags:** `TAG_CATALOG` (Kennung, Gruppe, Bezeichnung, geladen aus `public/tag_katalog.json`), dazu `TAG_GROUP`, `TAG_LABEL`, `GROUP_LABEL`, `TAG_SHORT`, `FREI_SHORT` (im Filterblatt unter „Ohne“ nur „Ei“, „Milch“ und so weiter). `hasTag(r,t)` prüft ein Rezept, mit einer Ausnahme: das Pseudo-Tag `kochbuch` prüft `S.recipeBook`.
- **Filterblatt** „Mehr Filter“: `openFilterSheet`, `renderFilterSheetBody`. **Kopfbereich** mit Suche, Chips und Sammlungen: `renderRecipeFilterBar`.
- **Sammlungen** sind voreingestellte Filter. Eine gewählte Sammlung bleibt als Kachel mit Rahmen stehen, erneutes Tippen setzt zurück (`rfReset`).

### 6.3 Portionsrechner (Abschnitt `PORTIONSRECHNER (2.20)`)

**Hier wird gerechnet:**
- `portionFactor(r)` liefert den Faktor für ein Rezept: `(Erwachsene + 1/3) / (Erwachsene im Rezept + Kinder im Rezept mal 1/3)`. Eine Kinderportion ist `PORTION_CHILD = 1/3` einer Erwachsenenportion. Nur Rezepte mit `portionen.erwachsene` ab 1 werden umgerechnet, alle anderen haben Faktor 1.
- `scaleAmount(text, faktor)` rechnet eine Mengenangabe wie „1,5 EL“ um. Dazu gehören `parseQty` (liest die Zahl, auch „½“), `roundQty` (rundet: g in 5er-Schritten, ml in 10er-Schritten, ab drei Stück ganze Zahlen, sonst halbe) und `fmtQty` (schreibt „½“ und Kommazahlen). Einzahl und Mehrzahl von Scheibe, Dose, Rolle, Glas: `PLURAL`, `SINGULAR`. „Prise“ wird nie umgerechnet.
- `portionAdults()` liest die gewählte Zahl der Erwachsenen (1 bis 4, Vorgabe 2) aus `S.portionAdults`, `setPortionAdults` speichert sie. Die Knöpfe zeichnet `renderPortionBlock`.

### 6.4 Geöffnetes Rezept und Kochbuch

- `renderRecipeCard(r, opts)` zeichnet eine Karte: Kopf (Zeit, Kochtopf, Titel, Merkmale) und, wenn geöffnet, den Inhalt aus `renderRecipeBody`.
- `renderRecipeBody` zeigt in dieser Reihenfolge: Zutaten als Tabelle (`renderIngRow`), „Für {Name} beachten“ (Feld `sicherheit`), Zubereitung mit Gesamtzeit (`prepTotal`), Tipps und Varianten (Feld `familienTipp` zuerst, dann `tips`), Abschluss mit „Heute gekocht“ und Kochbuchzeile, „Ähnliche Rezepte finden“ (`recipeSimilarTags`).
- In der Liste steht nur die erste Zeit aus `prepTime` (`prepShort`).
- **Kochbuch** (Unterabschnitt `Unser Kochbuch (2.27)`): `toggleRecipeBook` legt hinein oder nimmt heraus, `removeFromBook` zeigt dabei „Rückgängig“, `openBookCollection` öffnet die Sammlung. **Gekocht:** `cookRecipe` und `markRecipeCooked`. Wenn das Rezept ein noch nicht probiertes Lebensmittel enthält, fragt die App vorher nach (`openRecipeCookedChoice`).

### 6.5 Weihnachtszeitraum

`const SEASONS={weihnachten:{from:[11,20],to:[12,26],...}}` und `inSeason(tag)`: Vom 20. November bis 26. Dezember erscheinen die Weihnachtskarte auf der Startseite (`renderXmasCard`) und die Sammlung „Weihnachten“ als erste Kachel. Rezepte mit dem Tag `weihnachten` sind sonst nur über den Filter zu finden. Wer die Karte schließt, sieht sie im selben Jahr nicht wieder (`S.seasonHidden`). Niemand muss etwas umschalten.

---

## 7. Anleitungen an echten Beispielen

### 7.1 Neuen Bereich hinzufügen (Beispiel: Kitaeingewöhnung, Version 2.19)

1. **Entwurf** mit dem Styleguide abstimmen (Projektleitung gibt frei).
2. **Inhalte** als Konstante anlegen, hier `KITA_CHECK` im Unterabschnitt `Kita`. Größere Inhalte, die ein Inhaltsteam pflegen soll, gehören in eine eigene JSON-Datei in `public/` (Muster: `initContent` und Abschnitt 8), dann auch in `ASSETS` von `sw.js`.
3. **Zustand:** Felder in den Vorgabewerten von `S` anlegen (`kitaStart`, `kitaCheck`) **und** in `sanitizeState` mit strenger Prüfung übernehmen (Datum nur im Format `YYYY-MM-DD`, Häkchen nur als `true`/`false`). Ohne den Eintrag in `sanitizeState` sind die Daten nach dem nächsten Start weg.
4. **Seite:** Zeichenfunktion `renderKita()` schreiben und in `renderMehr` eintragen (`if(subPage==='kita') return renderKita();`). Einstieg aus der Mehr-Liste mit `openMehrSubPage('kita')` oder von anderen Tabs mit `openSubPage('kita')`.
5. **Klicks:** Funktionen wie `setKitaStart` schreiben (Muster: `tapFeedback()`, `S` ändern, `dbSave()`, `render()`) und in die Liste `Object.assign(window,{...})` eintragen.
6. **CSS** mit Tokens aus dem Styleguide, keine neuen Farben.
7. **Test** in `tests/` ergänzen (für 2.19 in `reg17.py`), Datensicherung prüfen (die neuen Felder gehen automatisch mit, weil die Sicherung den ganzen bereinigten Zustand enthält).
8. **Cache-Version** in `sw.js` hochzählen, Styleguide und dieses Dokument nachtragen.

### 7.2 Neues Rezeptfeld einführen (Beispiel: `sicherheit` und `familienTipp`, Version 2.29)

1. **Format festlegen** und an das Rezeptteam geben: optionale Liste `sicherheit` (Hinweise fürs Kind), optionaler Satz `familienTipp` (nur bei Tag `familienessen`). Steht in den Regeln für Rezept-Lieferungen.
2. **Die App muss ohne das Feld funktionieren.** Unbekannte Felder stören die alte App nicht, das Rezeptteam konnte deshalb schon liefern, bevor die App die Felder anzeigte.
3. **Lesen und absichern** in `renderRecipeBody`: nur Texte übernehmen (`typeof x==='string'`), leere weglassen, immer durch `escHtml`.
4. **Anzeigen:** `sicherheit` als Liste unter „Für {Name} beachten“ direkt nach den Zutaten, `familienTipp` als erster Tipp mit „So essen alle mit:“.
5. **Altes entfernen:** Der allgemeine Familiensatz (`renderFamTip`) ist dabei weggefallen.
6. **Test** über alle Rezepte (`tests/reg23.py`: jeder Hinweis erscheint, jeder Familientipp steht vorn).
7. Neue `rezepte.json` einspielen, Cache-Version hochzählen.

---

## 8. Inhaltsdateien (für Inhaltsteams)

Für alle Dateien gelten dieselben Regeln wie bei den Rezepten: komplette Datei liefern plus kurze Änderungsliste, keine Gedankenstriche, keine Abkürzungen, Zahlenbereiche mit „bis“, Pronomen über Platzhalter (`__BABY__`, `__ER__`, `__IHM__`, `__IHN__`, `__SEIN__`). Die Felder `hinweis` am Anfang jeder Datei erklären das Format kurz und werden von der App nicht gelesen. Nach jeder Änderung `npm test` laufen lassen: Der Inhaltstest zählt nach, der Datentest prüft, dass gespeicherte Häkchen erhalten bleiben. Sollzahlen stehen oben in `tests/inhalt.test.mjs`.

### 8.1 `public/spielideen.json`

```
{
  "hinweis": [...],
  "umbenennungen": { "Kissen-Landschaft": "Kissenlandschaft", ... },
  "ideen": [
    { "phase": 0, "kern": true, "title": "...", "cat": "motorik", "text": "...", "ms": "..." },
    ...
  ]
}
```

- `phase`: Nummer der Phase aus `entwicklung.json` (0 = Ankommen, 5 = die letzte Phase).
- `kern`: `true` für die Kernideen einer Phase. Sie stehen zusätzlich in der Phasenansicht unter „Spielideen für diese Phase“. Alle Ideen einer Phase erscheinen in der Liste der Spielideen.
- `cat`: Bereich, einer von `motorik` (Bewegung), `sprache` (Sprache), `sozial` (Miteinander), `kognitiv` (Entdecken).
- `ms`: optional, nur bei Kernideen. Text eines Meilensteins (wie in `entwicklung.json`), zu dem die Idee beim Meilenstein angezeigt wird.
- **Reihenfolge:** Innerhalb einer Phase erst die Kernideen, dann die übrigen. Die App mischt die Ideen nach Bereichen.
- **Titel ist die Kennung.** Titel ändern nur mit Eintrag in `umbenennungen`, Einträge dort nie löschen. Titel innerhalb einer Phase eindeutig halten.

### 8.2 `public/entwicklung.json`

```
{
  "hinweis": [...],
  "meilensteine": { "4": { "context": "...", "items": [ { "text": "...", "cat": "kognitiv", "tip": "..." } ] }, ... },
  "meilensteinErgaenzungen": { "26": [ { "text": "...", "cat": "...", "tip": "..." } ] },
  "phasen": [ { "n": [...], "name": "Ankommen", "m": "...", "range": "0 bis 3 Monate", "startM": 0, "from": 4, "to": 12, "wFrom": 0, "wTo": 13, "intro": "...", "areas": {...}, "calm": "..." } ],
  "spielzeug": [ { "toys": [ ["Name", "Ein Satz"] ], "ev": [...], "safe": "..." } ],
  "lieder": { "early": [...], "mid": [...], "late": [...] }
}
```

- `meilensteine`: Schlüssel ist die Lebenswoche. **Abgehakte Meilensteine sind unter Woche und Position gespeichert** (`"26-2"` = Woche 26, dritter Eintrag). Nie umsortieren, nie aus der Mitte löschen. Neue Meilensteine einer Woche kommen in `meilensteinErgaenzungen` (werden hinten angehängt).
- `phasen`: Reihenfolge fest, die Nummer ist die Phase in `spielideen.json` und in `spielzeug`. Wochen- und Monatsgrenzen (`from`, `to`, `wFrom`, `wTo`, `startM`) bestimmen, welche Phase gerade gilt.
- `spielzeug`: je Phase eine Liste aus Name und einem Satz, dazu ein Sicherheitstipp (`safe`).
- `lieder`: Lieder nach Alter (`early`, `mid`, `late`).

### 8.3 `public/tag_katalog.json`

Liste der Tags `{ "id", "label", "group", "groupLabel", "count" }`. Regeln und Zahlen: `docs/Tag_System.md`.


## 9. Bekannte Eigenheiten und Stolperfallen

1. **Spielideen: Der Titel ist die Kennung.** „Ausprobiert“ und „Lieblinge“ werden unter dem Titel gespeichert. Wird ein Titel geändert, muss der alte Titel in die Umbenennungsliste `umbenennungen` in `public/spielideen.json`: `"alter Titel": "neuer Titel"`. Beim Laden schreibt `sanitizeState` alte Einträge um (Variable `IDEA_RENAMES`). Einträge in der Liste nie löschen, es können noch alte Stände auf Geräten liegen. Die Probe dazu ist `tests/umbenennen.py`.
2. **Freigabeliste für Klicks** `Object.assign(window,{...})`: siehe Abschnitt 3.3. **Reihenfolge der Dateien:** Code, der beim Laden sofort läuft, darf nur Namen aus derselben oder früheren Dateien benutzen (Abschnitt 1.3).
3. **Cache-Version** bei jeder Veröffentlichung hochzählen, siehe Abschnitt 4.
4. **Tags:** Der Katalog steht nur in `public/tag_katalog.json`. Ein neuer Tag in einer bestehenden Gruppe braucht keinen Code, eine neue Gruppe schon (`GROUP_LABEL`, `SHEET_GROUPS`). Die Reihenfolge in der Datei ist die Reihenfolge der Filter.
5. **Korrigiertes Alter:** Altersfilter, Schlaf-Richtwerte und Phasen rechnen mit dem korrigierten Alter (`corrW`, `corrMonths`): ab dem errechneten Termin, wenn das Kind davor geboren wurde (Frühchen). Kam es nach dem Termin, gilt das echte Alter (seit 2.31). Die Kopfzeile zeigt immer das echte Alter (`ageW`).
6. **Meilensteine werden zusammengesetzt:** `meilensteine` plus `meilensteinErgaenzungen` aus `entwicklung.json` (die Ergänzungen werden beim Laden hinten an die Wochen angehängt). Abgehakte Meilensteine sind unter `Woche-Index` gespeichert. **Die Reihenfolge innerhalb einer Woche nicht ändern und nichts aus der Mitte löschen**, sonst passen gespeicherte Häkchen nicht mehr. Neue Meilensteine nur hinten anhängen.
7. **Rezeptkennung `id` nie ändern:** Kochbuch und „gekocht“ hängen daran.
8. **Zwischenspeicher für Inhalte:** `hanna_recipes` (localStorage) und `_prepGuideCache` (sessionStorage), dazu der Service Worker für alle JSON-Dateien (zuerst aus dem Netz). Beim Testen neuer JSON-Dateien deshalb einmal neu laden oder die Website-Daten löschen.
9. **Uhrzeit und Datum:** Kalenderdaten werden als `YYYY-MM-DD` gespeichert (`isoDate`), Zeitpunkte als ISO-Text. Für Kalender-Importe gibt es Umrechnungen nach `Europe/Berlin` (`getTzParts`).
10. **Speicher von Safari:** etwa 5 Megabyte. Deshalb liegt das Foto in einem eigenen Schlüssel und `feedings` ist auf 500 Einträge begrenzt.
11. **Texte:** keine Gedankenstriche, keine Abkürzungen (außer g, kg, ml, cm, EL, TL), Zahlenbereiche mit „bis“, Pronomen nur über Platzhalter. Bereiche mit Strich in alten Daten (zum Beispiel „0 bis 3“ mit Strich statt „bis“) wandelt die App beim Anzeigen um.
12. **Wetter ohne Netz:** Die App zeigt das zuletzt geladene Wetter mit Zeitangabe.
13. **Kalender-Import** ist abgeschaltet (Kommentar `ICAL_FEATURE`), der Code und die Daten bleiben.

---

## 10. Tests

Siehe `README.md`, Abschnitt „Tests“. Kurz: `npm test` startet alles. Die Browser-Tests laufen mit Python und Playwright gegen einen lokalen Server. Für Umbauten ohne sichtbare Änderung vergleicht `tests/fotos.py` Bildschirmfotos vorher und nachher.
