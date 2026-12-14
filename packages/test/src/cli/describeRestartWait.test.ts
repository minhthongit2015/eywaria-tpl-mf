import { describe, expect, it } from 'vitest';
import { describeSettingSet, describeSettingUnset } from '@eywaria-tpl-mf/cli';
import type { SettingView } from '@eywaria-tpl-mf/core';

const USER = { id: 'user', source: 'config.json', writable: true };
const WAITS = 'The daemon reads control.port only when it starts: restart it to use the new value.';

const port = (value: number, requiresRestart: boolean): SettingView => ({
  path: 'control.port',
  description: 'The port of the control endpoint.',
  kind: 'number',
  secret: false,
  ...(requiresRestart ? { requiresRestart: true as const } : {}),
  value,
  decidedBy: 'user',
  contributions: [
    { layer: 'defaults', source: 'declarations', value: 4410 },
    { layer: 'user', source: USER.source, value },
  ],
});

/**
 * A key the daemon reads only at start is saved at once and used only after a restart. Before
 * 2026-11-18 `settings set` said "Set control.port to 4500 …" and nothing else, so the running
 * daemon went on listening where it was with no word of why.
 */
describe('settings set and unset on a key read only at start', () => {
  it('say that the running daemon uses the new value after a restart', () => {
    const set = describeSettingSet({
      path: 'control.port',
      layer: USER,
      value: 4500,
      now: port(4500, true),
      running: true,
    });
    expect(set).toContain(WAITS);
    const unset = describeSettingUnset({
      path: 'control.port',
      layer: USER,
      removed: true,
      now: port(4410, true),
      running: true,
    });
    expect(unset).toContain(WAITS);
  });

  it('say nothing of a restart when no daemon runs, or for a key read live', () => {
    const change = { path: 'control.port', layer: USER, value: 4500 };
    expect(describeSettingSet({ ...change, now: port(4500, true), running: false })).not.toContain(
      WAITS,
    );
    expect(describeSettingSet({ ...change, now: port(4500, false), running: true })).not.toContain(
      WAITS,
    );
  });
});
