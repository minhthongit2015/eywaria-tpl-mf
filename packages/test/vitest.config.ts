import { defineConfig } from 'vitest/config';
import solidPlugin from 'vite-plugin-solid';
import { temporaryAppHome } from '@eywaria-libs/app-platform/testing';
import { getUiLibraryAliases } from '@eywaria-libs/ui-library/aliases';
import { getUiPrebuiltAliases } from '@eywaria-libs/ui-prebuilt/aliases';

/**
 * Two projects under one entry (`vitest run`), because the two halves of this app need opposite
 * module resolution:
 * - `daemon` - core, runtime, cli, eywarian, client - runs in Node and opens real sockets, so `ws`
 *   and every server package must resolve to their Node builds;
 * - `app` - the product surface - renders SolidJS, whose build must be the browser one, and
 *   `solid-js` with `solid-js/store` must come from the same build (the `DEV.registerGraph` of
 *   undefined failure inside ui-library the tauri-app template's config describes). The `browser`
 *   condition that fixes the second breaks the first: `ws` resolves to a stub that is no constructor.
 */
export default defineConfig({
  test: {
    // Never the developer's real ~/.eywaria: every daemon a suite starts claims its record here.
    env: temporaryAppHome('eywaria-tpl-mf-test'),
    testTimeout: 20000,
    projects: [
      {
        extends: true,
        test: {
          name: 'daemon',
          environment: 'node',
          include: ['src/{core,runtime,cli,eywarian,client}/**/*.test.ts'],
        },
      },
      {
        extends: true,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any -- the plugin's Vite types lag vitest's
        plugins: [solidPlugin({ hot: false }) as any],
        ssr: { resolve: { conditions: ['development', 'browser'] } },
        resolve: {
          dedupe: ['solid-js'],
          alias: { ...getUiLibraryAliases(), ...getUiPrebuiltAliases() },
        },
        test: {
          name: 'app',
          environment: 'jsdom',
          include: ['src/app/**/*.test.{ts,tsx}'],
          server: { deps: { inline: [/@solidjs\/router/, /solid-icons/, /@eywaria-libs\//] } },
        },
      },
    ],
  },
});
