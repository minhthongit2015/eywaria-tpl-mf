import { createRoot } from 'solid-js';
import { describe, expect, it } from 'vitest';
import {
  createDaemonSession,
  DAEMON_LINK_STATUS,
  type AppHost,
  type DaemonConnection,
} from '@eywaria-tpl-mf/app';
import type { DaemonState } from '@eywaria-tpl-mf/core';

/**
 * A delivery whose daemon is down until `up()`: `connect` refuses while it is down, and opens a line
 * that `drop()` closes - a daemon restart, as a page sees one.
 */
function deliveryOf(connectStartsDaemon: boolean) {
  let up = true;
  let attempts = 0;
  let closeLine: () => void = () => undefined;
  const host: AppHost = {
    delivery: connectStartsDaemon ? 'desktop' : 'browser',
    connectStartsDaemon,
    async connect(): Promise<DaemonConnection> {
      attempts += 1;
      if (!up) throw new Error('down');
      const listeners = new Set<() => void>();
      closeLine = () => {
        for (const listener of listeners) listener();
      };
      return {
        control: {
          on: async () => undefined,
          status: async () => ({ pid: 1 }) as unknown as DaemonState,
        } as never,
        onClosed: (listener) => {
          listeners.add(listener);
          return () => listeners.delete(listener);
        },
        close: () => undefined,
      };
    },
    revealWindow: async () => undefined,
  };
  return {
    host,
    attempts: () => attempts,
    drop(): void {
      up = false;
      closeLine();
    },
    up(): void {
      up = true;
    },
  };
}

const settled = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

describe('createDaemonSession across a daemon restart', () => {
  it('in a browser: reconnects by itself when the page is looked at again', async () => {
    const delivery = deliveryOf(false);
    await createRoot(async (dispose) => {
      const session = createDaemonSession(delivery.host);
      await settled();
      expect(session.link()).toBe(DAEMON_LINK_STATUS.CONNECTED);
      expect(session.reconnectsOnReturn).toBe(true);

      delivery.drop();
      expect(session.link()).toBe(DAEMON_LINK_STATUS.CLOSED);
      delivery.up();
      window.dispatchEvent(new Event('focus'));
      await settled();

      expect(session.link()).toBe(DAEMON_LINK_STATUS.CONNECTED);
      expect(delivery.attempts()).toBe(2);
      session.dispose();
      dispose();
    });
  });

  it('in the desktop window, whose connect starts a daemon: waits for the person', async () => {
    const delivery = deliveryOf(true);
    await createRoot(async (dispose) => {
      const session = createDaemonSession(delivery.host);
      await settled();
      delivery.drop();
      window.dispatchEvent(new Event('focus'));
      await settled();

      expect(session.reconnectsOnReturn).toBe(false);
      expect(session.link()).toBe(DAEMON_LINK_STATUS.CLOSED);
      expect(delivery.attempts()).toBe(1);
      session.dispose();
      dispose();
    });
  });
});
