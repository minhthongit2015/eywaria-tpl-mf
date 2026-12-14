/**
 * Packs the CLI - and the daemon it is - for machines with no desktop, such as a server or a CI box,
 * where the Tauri installer cannot run: `dist/cli.js` with the built web face beside it, as
 *
 * - `<app-id>-<version>.tgz`, an npm package, for a machine that has Node 22.12 or later;
 * - `<app-id>-<version>-<platform>-<arch>.tar.gz` (`.zip` for Windows), one per machine, carrying the
 *   Node it runs on, fetched through app-platform's toolchain provisioner, with `bin/<app-id>`.
 *
 *   node --conditions=development scripts/pack-dist.mjs [--target <platform>-<arch>]... [--all-targets]
 *
 * With no target, the archive is for this machine. Everything lands in `release/`. Run after
 * `pnpm build`, with Node 22.18 or later: app-platform's sources are TypeScript Node strips as it
 * loads them.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import { NODE_PROGRAM_TARGETS, packNodeProgram } from '@eywaria-libs/app-platform/distribution';
import { resolveAppHome } from '@eywaria-libs/app-platform/home';
import { parseVersion } from '@eywaria-libs/app-platform/toolchain';

const APP_ID = 'eywaria-tpl-mf';
const PACKAGE = path.resolve(import.meta.dirname, '..');
const ENTRY = path.join(PACKAGE, 'dist/cli.js');
const WEB = path.resolve(PACKAGE, '../web/dist');
const OUT = path.join(PACKAGE, 'release');

for (const [built, by] of [
  [ENTRY, 'pnpm build:cli'],
  [path.join(WEB, 'index.html'), 'pnpm build:web'],
]) {
  if (!existsSync(built)) throw new Error(`${built} is not built: run ${by} (or pnpm build) first`);
}

const args = process.argv.slice(2);
const targets = args.includes('--all-targets')
  ? NODE_PROGRAM_TARGETS
  : args
      .flatMap((arg, at) => (args[at - 1] === '--target' ? [arg] : []))
      .map((named) => {
        const [platform, arch] = named.split('-');
        const target = NODE_PROGRAM_TARGETS.find(
          (each) => each.platform === platform && each.arch === arch,
        );
        if (!target)
          throw new Error(
            `no build of Node for "${named}": one of ${NODE_PROGRAM_TARGETS.map((each) => `${each.platform}-${each.arch}`).join(', ')}`,
          );
        return target;
      });

// The version the program itself reports, so the file names cannot disagree with `--version`.
const version = parseVersion(
  execFileSync(process.execPath, [ENTRY, '--version'], { encoding: 'utf8' }),
);
if (!version) throw new Error(`${ENTRY} --version printed no version`);
const engines = JSON.parse(readFileSync(path.join(PACKAGE, 'package.json'), 'utf8')).engines.node;

rmSync(OUT, { recursive: true, force: true });
const packed = await packNodeProgram({
  program: {
    name: APP_ID,
    version,
    entry: ENTRY,
    assets: { web: WEB },
    minimumNode: engines.replace(/^>=/, ''),
  },
  outDir: OUT,
  targets: targets.length > 0 ? targets : [{ platform: process.platform, arch: process.arch }],
  toolchainsRoot: resolveAppHome(APP_ID).ensure('toolchains'),
  onEvent: (event) => {
    if (event.phase !== 'downloading' || event.received === undefined)
      console.log(`[node] ${event.phase}: ${event.message}`);
  },
});
for (const artifact of packed)
  console.log(
    `${(artifact.bytes / 1024 / 1024).toFixed(1).padStart(6)} MB  ${path.relative(process.cwd(), artifact.file)}${artifact.nodeVersion ? `  (Node ${artifact.nodeVersion})` : ''}`,
  );
