import { describe, expect, it } from 'vitest';
import { settingViewAt, type SettingView } from '@eywaria-tpl-mf/core';

const ENTRY = { kind: 'store:sqlite', enabled: true, params: {} };
const USER = { layer: 'user', source: '/home/config.json' };
const WORKSPACE = { layer: 'workspace', source: '/work/.eywaria/eywaria-tpl-mf.json' };

const entities = (view: Partial<SettingView>): SettingView => ({
  path: 'entities',
  description: 'the hosted entities',
  kind: 'record',
  secret: false,
  value: undefined,
  contributions: [],
  ...view,
});

describe('settingViewAt', () => {
  it('gives a declared setting as it is', () => {
    const view = entities({ value: { archive: ENTRY } });
    expect(settingViewAt([view], 'entities')).toBe(view);
  });

  it('narrows a record to the key: its value, the layers that spoke about it, the one that decides', () => {
    const view = entities({
      value: { archive: { ...ENTRY, enabled: false }, other: ENTRY },
      decidedBy: 'workspace',
      contributions: [
        { ...USER, value: { archive: ENTRY, other: ENTRY } },
        { ...WORKSPACE, value: { archive: { enabled: false } } },
      ],
    });

    expect(settingViewAt([view], 'entities.archive.enabled')).toMatchObject({
      path: 'entities.archive.enabled',
      value: false,
      decidedBy: 'workspace',
      contributions: [
        { ...USER, value: true },
        { ...WORKSPACE, value: false },
      ],
    });
    // Only the user's file speaks about `other`, so it decides that key, whatever decides the record.
    expect(settingViewAt([view], 'entities.other')).toMatchObject({ decidedBy: 'user' });
  });

  it('counts a null on the way to the key as the layer removing it', () => {
    const view = entities({
      value: {},
      decidedBy: 'workspace',
      contributions: [
        { ...USER, value: { archive: ENTRY } },
        { ...WORKSPACE, value: { archive: null } },
      ],
    });
    expect(settingViewAt([view], 'entities.archive.enabled')).toMatchObject({
      value: undefined,
      decidedBy: 'workspace',
    });
  });

  it('a json value is replaced whole, so the layer that decides it decides every key inside', () => {
    const view = entities({
      kind: 'json',
      value: { b: 1 },
      decidedBy: 'workspace',
      contributions: [
        { ...USER, value: { a: 1 } },
        { ...WORKSPACE, value: { b: 1 } },
      ],
    });
    expect(settingViewAt([view], 'entities.a')).toMatchObject({
      value: undefined,
      decidedBy: 'workspace',
    });
  });

  it('finds nothing inside a setting that holds no record, and nothing undeclared', () => {
    const port: SettingView = { ...entities({}), path: 'control.port', kind: 'number' };
    expect(settingViewAt([port], 'control.port.x')).toBeUndefined();
    expect(settingViewAt([port], 'nowhere')).toBeUndefined();
  });
});
