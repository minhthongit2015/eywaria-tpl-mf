import { describe, expect, it, vi } from 'vitest';
import {
  ACTIVITY_LEVEL,
  DaemonStateStoreImpl,
  EYWARIA_CONNECTION_STATUS,
  TOOLCHAIN_STATUS,
} from '@eywaria-tpl-mf/core';

const identity = {
  appId: 'app',
  version: '1.0.0',
  pid: 1,
  startedAt: '2026-01-01T00:00:00.000Z',
  controlUrl: 'ws://127.0.0.1:1/control',
  webUrl: 'http://127.0.0.1:1/',
};
const connecting = {
  status: EYWARIA_CONNECTION_STATUS.CONNECTING,
  eywarianId: 'app',
  since: identity.startedAt,
};

describe('DaemonStateStoreImpl', () => {
  it('announces every change once, as the whole new state', () => {
    const store = new DaemonStateStoreImpl(identity, connecting);
    const listener = vi.fn();
    store.subscribe(listener);
    store.markSettingsChanged();
    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener.mock.calls[0]?.[0]).toMatchObject({ settingsRevision: 1, revision: 1 });
  });

  it('replaces a toolchain in place and appends a new one', () => {
    const store = new DaemonStateStoreImpl(identity, connecting);
    store.setToolchain({ id: 'node', displayName: 'Node.js', status: TOOLCHAIN_STATUS.UNKNOWN });
    store.setToolchain({ id: 'bun', displayName: 'Bun', status: TOOLCHAIN_STATUS.UNKNOWN });
    store.setToolchain({ id: 'node', displayName: 'Node.js', status: TOOLCHAIN_STATUS.READY });
    expect(store.snapshot().toolchains.map((each) => [each.id, each.status])).toEqual([
      ['node', 'ready'],
      ['bun', 'unknown'],
    ]);
  });

  it('keeps the newest activity within its limit', () => {
    const store = new DaemonStateStoreImpl(identity, connecting, { activityLimit: 2 });
    for (const message of ['one', 'two', 'three']) {
      store.record({ level: ACTIVITY_LEVEL.INFO, source: 'test', message });
    }
    expect(store.snapshot().activity.map((entry) => entry.message)).toEqual(['two', 'three']);
  });

  it('drops a listener that throws and still tells the others', () => {
    const store = new DaemonStateStoreImpl(identity, connecting);
    const failing = vi.fn(() => {
      throw new Error('gone');
    });
    const healthy = vi.fn();
    store.subscribe(failing);
    store.subscribe(healthy);
    store.markSettingsChanged();
    store.markSettingsChanged();
    expect(failing).toHaveBeenCalledTimes(1);
    expect(healthy).toHaveBeenCalledTimes(2);
  });
});
