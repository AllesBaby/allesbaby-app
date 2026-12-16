"""Datentest: Die gespeicherten Daten der Familien bleiben erhalten.

Startet die App mit einem gespeicherten Stand der Version 2.29 (tests/daten/stand_2_29.json,
alle Bereiche befüllt), lässt sie ihn laden und holt über die Datensicherung zurück, was die
App im Speicher hat. Geprüft wird:
  1. Jeder Eintrag aus dem Stand ist vollständig wieder da (bekannte, gewollte Umwandlungen
     stehen unten in ERLAUBT).
  2. Der geladene Zustand stimmt exakt mit dem Ergebnis von Version 2.30 überein
     (tests/daten/erwartet_2_30.json). So fällt jede Verhaltensänderung von sanitizeState auf.
  3. Profil, Foto und Ort sind unverändert, die übrigen Speicherschlüssel bleiben stehen.
  4. Einige Einträge sind in der Oberfläche sichtbar.

Nur wenn sich das Laden absichtlich ändert (mit Absprache!):
  python3 tests/daten.py --erzeugen   schreibt erwartet_2_30.json neu.
"""
import asyncio, datetime, json, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helfer import BASE, TESTS, out
from playwright.async_api import async_playwright

STAND = json.load(open(TESTS / 'daten' / 'stand_2_29.json', encoding='utf-8'))['localStorage']
ERWARTET_DATEI = TESTS / 'daten' / 'erwartet_2_30.json'
ERZEUGEN = '--erzeugen' in sys.argv
NOW = datetime.datetime(2026, 12, 15, 10, 0)

# Gewollte Umwandlungen beim Laden (Feld: Erklärung und erwarteter Wert)
ERLAUBT = {
    'ideaTried': ('Alter Spielideen-Titel „Winke-winke“ heißt seit 2.24 „Winke, winke“ (Umbenennungsliste in sanitizeState)',
                  {'Kissenlandschaft': '2026-11-02', 'Küchenkonzert': '2026-11-10', 'Winke, winke': '2026-10-01'}),
}

def enthalten(gespeichert, geladen):
    """Alles Gespeicherte ist im Geladenen enthalten. Bei Objekten darf die App Einträge ergänzen
    (zum Beispiel erkennt sie beim Start neue Momente), aber nichts weglassen oder verändern."""
    if isinstance(gespeichert, dict) and isinstance(geladen, dict):
        return all(k in geladen and enthalten(v, geladen[k]) for k, v in gespeichert.items())
    return gespeichert == geladen

R = []
def ok(n, c, i=''):
    R.append(('PASS' if c else 'FAIL', n, i))

