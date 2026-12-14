import eslint from '@eslint/js';
import tseslint from 'typescript-eslint';
import prettier from 'eslint-config-prettier';

export default tseslint.config(
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  prettier,
  {
    languageOptions: {
      parserOptions: {
        // This config file and the per-package `scripts/*.mjs` helpers sit outside every
        // package tsconfig `include`, so they are the files the type-aware rules need a
        // fallback project for. `vite.config.ts`, `vitest.config.ts` and `tsup.config.ts` are
        // claimed by their package tsconfigs and must not be listed: `projectService`
        // rejects a file claimed twice.
        projectService: {
          allowDefaultProject: ['*.mjs', 'scripts/*.mjs', 'packages/*/scripts/*.mjs'],
        },
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    // The `scripts/*.mjs` helpers run in Node; they are the only JavaScript files here that
    // reach for these globals. Declared by hand: a handful of names do not earn a dependency.
    files: ['scripts/*.mjs', 'packages/*/scripts/*.mjs'],
    languageOptions: {
      globals: {
        console: 'readonly',
        process: 'readonly',
        URL: 'readonly',
        fetch: 'readonly',
        Buffer: 'readonly',
      },
    },
  },
  {
    ignores: [
      '**/dist/**',
      '**/node_modules/**',
      '**/build/**',
      // Cargo's build directory and what tauri-build regenerates: no JavaScript, tens of
      // thousands of files ESLint would walk before deciding that.
      'packages/desktop/src-tauri/target/**',
      'packages/desktop/src-tauri/gen/**',
      'packages/desktop/src-tauri/binaries/**',
    ],
  },
);
