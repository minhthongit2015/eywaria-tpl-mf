import type { ResolvedSettings } from '@eywaria-libs/app-platform/settings';

/** What every layer says about every setting, as one string: equal strings, nothing changed. */
export function fingerprintSettings(resolved: ResolvedSettings): string {
  return JSON.stringify(
    resolved
      .explainAll()
      .map((setting) => [setting.path, setting.decidedBy, setting.contributions]),
  );
}
