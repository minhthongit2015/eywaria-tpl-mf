// Reads the built browser face (packages/web/dist, or the folder given as the one argument) and
// fails when what it costs to deliver exceeds DELIVERY_BUDGET: run after `build`, as
// `check:budget`. Exit 0 within budget, 1 over it, 2 no build.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { DELIVERY_BUDGET } from './DELIVERY_BUDGET.mjs';

const dist = path.resolve(
  process.argv[2] ?? path.join(path.dirname(fileURLToPath(import.meta.url)), '../dist'),
);
const page = path.join(dist, 'index.html');
if (!existsSync(page)) {
  console.error(`No build at ${dist}: build the web face first (its "build" script), then check.`);
  process.exit(2);
}

const read = (file) => readFileSync(path.join(dist, file));
const gzip = (files) => files.reduce((sum, file) => sum + gzipSync(read(file)).length, 0);
const raw = (files) => files.reduce((sum, file) => sum + read(file).length, 0);
const html = readFileSync(page, 'utf8');
const entry = /<script[^>]*type="module"[^>]*src="\/([^"]+\.js)"/.exec(html)?.[1];
if (!entry) {
  console.error(`${page} loads no module script; the check does not know this build's shape.`);
  process.exit(2);
}

/** A chunk and every chunk it imports statically: what loading it costs. */
function closure(file, seen = new Set()) {
  if (seen.has(file)) return seen;
  seen.add(file);
  const code = read(file).toString('utf8');
  for (const [, specifier] of code.matchAll(/(?:from|import)\s*["'`](\.\/[^"'`]+\.js)["'`]/g))
    closure(path.posix.join(path.posix.dirname(file), specifier), seen);
  return seen;
}

const entryFiles = closure(entry);
const routes = new Map();
for (const file of entryFiles) {
  const code = read(file).toString('utf8');
  for (const [, specifier] of code.matchAll(/import\(\s*["'`](\.\/[^"'`]+\.js)["'`]\s*\)/g)) {
    const target = path.posix.join(path.posix.dirname(file), specifier);
    const own = [...closure(target)].filter((each) => !entryFiles.has(each));
    routes.set(path.posix.basename(target).replace(/-[\w-]{8}\.js$/, ''), own);
  }
}
const home = routes.get('OverviewPage') ?? [];
const assets = readdirSync(path.join(dist, 'assets')).map((name) => `assets/${name}`);

const figures = [
  [
    'home first load (document, entry, Home)',
    gzipSync(html).length + gzip([...entryFiles]) + gzip(home),
    DELIVERY_BUDGET.homeFirstLoadGzip,
  ],
  ['entry and its static imports', gzip([...entryFiles]), DELIVERY_BUDGET.entryGzip],
  ['entry, raw (what a phone parses)', raw([...entryFiles]), DELIVERY_BUDGET.entryRaw],
  ...[...routes].map(([name, files]) => [
    `route ${name}, beyond the entry`,
    gzip(files),
    DELIVERY_BUDGET.routeGzip,
  ]),
  [
    'all JavaScript',
    gzip(assets.filter((file) => file.endsWith('.js'))),
    DELIVERY_BUDGET.allJsGzip,
  ],
  [
    'all stylesheets',
    gzip(assets.filter((file) => file.endsWith('.css'))),
    DELIVERY_BUDGET.allCssGzip,
  ],
];

const kB = (bytes) => `${(bytes / 1000).toFixed(1)} kB`;
const built = statSync(page).mtime.toISOString();
console.log(`Delivery budget of ${dist}, built ${built} (gzip unless raw):`);
let over = 0;
for (const [name, measured, budget] of figures) {
  const exceeded = measured > budget;
  if (exceeded) over += 1;
  const share = `${Math.round((measured / budget) * 100)}%`;
  console.log(
    `${exceeded ? 'OVER' : 'ok  '}  ${name.padEnd(42)} ${kB(measured).padStart(9)} of ${kB(budget).padStart(9)}  ${share.padStart(4)}`,
  );
}
if (over > 0) {
  console.error(
    `${over} figure${over === 1 ? ' is' : 's are'} over budget. Make the change cheaper, or raise the budget in scripts/DELIVERY_BUDGET.mjs with its reason in the README (§ Delivery budget).`,
  );
  process.exit(1);
}
console.log('Within budget.');
