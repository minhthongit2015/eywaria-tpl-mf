import type { SettingContributionView } from './SettingContributionView';
import type { SettingView } from './SettingView';

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * What one layer said at `segments` inside a setting's value. A `null` on the way there is that
 * layer removing everything below it, so it counts as having said `null` about the key.
 */
function saidAt(
  value: unknown,
  segments: readonly string[],
): { readonly found: boolean; readonly value: unknown } {
  let node = value;
  for (const segment of segments) {
    if (node === null) return { found: true, value: null };
    if (!isPlainObject(node) || !Object.hasOwn(node, segment))
      return { found: false, value: undefined };
    node = node[segment];
  }
  return { found: true, value: node };
}

/**
 * The view of `path`: a declared setting, or a key inside a `record` or `json` setting
 * (`entities.archive`, `entities.archive.enabled`) - its own value, the layers that said something
 * about that key, and the one that decides it. Without this a face describes the whole record under
 * the key's name. A record merges field by field, so the highest layer that said something about
 * the key decides it; a `json` value is replaced whole, so the layer that decides the setting decides
 * every key inside it. `undefined` when nothing is declared at `path` or above it.
 */
export function settingViewAt(
  settings: readonly SettingView[],
  path: string,
): SettingView | undefined {
  const exact = settings.find((setting) => setting.path === path);
  if (exact) return exact;
  const holder = settings.find(
    (setting) =>
      (setting.kind === 'record' || setting.kind === 'json') && path.startsWith(`${setting.path}.`),
  );
  if (!holder) return undefined;
  if (holder.secret) return { ...holder, path };
  const segments = path.slice(holder.path.length + 1).split('.');
  const contributions: SettingContributionView[] = [];
  for (const contribution of holder.contributions) {
    const said = saidAt(contribution.value, segments);
    if (said.found) contributions.push({ ...contribution, value: said.value });
  }
  const decidedBy = holder.kind === 'record' ? contributions.at(-1)?.layer : holder.decidedBy;
  const value = saidAt(holder.value, segments);
  return {
    path,
    description: holder.description,
    kind: 'json',
    secret: false,
    value: value.found && value.value !== null ? value.value : undefined,
    ...(decidedBy === undefined ? {} : { decidedBy }),
    contributions,
  };
}
