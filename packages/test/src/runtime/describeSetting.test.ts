import { describe, expect, it } from 'vitest';
import {
  defineSettings,
  openSettings,
  setting,
  valuesLayer,
} from '@eywaria-libs/app-platform/settings';
import {
  EYWARIA_TPL_MF_SETTINGS,
  describeSetting,
  startOnlyValuesOf,
} from '@eywaria-tpl-mf/runtime';

describe('describeSetting', () => {
  it('says a secret is set without showing it, in the value and in every layer', () => {
    const schema = defineSettings({ key: setting.string({ description: 'a key', secret: true }) });
    const settings = openSettings(schema, [
      valuesLayer({ id: 'flags', source: 'command line', document: { key: 'hunter2' } }),
    ]);
    const view = describeSetting(settings.current().explain('key'));
    expect(view.secret).toBe(true);
    expect(JSON.stringify(view)).not.toContain('hunter2');
    expect(view.decidedBy).toBe('flags');
  });

  it('says which settings the daemon reads only when it starts', () => {
    const settings = openSettings(EYWARIA_TPL_MF_SETTINGS, []);
    const waits = settings
      .current()
      .explainAll()
      .map((explanation) => describeSetting(explanation))
      .filter((view) => view.requiresRestart === true)
      .map((view) => view.path);
    expect(waits).toEqual([
      'control.host',
      'control.port',
      // The connection service reads it once, at start, and has no reconnect path to follow it live.
      'eywaria.connect',
      'toolchains.preferSystem',
    ]);
  });

  it('says a start-only value saved after the start waits for a restart, and only while it differs', () => {
    const settings = openSettings(EYWARIA_TPL_MF_SETTINGS, [
      valuesLayer({ id: 'user', source: 'config.json', document: {} }),
    ]);
    const startedWith = startOnlyValuesOf(settings.current());
    const waiting = (resolved = settings.current()) =>
      resolved
        .explainAll()
        .map((explanation) => describeSetting(explanation, startedWith))
        .filter((view) => view.waitsForRestart === true)
        .map((view) => view.path);
    expect(waiting()).toEqual([]);

    const moved = openSettings(EYWARIA_TPL_MF_SETTINGS, [
      valuesLayer({ id: 'user', source: 'config.json', document: { control: { port: 4499 } } }),
    ]);
    expect(waiting(moved.current())).toEqual(['control.port']);

    const back = openSettings(EYWARIA_TPL_MF_SETTINGS, [
      valuesLayer({
        id: 'user',
        source: 'config.json',
        document: { control: { port: startedWith.get('control.port') } },
      }),
    ]);
    expect(waiting(back.current())).toEqual([]);
    // Without what the running daemon started with, nothing is said to wait.
    expect(
      describeSetting(moved.current().explain('control.port')).waitsForRestart,
    ).toBeUndefined();
  });
});
