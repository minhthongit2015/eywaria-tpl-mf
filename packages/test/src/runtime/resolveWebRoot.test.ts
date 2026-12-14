import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { resolveWebRoot } from '@eywaria-tpl-mf/runtime';

const folders: string[] = [];

afterEach(() => {
  for (const folder of folders.splice(0)) rmSync(folder, { recursive: true, force: true });
});

/** A project tree with the web face built, and the module URL `resolveWebRoot` is asked from. */
function project(from: string): { readonly root: string; readonly url: string } {
  const root = mkdtempSync(path.join(tmpdir(), 'web-root-'));
  folders.push(root);
  const dist = path.join(root, 'packages', 'web', 'dist');
  mkdirSync(dist, { recursive: true });
  writeFileSync(path.join(dist, 'index.html'), '<div id="app"></div>');
  return { root, url: pathToFileURL(path.join(root, from)).href };
}

describe('resolveWebRoot', () => {
  it('finds the built face from the sources run under tsx (pnpm dev)', () => {
    const { root, url } = project('packages/runtime/src/web/resolveWebRoot.ts');
    expect(resolveWebRoot(url)).toBe(path.join(root, 'packages', 'web', 'dist'));
  });

  it('finds it from the bundled CLI in the project', () => {
    const { root, url } = project('packages/cli/dist/cli.js');
    expect(resolveWebRoot(url)).toBe(path.join(root, 'packages', 'web', 'dist'));
  });

  it('is undefined when no face is built', () => {
    const root = mkdtempSync(path.join(tmpdir(), 'web-root-'));
    folders.push(root);
    const url = pathToFileURL(path.join(root, 'packages/runtime/src/web/resolveWebRoot.ts')).href;
    expect(resolveWebRoot(url)).toBeUndefined();
  });
});
