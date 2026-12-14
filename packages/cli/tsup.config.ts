import { defineConfig } from 'tsup';

/**
 * One self-contained file, `dist/cli.js`: the CLI and the daemon it starts, with every dependency
 * inside. It is what a release ships as a resource beside the Node sidecar, where there is no
 * `node_modules` to load anything from - so nothing is external but Node's own modules and the
 * two optional native accelerators `ws` tries and does without.
 */
export default defineConfig({
  entry: { cli: 'src/main.ts' },
  format: ['esm'],
  platform: 'node',
  target: 'node22',
  outDir: 'dist',
  clean: true,
  sourcemap: true,
  // One file: a release copies `cli.js` alone as a resource, so a dynamic import split into a
  // chunk of its own would be missing beside it.
  splitting: false,
  noExternal: [/.*/],
  external: ['bufferutil', 'utf-8-validate'],
  // Keep `node:` on Node's own modules. tsup strips it by default, and a module that exists only
  // under the prefix - `node:sqlite`, which Eywaria's SQLite store uses - is then looked up as a
  // package named `sqlite`, and the program fails to start with ERR_MODULE_NOT_FOUND.
  removeNodeProtocol: false,
  esbuildOptions(options) {
    // `@eywaria-libs/*` export their sources under this condition, the same files tsx reads.
    // Only this one: esbuild adds `import` or `require` by how each module is loaded, and `node` by
    // platform. Naming `import` here made a `require` resolve to a package's ES build too - `pg`'s
    // `require('pg-pool')` got a module namespace, and the program failed to start on `extends`.
    options.conditions = ['development'];
  },
  // Bundled CommonJS (`ws`) calls `require` for Node's own modules, which an ES module lacks.
  banner: {
    js: "import { createRequire as __createRequire } from 'node:module'; const require = __createRequire(import.meta.url);",
  },
});
