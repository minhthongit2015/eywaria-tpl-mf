import { isDeepStrictEqual } from 'node:util';
import type { SettingExplanation } from '@eywaria-libs/app-platform/settings';
import type { SettingView } from '@eywaria-tpl-mf/core';
import { effectiveValueOf } from './effectiveValueOf';

const HIDDEN = '(set)';

/**
 * A setting as a face shows it: a secret's value, and every layer's, are said to be set, never shown.
 * `startedWith` holds what the running daemon read at start for each start-only setting
 * (`startOnlyValuesOf`); a value that now differs from it is said to wait for a restart.
 */
export function describeSetting(
  explanation: SettingExplanation,
  startedWith?: ReadonlyMap<string, unknown>,
): SettingView {
  const { declaration } = explanation;
  const secret = declaration.secret === true;
  const waits =
    declaration.requiresRestart === true &&
    startedWith?.has(explanation.path) === true &&
    !isDeepStrictEqual(startedWith.get(explanation.path), effectiveValueOf(explanation));
  const shown = (value: unknown): unknown =>
    secret && value !== undefined && value !== null ? HIDDEN : value;
  return {
    path: explanation.path,
    description: declaration.description,
    kind: declaration.kind,
    ...(declaration.choices === undefined ? {} : { choices: declaration.choices }),
    secret,
    ...(declaration.requiresRestart === true ? { requiresRestart: true as const } : {}),
    ...(waits ? { waitsForRestart: true as const } : {}),
    value: shown(explanation.value),
    ...(explanation.decidedBy === undefined ? {} : { decidedBy: explanation.decidedBy }),
    contributions: explanation.contributions.map((contribution) => ({
      layer: contribution.layer,
      source: contribution.source,
      value: shown(contribution.value),
    })),
  };
}
