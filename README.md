# Alles Baby

Die App für das erste Babyjahr. Läuft unter **https://app.allesbabyapp.de**.

**Neu im Projekt?** Zuerst [`docs/ARCHITEKTUR.md`](docs/ARCHITEKTUR.md) lesen: Aufbau der App, Zustand und Speicherschlüssel, Ablauf, Service Worker, Rezepte, Anleitungen und Stolperfallen.

## Was liegt wo

| Ordner oder Datei | Inhalt |
|---|---|
| `public/` | Die fertige App: `index.html` (Grundgerüst), `css/` und `js/` (Gestaltung und Code, nach Bereichen aufgeteilt), Inhaltsdateien (Rezepte, Lebensmittel, Spielideen, Entwicklung, Tags), Icons, Schriften, Service Worker. Kein Build-Schritt nötig. |
| `netlify/functions/hit.mjs` | Nimmt die anonymen Zählmeldungen der App entgegen (`/api/hit`). |
| `netlify/functions/stats.mjs` | Statistikseite mit Passwort (`/statistik`). |
| `netlify/lib/stats.mjs` | Gemeinsame Zähl-Logik. |
| `netlify.toml` | Einstellungen für Netlify. Netlify liest sie automatisch. |
| `docs/ARCHITEKTUR.md` | Wie die App aufgebaut ist und wo was steht. |
| `docs/styleguide-pwa.md` | Styleguide und alle Regeln für Gestaltung und Texte. |
| `tests/` | Alle automatischen Prüfungen, gestartet mit `npm test` (siehe unten). |

## Einmalig einrichten

1. **GitHub:** Ein neues, privates Repository anlegen, zum Beispiel `alles-baby-app`. Den Inhalt dieses Ordners hochladen (im Repository auf „Add file“, dann „Upload files“ und die Ordner hineinziehen).
2. **Netlify mit GitHub verbinden:** Bei der bestehenden App-Site in den Einstellungen das Repository verknüpfen (oder eine neue Site über „Import from Git“ anlegen). Die Einstellungen kommen aus `netlify.toml`: veröffentlicht wird der Ordner `public`, einen Build-Befehl gibt es nicht.
3. **Passwort für die Statistik:** In Netlify unter den Umgebungsvariablen (Environment variables) eine Variable `STATS_PASSWORT` anlegen und ein sicheres Passwort eintragen. Danach einmal neu veröffentlichen.
4. **Domain:** `app.allesbabyapp.de` in Netlify als eigene Domain eintragen und bei netcup einen CNAME-Eintrag `app` auf die netlify.app-Adresse der Site anlegen. Netlify richtet HTTPS automatisch ein. Danach `app.allesbabyapp.de` als Hauptdomain festlegen.

## Statistik ansehen

**https://app.allesbabyapp.de/statistik** öffnen. Der Browser fragt nach Benutzername und Passwort: Der Benutzername ist egal, das Passwort ist `STATS_PASSWORT`.

Gezählt wird pro Tag: Starts (als App oder im Browser), Nutzung am Stück in vier Stufen und Installationen auf Android. Keine IP-Adressen, keine Kennungen, keine Inhalte. Es werden Starts gezählt, nicht Personen. Auf anderen Adressen (zum Beispiel beim Testen) sendet die App nichts.

## Änderungen veröffentlichen

1. Dateien in `public/` auf GitHub ändern oder neu hochladen. Neue Dateien, die offline gebraucht werden, in `public/sw.js` in die Liste `ASSETS` eintragen.
2. **Immer** in `public/sw.js` die Zeile `const CACHE = 'babyapp-v52';` um eins hochzählen. Sonst bekommen installierte Apps die Änderung nicht.
3. Speichern („Commit“). Netlify veröffentlicht nach etwa einer Minute automatisch.

Inhalte liegen als eigene Dateien in `public/`: Rezepte (`rezepte.json`), Lebensmittel (`prep_guide.json`), Spielideen (`spielideen.json`), Meilensteine, Phasen, Spielzeug und Lieder (`entwicklung.json`) und die Rezept-Tags (`tag_katalog.json`). Formate und Regeln: `docs/ARCHITEKTUR.md`, Abschnitt 8. Für Texte gelten die Regeln aus dem Styleguide: keine Abkürzungen, keine Gedankenstriche, Pronomen über Platzhalter.

## Tests

**Alles mit einem Befehl:** im Ordner des Repositorys (oder mit `npm test --prefix <Pfad>` von überall)

```
npm test
```

Das startet nacheinander die Statistik-Tests, den Inhaltstest, einen lokalen Server für `public/` auf einem freien Port und alle Browser-Tests. Am Ende steht eine Gesamtzahl, zum Beispiel „Gesamt: 200 von 200 Prüfungen bestanden.“ Bei Fehlern zeigt die Ausgabe die fehlgeschlagenen Prüfungen, der Befehl endet dann mit Fehlercode.

**Einmalig einrichten:** Node ab Version 20 und Python ab Version 3.10. Dann `npm install`, `pip install playwright` und `python3 -m playwright install chromium`.

**Nur einzelne Tests:** `npm test -- daten reg23` (Namensteile genügen). Ein Browser-Test lässt sich auch direkt starten: `python3 tests/reg23.py`. Dann muss ein Server laufen (zum Beispiel `python3 -m http.server 8765` im Ordner `public`), die Adresse kommt aus der Umgebungsvariablen `BASE_URL` (Vorgabe `http://localhost:8765/`).

| Datei | Prüft |
|---|---|
| `tests/stats.test.mjs` | Zähl-Logik der Statistik (ohne Netlify) |
| `tests/inhalt.test.mjs` | Zahl der Rezepte, Lebensmittel, Spielideen, Meilensteine, Phasen und Tags gegen feste Sollzahlen. Nach einer gewollten Inhaltsänderung die Sollzahl oben in der Datei anpassen. |
| `tests/daten.py` | **Datentest:** Startet mit einem gespeicherten Stand der Version 2.29 (`tests/daten/stand_2_29.json`, alle Bereiche befüllt) und prüft über die Datensicherung, dass jeder Eintrag vollständig wieder da ist und das Laden sich nicht verändert hat (`tests/daten/erwartet_2_30.json`). Muss immer grün sein. |
| `tests/umbenennen.py` | Probe: Eine Spielidee nur in `public/spielideen.json` umbenennen, „ausprobiert“ bleibt erhalten |
| `tests/offline.py` | Die App startet ohne Netz, jede geladene Datei steht in der Liste des Service Workers |
| `tests/smoke.py` | Onboarding, alle Tabs, keine Lücke unter der Navigation, keine Skriptfehler |
| `tests/reg17.py` bis `reg24.py` | Prüfungen zu den Versionen 2.17 bis 2.31 (Familienkost, Kita, Spielideen, Kochbuch, Rezeptkarte, geöffnetes Rezept) |
| `tests/fotos.py` | Nicht Teil von `npm test`: vergleicht Bildschirmfotos vor und nach einem Umbau Pixel für Pixel (Anleitung oben in der Datei) |
| `tests/helfer.py` | Gemeinsame Pfade und Adresse. Kein Pfad ist fest eingetragen. |

Bildschirmfotos der Tests landen in `tests/_out/` (nicht im Repository).

## Kosten

Alles läuft in den kostenlosen Tarifen von GitHub und Netlify (Server-Funktionen und Blob-Speicher). Die genauen Freigrenzen stehen bei Netlify; für eine kleine App reichen sie voraussichtlich.
