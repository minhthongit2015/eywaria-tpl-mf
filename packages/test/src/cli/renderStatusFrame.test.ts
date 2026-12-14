import { describe, expect, it } from 'vitest';
import { renderStatusFrame } from '@eywaria-tpl-mf/cli';
import {
  DaemonStateStoreImpl,
  EYWARIA_CONNECTION_STATUS,
  TOOLCHAIN_STATUS,
} from '@eywaria-tpl-mf/core';

describe('renderStatusFrame', () => {
  it('draws the daemon, its connection, toolchains and the latest activity', () => {
    const store = new DaemonStateStoreImpl(
      {
        appId: 'app',
        version: '1.2.3',
        pid: 77,
        startedAt: '2026-01-01T00:00:00.000Z',
        controlUrl: 'ws://127.0.0.1:4460/control',
        webUrl: 'http://127.0.0.1:4460/',
      },
      { status: EYWARIA_CONNECTION_STATUS.CONNECTED, eywarianId: 'app', since: '' },
    );
    store.setToolchain({
      id: 'node',
      displayName: 'Node.js',
      status: TOOLCHAIN_STATUS.WORKING,
      progress: { phase: 'downloading', message: 'downloading 3 MB' },
    });
    const frame = renderStatusFrame(store.snapshot(), 'App');
    expect(frame[0]).toBe('App 1.2.3 - pid 77, since 2026-01-01T00:00:00.000Z');
    expect(frame).toContain('  eywaria    connected as app');
    expect(
      frame.some((line) => line.includes('Node.js') && line.includes('downloading 3 MB')),
    ).toBe(true);
    expect(frame.at(-1)).toBe('  nothing yet');
  });
});
