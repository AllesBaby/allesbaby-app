"""Probe: Eine Spielidee umbenennen, ohne index.html anzufassen.

Die App bekommt eine veränderte spielideen.json: „Kissenlandschaft“ heißt dort „Kissenburg“,
und die Umbenennungsliste enthält „Kissenlandschaft“: „Kissenburg“. Gespeichert ist der Stand
aus tests/daten/stand_2_29.json, in dem „Kissenlandschaft“ als ausprobiert markiert ist.
Erwartet: Nach dem Laden ist „Kissenburg“ mit demselben Datum ausprobiert.
Zur Gegenprobe fehlt beim zweiten Durchgang der Eintrag in der Umbenennungsliste:
Dann bleibt der alte Titel gespeichert (nichts geht verloren), passt aber zu keiner Idee mehr.
"""
import asyncio, datetime, json, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helfer import BASE, TESTS, PUBLIC
from playwright.async_api import async_playwright

STAND = json.load(open(TESTS / 'daten' / 'stand_2_29.json', encoding='utf-8'))['localStorage']
NOW = datetime.datetime(2026, 12, 15, 10, 0)
R = []
def ok(n, c, i=''):
    R.append(('PASS' if c else 'FAIL', n, i))

def seed_script():
    items = {k: (json.dumps(v, ensure_ascii=False) if k == 'h_s' else v) for k, v in STAND.items()}
    return ("(()=>{if(sessionStorage.getItem('s'))return;sessionStorage.setItem('s','1');localStorage.clear();"
            + "".join(f"localStorage.setItem({json.dumps(k)},{json.dumps(v, ensure_ascii=False)});" for k, v in items.items())
            + "})()")

def modified(with_rename):
    sp = json.load(open(PUBLIC / 'spielideen.json', encoding='utf-8'))
    for i in sp['ideen']:
        if i['title'] == 'Kissenlandschaft':
            i['title'] = 'Kissenburg'
    if with_rename:
        sp['umbenennungen']['Kissenlandschaft'] = 'Kissenburg'
    return json.dumps(sp, ensure_ascii=False)

async def run(b, with_rename):
    ctx = await b.new_context(viewport={'width': 375, 'height': 800}, timezone_id='Europe/Berlin', accept_downloads=True)
    await ctx.add_init_script(seed_script())
    body = modified(with_rename)
    await ctx.route('**/spielideen.json', lambda r: r.fulfill(status=200, content_type='application/json', body=body))
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    await pg.clock.install(time=NOW)
    await pg.goto(BASE); await pg.wait_for_timeout(1800)
    async with pg.expect_download() as dl:
        await pg.evaluate('exportData()')
    state = json.loads(open(await (await dl.value).path(), encoding='utf-8').read())['state']
    await ctx.close()
    return state['ideaTried'], errs

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        tried, errs = await run(b, True)
        ok('A1 Mit Umbenennungsliste: „Kissenburg“ ist ausprobiert, Datum unverändert',
           tried.get('Kissenburg') == '2026-11-02' and 'Kissenlandschaft' not in tried, tried)
        ok('A2 Andere ausprobierte Ideen unverändert', tried.get('Küchenkonzert') == '2026-11-10' and tried.get('Winke, winke') == '2026-10-01', tried)
        tried2, errs2 = await run(b, False)
        ok('B1 Gegenprobe ohne Liste: alter Eintrag bleibt gespeichert, nichts geht verloren', tried2.get('Kissenlandschaft') == '2026-11-02', tried2)
        ok('X keine JS-Fehler', not errs and not errs2, errs + errs2)
        await b.close()
    for s, n, i in R:
        print(f'{s}  {n}' + (f'   [{i}]' if s == 'FAIL' else ''))
    print(f"\n{sum(1 for r in R if r[0] == 'PASS')}/{len(R)} bestanden")

asyncio.run(main())
