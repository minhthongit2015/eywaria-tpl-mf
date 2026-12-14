import { describe, expect, it } from 'vitest';
import { describeSettingValue } from '@eywaria-tpl-mf/cli';
import type { SettingView } from '@eywaria-tpl-mf/core';

const view = (over: Partial<SettingView>): SettingView => ({
  path: 'entities.archive',
  description: '',
  kind: 'json',
  secret: false,
  value: undefined,
  contributions: [],
  ...over,
});
const WORKSPACE = { layer: 'workspace', source: '/work/.eywaria/eywaria-tpl-mf.json' };

describe('describeSettingValue', () => {
  it('says a value nobody typed is the default', () => {
    expect(
      describeSettingValue(
        view({
          value: 4410,
          decidedBy: 'defaults',
          contributions: [{ layer: 'defaults', source: 'built in', value: 4410 }],
        }),
      ),
    ).toBe('4410, the default');
  });

  it('names the file a value comes from', () => {
    expect(
      describeSettingValue(
        view({
          value: false,
          decidedBy: 'workspace',
          contributions: [{ ...WORKSPACE, value: false }],
        }),
      ),
    ).toBe("false, from this workspace's settings (/work/.eywaria/eywaria-tpl-mf.json)");
  });

  it('says nothing is set, and which file removes it when one does', () => {
    expect(describeSettingValue(view({}))).toBe('not set');
    expect(
      describeSettingValue(
        view({ decidedBy: 'workspace', contributions: [{ ...WORKSPACE, value: null }] }),
      ),
    ).toBe("not set: this workspace's settings (/work/.eywaria/eywaria-tpl-mf.json) removes it");
  });
});
