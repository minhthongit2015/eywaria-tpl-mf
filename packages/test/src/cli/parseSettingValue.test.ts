import { describe, expect, it } from 'vitest';
import { parseSettingValue } from '@eywaria-tpl-mf/cli';
import type { SettingView } from '@eywaria-tpl-mf/core';

const of = (kind: SettingView['kind']): SettingView => ({
  path: 'x',
  description: '',
  kind,
  secret: false,
  value: undefined,
  contributions: [],
});

describe('parseSettingValue', () => {
  it('keeps text as text for a string setting', () => {
    expect(parseSettingValue('4470', of('string'))).toBe('4470');
  });
  it('reads JSON for every other kind', () => {
    expect(parseSettingValue('4470', of('number'))).toBe(4470);
    expect(parseSettingValue('false', of('boolean'))).toBe(false);
    expect(parseSettingValue('null', of('number'))).toBeNull();
  });
  it('keeps text that is not JSON, for the settings to refuse', () => {
    expect(parseSettingValue('soon', of('number'))).toBe('soon');
  });
});