def seed_script():
    items = {k: (json.dumps(v, ensure_ascii=False) if k == 'h_s' else v) for k, v in STAND.items()}
    return ("(()=>{if(sessionStorage.getItem('s'))return;sessionStorage.setItem('s','1');localStorage.clear();"
            + "".join(f"localStorage.setItem({json.dumps(k)},{json.dumps(v, ensure_ascii=False)});" for k, v in items.items())
            + "})()")

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        # Desktop-Kontext: Die Sicherung wird dann als Download angeboten (nicht über das Teilen-Menü)
        ctx = await b.new_context(viewport={'width': 375, 'height': 800}, timezone_id='Europe/Berlin', accept_downloads=True, locale='de-DE')
        await ctx.add_init_script(seed_script())
        pg = await ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        await pg.clock.install(time=NOW)
        await pg.goto(BASE); await pg.wait_for_timeout(1800)

        started = await pg.evaluate("getComputedStyle(document.getElementById('app')).display!=='none'&&!document.getElementById('onb')")
        ok('A1 App startet mit dem gespeicherten Stand, ohne Onboarding', started)

        async with pg.expect_download() as dl:
            await pg.evaluate('exportData()')
        d = await dl.value
        backup = json.loads(open(await d.path(), encoding='utf-8').read())
        state = backup['state']
        ok('A2 Datensicherung lässt sich erzeugen', isinstance(state, dict) and len(state) > 30, len(state))

        # 1. Jeder Eintrag ist wieder da
        fehlt = []
        for k, v in STAND['h_s'].items():
            if k in ERLAUBT:
                if state.get(k) != ERLAUBT[k][1]:
                    fehlt.append(k)
                continue
            if k == 'beikostAddMsg':
                continue  # nur zur Laufzeit, wird beim Laden immer geleert
            if not enthalten(v, state.get(k)):
                fehlt.append(k)
        ok('B1 Jeder Eintrag aus dem Stand 2.29 ist vollständig da', not fehlt,
           {k: {'gespeichert': STAND['h_s'][k], 'geladen': state.get(k)} for k in fehlt[:4]})
        ok('B2 Gewollte Umwandlung: alter Spielideen-Titel umbenannt, „ausprobiert“ bleibt', state.get('ideaTried') == ERLAUBT['ideaTried'][1], state.get('ideaTried'))

        # 2. Exakter Vergleich mit dem Ergebnis von Version 2.30
        if ERZEUGEN:
            json.dump(state, open(ERWARTET_DATEI, 'w', encoding='utf-8'), ensure_ascii=False, indent=1, sort_keys=True)
            print('erwartet_2_30.json neu geschrieben')
        erwartet = json.load(open(ERWARTET_DATEI, encoding='utf-8'))
        diff = sorted(set(erwartet) ^ set(state)) + [k for k in erwartet if k in state and erwartet[k] != state[k]]
        ok('B3 Geladener Zustand gleicht Version 2.30 exakt', not diff, diff[:6])

        # 3. Profil, Foto, Ort, übrige Schlüssel
        prof = backup['profile']
        ok('C1 Profil unverändert', prof == {'name': STAND['babyName'], 'birthDate': STAND['birthDate'], 'dueDate': STAND['dueDate'],
                                             'beikostStartDate': STAND['beikostStartDate'], 'pronoun': STAND['babyPronoun']}, prof)
        ok('C2 Profilfoto unverändert', backup.get('avatar') == STAND['h_avatar'])
        ok('C3 Ort unverändert', backup.get('location') == json.loads(STAND['outfitLocationCache']), backup.get('location'))
        ls = await pg.evaluate("Object.fromEntries(Object.keys(localStorage).map(k=>[k,localStorage.getItem(k)]))")
        bleiben = ['babyName', 'birthDate', 'dueDate', 'beikostStartDate', 'babyPronoun', 'h_init', 'h_statsConsent',
                   'h_statsConsentAt', 'h_avatar', 'outfitLocationCache']
        ok('C4 Speicherschlüssel unverändert', all(ls.get(k) == STAND[k] for k in bleiben), [k for k in bleiben if ls.get(k) != STAND[k]])
        try:
            ok('C5 Gespeicherter Zustand h_s ist lesbar und vollständig', all(k in json.loads(ls['h_s']) for k in STAND['h_s'] if k != 'beikostAddMsg'))
        except Exception as e:
            ok('C5 Gespeicherter Zustand h_s ist lesbar und vollständig', False, str(e))

        # 4. In der Oberfläche sichtbar
        await pg.evaluate("openSubPage('notes')"); await pg.wait_for_timeout(300)
        t = await pg.inner_text('#cnt-inner')
        ok('D1 Notizen sichtbar', 'Erster Zahn oben links gesehen' in t and 'Mag Kürbis lieber warm' in t)
        await pg.evaluate("goTab(2)"); await pg.wait_for_timeout(400)
        t = await pg.inner_text('#cnt-inner')
        ok('D2 Kochbuch mit einem Rezept sichtbar', 'Unser Kochbuch' in t and '1 Rezept' in t)
        await pg.evaluate("openSubPage('profile')"); await pg.wait_for_timeout(300)
        t = await pg.inner_text('#cnt-inner')
        ok('D3 Messwerte sichtbar', '8,9' in t and '76' in t)
        await pg.screenshot(path=out('daten_profil.png'))
        ok('X keine JS-Fehler', not errs, errs)
        await b.close()
    for s, n, i in R:
        print(f'{s}  {n}' + (f'   [{i}]' if s == 'FAIL' else ''))
    print(f"\n{sum(1 for r in R if r[0] == 'PASS')}/{len(R)} bestanden")

asyncio.run(main())
