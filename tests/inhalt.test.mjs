// Inhaltstest: zählt Rezepte, Lebensmittel, Spielideen und Meilensteine und vergleicht mit festen Sollzahlen.
// Ändert sich eine Zahl gewollt (neue Lieferung), wird hier die Sollzahl angepasst, mit Datum im Kommentar.
// Der Test liest die Inhalte aus den JSON-Dateien in public/. Stehen Inhalte (noch) im Code,
// werden sie aus public/index.html gelesen, ohne die App auszuführen.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUB = path.join(ROOT, 'public');

// Sollzahlen, Stand 15.12.2026 (App 2.30)
const SOLL = {
  rezepte: 184,
  lebensmittel: 96,
  spielideen: 75,
  meilensteine: 124,
  phasen: 6,
  tags: 38,
};

const readJson = f => JSON.parse(fs.readFileSync(path.join(PUB, f), 'utf8'));
const exists = f => fs.existsSync(path.join(PUB, f));

// Liest eine Konstante wie `const PLAY_IDEAS=[...]` aus dem Quelltext, ohne die App zu starten.
function codeSource() {
  const parts = [fs.readFileSync(path.join(PUB, 'index.html'), 'utf8')];
  const js = path.join(PUB, 'js');
  if (fs.existsSync(js)) for (const f of fs.readdirSync(js).sort()) parts.push(fs.readFileSync(path.join(js, f), 'utf8'));
  return parts.join('\n');
}
function readConst(src, name) {
  const m = src.match(new RegExp(`(?:const|let)\\s+${name}\\s*=\\s*`));
  if (!m) return undefined;
  let i = m.index + m[0].length;
  const open = src[i], close = open === '[' ? ']' : '}';
  let depth = 0, q = null;
  for (let j = i; j < src.length; j++) {
    const c = src[j];
    if (q) { if (c === '\\') { j++; continue; } if (c === q) q = null; continue; }
    if (c === '"' || c === "'" || c === '`') { q = c; continue; }
    if (c === open) depth++;
    else if (c === close && --depth === 0) return vm.runInNewContext('(' + src.slice(i, j + 1) + ')');
  }
  throw new Error(`${name}: Ende nicht gefunden`);
}

const ist = {};
const src = codeSource();

ist.rezepte = readJson('rezepte.json').length;
ist.lebensmittel = (readJson('prep_guide.json').baseFoods || []).length;

if (exists('spielideen.json')) {
  const sp = readJson('spielideen.json');
  ist.spielideen = sp.ideen.length;
} else {
  // Spielideen einer Phase = Ideen aus JOURNEY_PHASES[i].ideas plus PLAY_IDEAS[i] (siehe phaseIdeas)
  const ph = readConst(src, 'JOURNEY_PHASES'), pl = readConst(src, 'PLAY_IDEAS');
  ist.spielideen = ph.reduce((a, p, i) => a + (p.ideas || []).length + (pl[i] || []).length, 0);
}

if (exists('entwicklung.json')) {
  const e = readJson('entwicklung.json');
  ist.meilensteine = Object.values(e.meilensteine).reduce((a, w) => a + w.items.length, 0)
    + Object.values(e.meilensteinErgaenzungen || {}).reduce((a, l) => a + l.length, 0);
  ist.phasen = e.phasen.length;
} else {
  const ms = readConst(src, 'MILESTONES'), add = readConst(src, 'MILESTONE_ADDITIONS');
  ist.meilensteine = Object.values(ms).reduce((a, w) => a + w.items.length, 0)
    + Object.values(add).reduce((a, l) => a + l.length, 0);
  ist.phasen = readConst(src, 'JOURNEY_PHASES').length;
}

ist.tags = exists('tag_katalog.json') ? readJson('tag_katalog.json').length : readConst(src, 'TAG_CATALOG').length;

let ok = 0, all = 0;
for (const [k, v] of Object.entries(SOLL)) {
  all++;
  const pass = ist[k] === v;
  if (pass) ok++;
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${k}: ${ist[k]}${pass ? '' : ` (Soll ${v})`}`);
}
console.log(`\n${ok}/${all} bestanden`);
process.exit(ok === all ? 0 : 1);
