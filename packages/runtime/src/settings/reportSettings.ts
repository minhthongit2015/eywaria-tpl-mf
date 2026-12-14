import type { SettingsReport } from '@eywaria-tpl-mf/core';
import { describeSetting } from './describeSetting';
import type { EywariaTplMfSettings } from './EywariaTplMfSettings';

/**
 * Every setting with the layer that decided it, every layer, and what the layers said that was not used.
 * `startedWith`: what the running daemon read at start (`describeSetting`).
 */
export function reportSettings(
  settings: EywariaTplMfSettings,
  startedWith?: ReadonlyMap<string, unknown>,
): SettingsReport {
  const resolved = settings.current();
  return {
    layers: settings.layers.map((layer) => ({
      id: layer.id,
      source: layer.source,
      writable: typeof layer.write === 'function',
    })),
    settings: resolved.explainAll().map((explanation) => describeSetting(explanation, startedWith)),
    issues: resolved.issues.map(
      (issue) => `${issue.layer}${issue.path === '' ? '' : ` ${issue.path}`}: ${issue.message}`,
    ),
  };
}
