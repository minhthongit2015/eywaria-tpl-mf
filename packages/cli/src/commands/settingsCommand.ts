import { CliError, ExitCode, type CommandSpec } from '@eywaria-libs/cli-kit';
import type { SettingsLayerView, SettingsReport, SettingView } from '@eywaria-tpl-mf/core';
import type { CliServices } from '../CliServices';
import { formatSettingValue, settingViewAt } from '@eywaria-tpl-mf/core';
import { openSettingsAccess } from '../settings/openSettingsAccess';
import { describeSettingSet } from '../settings/describeSettingSet';
import { describeSettingUnset } from '../settings/describeSettingUnset';
import { parseSettingValue } from '../settings/parseSettingValue';
import type { SettingsAccess } from '../settings/SettingsAccess';
import { WRITABLE_LAYERS } from './WRITABLE_LAYERS';

const layerOption = {
  type: 'string',
  choices: WRITABLE_LAYERS,
  default: 'user',
  description:
    'user: your ~/.eywaria file; workspace: this folder’s .eywaria file, shared with the team',
} as const;

async function withSettings<T>(
  services: CliServices,
  use: (access: SettingsAccess) => Promise<T>,
): Promise<T> {
  const access = await openSettingsAccess(services);
  try {
    return await use(access);
  } finally {
    access.close();
  }
}

/** The setting at `path`, or the key inside a record it names (`entities.archive`), as its own view. */
function find(settings: readonly SettingView[], path: string): SettingView {
  const found = settingViewAt(settings, path);
  if (!found) {
    throw new CliError(
      ExitCode.USAGE,
      `no setting is declared at "${path}"`,
      `one of: ${settings.map((setting) => setting.path).join(', ')}`,
    );
  }
  return found;
}

function layerOf(report: SettingsReport, id: string): SettingsLayerView {
  return report.layers.find((layer) => layer.id === id) ?? { id, source: id, writable: true };
}

const settingPaths = async ({ services }: { services: () => CliServices }) =>
  withSettings(services(), async (access) =>
    (await access.explain()).settings.map((setting) => ({
      value: setting.path,
      description: setting.description,
    })),
  );

/**
 * The daemon's settings, by layer. Through the running daemon when there is one (the change is
 * announced to every face), from the files when there is none.
 */
export const settingsCommand: CommandSpec<CliServices> = {
  name: 'settings',
  summary: 'read and change settings, and see which layer decided each',
  commands: [
    {
      name: 'explain',
      summary: 'every setting, its value and the layer that decided it',
      positionals: [{ name: 'path', complete: settingPaths }],
      async run(ctx, args) {
        const report = await withSettings(ctx.services, (access) => access.explain());
        const path = args.positionals[0];
        const shown = path === undefined ? report.settings : [find(report.settings, path)];
        ctx.out.result(path === undefined ? report : shown[0], () => {
          ctx.out.table({
            columns: ['setting', 'value', 'decided by', 'layers that said something'],
            rows: shown.map((setting) => [
              setting.path,
              formatSettingValue(setting.value),
              setting.decidedBy ?? 'defaults',
              setting.contributions
                .map((each) => `${each.layer}=${formatSettingValue(each.value)}`)
                .join('  '),
            ]),
          });
          for (const issue of report.issues) ctx.out.warn(issue);
        });
      },
    },
    {
      name: 'get',
      summary: 'one setting’s value',
      positionals: [{ name: 'path', required: true, complete: settingPaths }],
      async run(ctx, args) {
        const report = await withSettings(ctx.services, (access) => access.explain());
        const setting = find(report.settings, args.positional(0, 'path'));
        ctx.out.result(setting.value ?? null, () =>
          ctx.out.line(formatSettingValue(setting.value)),
        );
      },
    },
    {
      name: 'set',
      summary: 'set a value in your file, or the workspace’s',
      positionals: [
        { name: 'path', required: true, complete: settingPaths },
        { name: 'value', required: true },
      ],
      options: { layer: layerOption },
      async run(ctx, args) {
        const path = args.positional(0, 'path');
        const layer = args.string('layer') ?? 'user';
        const change = await withSettings(ctx.services, async (access) => {
          const report = await access.explain();
          const value = parseSettingValue(args.positional(1, 'value'), find(report.settings, path));
          const now = find([await access.set(layer, path, value)], path);
          return { path, layer: layerOf(report, layer), value, now, running: access.running };
        });
        ctx.out.result(change, () => {
          for (const line of describeSettingSet(change)) ctx.out.line(line);
        });
      },
    },
    {
      name: 'unset',
      summary: 'remove what a layer says, so the layers below decide',
      positionals: [{ name: 'path', required: true, complete: settingPaths }],
      options: { layer: layerOption },
      async run(ctx, args) {
        const path = args.positional(0, 'path');
        const layer = args.string('layer') ?? 'user';
        const change = await withSettings(ctx.services, async (access) => {
          const report = await access.explain();
          const before = find(report.settings, path);
          const now = find([await access.unset(layer, path)], path);
          const removed = before.contributions.some((each) => each.layer === layer);
          return { path, layer: layerOf(report, layer), removed, now, running: access.running };
        });
        ctx.out.result(change, () => {
          for (const line of describeSettingUnset(change)) ctx.out.line(line);
        });
      },
    },
  ],
};
