# Tag-System Rezepte „Alles Baby“ (Stand 15.12.2026, App 2.30)

Alle 184 Rezepte haben Tags aus einem festen Katalog. **Der Katalog steht seit der Vereinfachung (Schritt 3) nur noch in `public/tag_katalog.json`.** Die App liest ihn beim Start, das Rezeptteam pflegt ihn dort. Die frühere Arbeitsfassung `docs/tag_katalog.json` gibt es nicht mehr. Felder je Tag: `id`, `label` (Anzeigename), `group`, `groupLabel`, `count` (Zahl der Rezepte, nur zur Information). Alle Rezepte haben außerdem `categories` (gemuese, obst, getreide). Die Zahlen unten sind am 15.12.2026 direkt aus `public/rezepte.json` gezählt.

## Katalog

| Gruppe | Tag-ID | Anzeigename | Rezepte |
|---|---|---|---|
| Mahlzeit | `fruehstueck` | Frühstück | 73 |
| Mahlzeit | `mittagessen` | Mittagessen | 62 |
| Mahlzeit | `abendessen` | Abendessen | 78 |
| Mahlzeit | `snack` | Snack | 109 |
| Essform | `brei` | Brei | 26 |
| Essform | `fingerfood` | Fingerfood | 107 |
| Gerichtsart | `waffeln` | Waffeln | 18 |
| Gerichtsart | `pancakes` | Pancakes & Pfannkuchen | 14 |
| Gerichtsart | `muffins` | Muffins | 13 |
| Gerichtsart | `kuchen` | Kuchen | 14 |
| Gerichtsart | `brot-broetchen` | Brot & Brötchen | 11 |
| Gerichtsart | `riegel-baellchen` | Riegel & Bällchen | 6 |
| Gerichtsart | `puffer` | Puffer & Taler | 13 |
| Gerichtsart | `pasta` | Pasta | 15 |
| Gerichtsart | `suppe` | Suppe | 3 |
| Gerichtsart | `aufstrich-dip` | Aufstrich & Dip | 5 |
| Gerichtsart | `getraenk` | Getränk | 3 |
| Ernährung | `vegetarisch` | Vegetarisch | 160 |
| Ernährung | `vegan` | Vegan | 36 |
| Ernährung | `fleisch` | Mit Fleisch | 14 |
| Ernährung | `fisch` | Mit Fisch | 10 |
| Frei von | `ohne-ei` | Ohne Ei | 109 |
| Frei von | `ohne-milch` | Ohne Milch | 67 |
| Frei von | `glutenfrei` | Glutenfrei | 49 |
| Frei von | `ohne-nuesse` | Ohne Nüsse | 146 |
| Praktisch | `einfrierbar` | Einfrierbar | 84 |
| Praktisch | `unterwegs` | Für unterwegs | 42 |
| Praktisch | `schnell` | Schnell (bis 15 Minuten) | 58 |
| Praktisch | `one-pot` | One-Pot | 8 |
| Praktisch | `reste-verwertung` | Resteverwertung | 8 |
| Praktisch | `vorkochen` | Zum Vorkochen | 20 |
| Anlass | `familienessen` | Familienessen | 43 |
| Anlass | `fest` | Geburtstag & Fest | 10 |
| Anlass | `weihnachten` | Weihnachten | 12 |
| Zubereitung | `ofen` | Ofen | 65 |
| Zubereitung | `pfanne` | Pfanne | 35 |
| Zubereitung | `waffeleisen` | Waffeleisen | 19 |
| Zubereitung | `ohne-kochen` | Ohne Kochen | 13 |

## Regeln

- **Essform:** nur `brei` (püriert, zum Füttern) und `fingerfood` (zum Selberessen). Gerichte dazwischen (zum Beispiel Orzo, Joghurt-Schälchen) haben keinen Essform-Tag.
- **Alter:** kein Tag. Das Alter steht im Feld `ageRecommendation` und wird als eigener Filter genutzt.
- **Frei von:** aus den Zutatenlisten abgeleitet, eher streng: Wenn eine Zutat als Alternative genannt ist („Milch oder Haferdrink“), gilt das Rezept nicht als frei davon. Hafer zählt als glutenhaltig, außer die Haferflocken sind ausdrücklich als glutenfrei angegeben. Blätterteig zählt als nicht milchfrei. Kokos zählt nicht als Nuss. Maronen gelten im Zweifel nicht als nussfrei. Im Zweifel den Tag weglassen.
- **Vegan:** Rezepte mit Gläschen oder Breiresten, die Fleisch enthalten können, sind nur `vegetarisch`, nicht `vegan`.
- **Familienessen:** Rezepte, bei denen die Familie mitisst. Jedes Rezept mit diesem Tag hat ein Feld `familienTipp`, kein anderes Rezept hat eins.
- **Weihnachten:** Die App zeigt die Weihnachtssammlung automatisch vom 20. November bis 26. Dezember (fest im Code eingestellt, `SEASONS`).
- **Geburtstag & Fest:** Geburtstags- und Partyrezepte, getrennt von Weihnachten.
- **Neue Tags:** nur nach Abstimmung mit dem App-Team. Ein neuer Tag in einer bestehenden Gruppe braucht nur einen Eintrag in `public/tag_katalog.json`. Eine neue Gruppe braucht eine Code-Änderung (Gruppennamen und Reihenfolge stehen in `GROUP_LABEL` und `SHEET_GROUPS`). Kennungen (`id`) nie ändern: Gespeicherte Einstellungen und Rezepte hängen daran.
- **Reihenfolge:** Die Reihenfolge in der Datei ist die Reihenfolge der Filter in der App.
- **Hinweis:** Die Allergen-Tags sind eine Filterhilfe und ersetzen nicht den Blick auf die Zutatenliste.

## Zähler pflegen

Nach jeder Rezeptlieferung die Werte `count` in `public/tag_katalog.json` neu zählen. Die App benutzt sie nicht, sie dienen dem Überblick.

## Entfernte alte Tags

`obst`, `gemuese`, `getreide` (stehen schon in `categories`), `hauptgericht` (→ `mittagessen`), `herzhaft`, `meal-prep` (→ `vorkochen`), `bliss-balls`, `baellchen`, `riegel` (→ `riegel-baellchen`), `broetchen` (→ `brot-broetchen`).
