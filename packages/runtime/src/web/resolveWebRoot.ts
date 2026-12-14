import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * The built web face the daemon serves, wherever this code is running from:
 * - the bundled CLI in a release, with the face beside it (`<resources>/daemon/web/`);
 * - the bundled CLI in the project (`packages/cli/dist/` → `packages/web/dist/`);
 * - the sources under `tsx` (`packages/runtime/src/web/` → `packages/web/dist/`).
 * `undefined` when none is built: the daemon then serves its control endpoint only, and the page
 * says the face needs building.
 */
export function resolveWebRoot(from: string = import.meta.url): string | undefined {
  const here = path.dirname(fileURLToPath(from));
  const candidates = [
    path.join(here, 'web'),
    path.resolve(here, '../../web/dist'),
    path.resolve(here, '../../../web/dist'),
  ];
  return candidates.find((candidate) => existsSync(path.join(candidate, 'index.html')));
}
