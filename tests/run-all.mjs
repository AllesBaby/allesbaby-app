// `npm test`: startet alle Prüfungen mit einem Befehl und meldet am Ende eine Gesamtzahl.
//   1. Statistik-Logik (Node)
//   2. Inhaltstest (Node): Rezepte, Lebensmittel, Spielideen, Meilensteine gegen Sollzahlen
//   3. Lokaler Server für public/ auf einem freien Port
//   4. Alle Browser-Tests (Python mit Playwright): smoke, daten, reg*.py
// Läuft aus jedem Ordner. Voraussetzungen stehen in der README (Abschnitt Tests).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const TESTS = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(TESTS, '..');
const PUB = path.join(ROOT, 'public');
const nur = process.argv.slice(2); // optional: nur bestimmte Tests, zum Beispiel `npm test -- daten reg23`

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8', '.webmanifest': 'application/manifest+json' };

function startServer() {
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const file = path.normalize(path.join(PUB, p));
    if (!file.startsWith(PUB)) { res.writeHead(403); return res.end(); }
    fs.readFile(file, (err, data) => {
      if (err) { res.writeHead(404); return res.end('nicht gefunden'); }
      res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
      res.end(data);
    });
  });
  return new Promise(r => server.listen(0, '127.0.0.1', () => r(server)));
}

function run(cmd, args, env) {
  return new Promise(resolve => {
    const ch = spawn(cmd, args, { cwd: ROOT, env: { ...process.env, ...env } });
    let outp = '';
    ch.stdout.on('data', d => { outp += d; });
    ch.stderr.on('data', d => { outp += d; });
    ch.on('close', code => resolve({ code, out: outp }));
  });
}

function result(name, r) {
  const m = [...r.out.matchAll(/(\d+)\/(\d+) bestanden/g)].pop();
  const pass = m ? +m[1] : 0, all = m ? +m[2] : 0;
  const ok = r.code === 0 && m && pass === all;
  return { name, pass, all: all || 1, ok, out: r.out };
}

function findPython() {
  for (const c of ['python3', 'python']) {
    const r = spawnSync(c, ['-c', 'import playwright; print("ok")'], { encoding: 'utf8' });
    if (r.status === 0 && r.stdout.includes('ok')) return c;
  }
  return null;
}

const results = [];
const want = n => !nur.length || nur.some(x => n.includes(x));

if (want('statistik')) results.push(result('Statistik (stats.test.mjs)', await run(process.execPath, [path.join(TESTS, 'stats.test.mjs')])));
if (want('inhalt')) results.push(result('Inhalte (inhalt.test.mjs)', await run(process.execPath, [path.join(TESTS, 'inhalt.test.mjs')])));

const py = findPython();
const browserTests = ['smoke.py', 'daten.py', 'umbenennen.py', 'offline.py', ...fs.readdirSync(TESTS).filter(f => /^reg\d+\.py$/.test(f)).sort()].filter(want);
if (browserTests.length) {
  if (!py) {
    results.push({ name: 'Browser-Tests', pass: 0, all: 1, ok: false,
      out: 'Python mit Playwright fehlt. Einmalig: pip install playwright && python3 -m playwright install chromium' });
  } else {
    const server = await startServer();
    const BASE_URL = `http://127.0.0.1:${server.address().port}/`;
    console.log(`Lokaler Server: ${BASE_URL}`);
    for (const t of browserTests) {
      process.stdout.write(`  läuft: ${t} … `);
      const r = result(t, await run(py, [path.join(TESTS, t)], { BASE_URL }));
      console.log(r.ok ? `${r.pass}/${r.all}` : 'FEHLER');
      results.push(r);
    }
    server.close();
  }
}

console.log('\nErgebnis');
let pass = 0, all = 0;
for (const r of results) {
  pass += r.pass; all += r.all;
  console.log(`  ${r.ok ? 'bestanden' : 'FEHLER   '}  ${r.name}: ${r.pass} von ${r.all}`);
  if (!r.ok) console.log(r.out.split('\n').filter(l => /FAIL|Error|Fehler|fehlt/.test(l)).slice(0, 12).map(l => '      ' + l).join('\n') || r.out.slice(-1500));
}
const allOk = results.every(r => r.ok);
console.log(`\nGesamt: ${pass} von ${all} Prüfungen bestanden${allOk ? '.' : '. Es gibt Fehler.'}`);
process.exit(allOk ? 0 : 1);
