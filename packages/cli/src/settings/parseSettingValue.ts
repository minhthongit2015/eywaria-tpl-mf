import type { SettingView } from '@eywaria-tpl-mf/core';

/**
 * A value typed on the command line, as the setting's kind needs it: a string setting takes the
 * text as it is; every other kind reads it as JSON (`4470`, `true`, `["a","b"]`, `null`). Text that
 * is not JSON is kept as text, and the settings refuse it if the kind does not fit.
 */
export function parseSettingValue(text: string, setting: SettingView | undefined): unknown {
  if (setting?.kind === 'string' || setting?.kind === 'choice') return text;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}
