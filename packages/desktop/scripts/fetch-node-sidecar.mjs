/**
 * Puts the Node runtime a release ships into `src-tauri/binaries/node-<target-triple>`, the name
 * Tauri's `externalBin` (`tauri.bundle.conf.json`) looks for, and installs beside the app as `node`.
 *
 * Fetched through app-platform's toolchain provisioner, so it is the same download the daemon makes
 * for itself: the publisher's build for that machine, verified against its `SHASUMS256.txt`, cached
 * in this app's home (`~/.eywaria/<app-id>/toolchains/node/<version>/`). `preferSystem: false`:
 * the Node on this developer's PATH is never what ships.
 *
 *   node --conditions=development scripts/fetch-node-sidecar.mjs [--target <rust-triple>]
 *
 * The target defaults to this machine's (`rustc -vV`), as `tauri build` does without `--target`.
 * Run with Node 22.18 or later: app-platform's sources are TypeScript Node strips as it loads them.
 */
import { execFileSync } from 'node:child_process';
import { copyFileSync, chmodSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { resolveAppHome } from '@eywaria-libs/app-platform/home';
import { NODE_TOOLCHAIN, ToolchainProvisionerImpl } from '@eywaria-libs/app-platform/toolchain';

const APP_ID = 'eywaria-tpl-mf';
const BINARIES = path.resolve(import.meta.dirname, '../src-tauri/binaries');

/** A Rust target triple as the machine Node publishes a build for. */
function machineOf(triple) {
  const arch = triple.startsWith('aarch64')
    ? 'arm64'
    : triple.startsWith('x86_64')
      ? 'x64'
      : undefined;
  const platform = triple.includes('apple-darwin')
    ? 'darwin'
    : triple.includes('windows')
      ? 'win32'
      : triple.includes('linux')
        ? 'linux'
        : undefined;
  if (!arch || !platform) throw new Error(`Node publishes no build for ${triple}`);
  return { arch, platform };
}

function hostTriple() {
  const line = execFileSync('rustc', ['-vV'], { encoding: 'utf8' })
    .split('\n')
    .find((each) => each.startsWith('host: '));
  if (!line)
    throw new Error('`rustc -vV` names no host triple; is Rust installed (pnpm setup:rust)?');
  return line.slice('host: '.length).trim();
}

const flag = process.argv.indexOf('--target');
const triple = flag >= 0 ? process.argv[flag + 1] : hostTriple();
if (!triple) throw new Error('--target needs a Rust target triple');
const target = machineOf(triple);

const provisioner = new ToolchainProvisionerImpl({
  root: resolveAppHome(APP_ID).ensure('toolchains'),
  specs: [NODE_TOOLCHAIN],
  target,
  preferSystem: false,
  onEvent: (event) => console.log(`[node sidecar] ${event.phase}: ${event.message}`),
});
const node = await provisioner.ensure('node');

const extension = target.platform === 'win32' ? '.exe' : '';
const destination = path.join(BINARIES, `node-${triple}${extension}`);
mkdirSync(BINARIES, { recursive: true });
copyFileSync(node.executable, destination);
if (extension === '') chmodSync(destination, 0o755);
console.log(`[node sidecar] Node ${node.version} -> ${path.relative(process.cwd(), destination)}`);
