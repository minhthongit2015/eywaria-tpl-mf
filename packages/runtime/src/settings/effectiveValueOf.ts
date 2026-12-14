import type { SettingExplanation } from '@eywaria-libs/app-platform/settings';

/**
 * The value a setting has in use: what the deciding layer said, else the declaration's default. An
 * explanation carries no value when no layer said one, and a start-only value saved equal to its
 * default is the same value in use, not a change waiting for a restart.
 */
export function effectiveValueOf(explanation: SettingExplanation): unknown {
  return explanation.value !== undefined ? explanation.value : explanation.declaration.default;
}
