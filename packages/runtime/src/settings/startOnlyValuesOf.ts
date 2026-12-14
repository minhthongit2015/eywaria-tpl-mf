import type { ResolvedSettings } from '@eywaria-libs/app-platform/settings';
import { effectiveValueOf } from './effectiveValueOf';

/**
 * The value of every setting read only at start (`requiresRestart`), by path, as `resolved` holds it:
 * taken when the daemon starts, it is what the running daemon uses, whatever is saved later.
 */
export function startOnlyValuesOf(resolved: ResolvedSettings): ReadonlyMap<string, unknown> {
  return new Map(
    resolved
      .explainAll()
      .filter((explanation) => explanation.declaration.requiresRestart === true)
      .map((explanation) => [explanation.path, effectiveValueOf(explanation)] as const),
  );
}
