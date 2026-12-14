import { describe, expect, it, vi } from 'vitest';
import { APP_INFO, type DaemonState } from '@eywaria-tpl-mf/core';
import { createEywariaTplMfEywarianDef } from '@eywaria-tpl-mf/eywarian';

describe('createEywariaTplMfEywarianDef', () => {
  const status = vi.fn(async () => ({ pid: 1 }) as DaemonState);
  const definition = createEywariaTplMfEywarianDef({ status });

  it('registers under the app’s own id', () => {
    expect(definition.id).toBe(`eywarian:${APP_INFO.id}`);
  });

  it('publishes the daemon’s status as an own property, so it survives JSON across LiteRPC', async () => {
    const api = definition.api as { daemon: { status(): Promise<DaemonState> } };
    expect(Object.keys(api.daemon)).toContain('status');
    await expect(api.daemon.status()).resolves.toEqual({ pid: 1 });
  });

  it('answers a task', async () => {
    const answer = await definition.taskHandler?.handle({ id: 't-1' } as never, {} as never);
    expect(answer).toEqual({ type: 'text', data: `${APP_INFO.id} received task: t-1` });
  });
});
