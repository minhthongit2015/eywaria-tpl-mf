import { describe, expect, it } from 'vitest';
import {
  describeLayer,
  presentActivityLevel,
  presentEywariaStatus,
  presentToolchainStatus,
  toSettingDefinition,
} from '@eywaria-tpl-mf/app';
import { ACTIVITY_LEVEL, EYWARIA_CONNECTION_STATUS, TOOLCHAIN_STATUS } from '@eywaria-tpl-mf/core';

describe('the app’s presentation', () => {
  it('gives every status a tone and words', () => {
    for (const status of Object.values(EYWARIA_CONNECTION_STATUS)) {
      expect(presentEywariaStatus(status).label).not.toBe('');
    }
    for (const status of Object.values(TOOLCHAIN_STATUS)) {
      expect(presentToolchainStatus(status).label).not.toBe('');
    }
    expect(presentActivityLevel(ACTIVITY_LEVEL.ERROR).tone).toBe('error');
  });

  it('names layers in a person’s words', () => {
    expect(describeLayer('user')).toBe('Your settings');
    expect(describeLayer(undefined)).toBe('Default');
  });

  it('draws the kinds a row can edit, and leaves the rest to their files', () => {
    const view = {
      path: 'control.port',
      description: 'port',
      kind: 'number' as const,
      secret: false,
      value: 4470,
      decidedBy: 'user',
      contributions: [
        { layer: 'defaults', source: 'declarations', value: 4460 },
        { layer: 'user', source: 'config.json', value: 4470 },
      ],
    };
    expect(toSettingDefinition(view)).toMatchObject({ kind: 'number', default: 4460 });
    expect(toSettingDefinition({ ...view, kind: 'record' })).toBeUndefined();
  });

  it('passes on that a setting waits for a restart, so its row says so beside the value', () => {
    const view = {
      path: 'control.port',
      description: 'port',
      kind: 'number' as const,
      secret: false,
      value: 4410,
      contributions: [{ layer: 'defaults', source: 'declarations', value: 4410 }],
    };
    expect(toSettingDefinition({ ...view, requiresRestart: true })).toMatchObject({
      requiresRestart: true,
    });
    expect(toSettingDefinition(view)?.requiresRestart).toBeUndefined();
  });
});
