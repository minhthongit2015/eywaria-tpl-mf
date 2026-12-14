import { invoke } from '@tauri-apps/api/core';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { connectDaemon, type AppHost } from '@eywaria-tpl-mf/app';

/** What the shell's `daemon_connection` command answers: the daemon's record, minus its pid. */
interface DaemonEndpoint {
  readonly url: string;
  readonly token: string;
}

/**
 * The window's way to the daemon: the Rust shell reads the daemon's record from the app's home -
 * starting the daemon first when none answers - and hands over its address and token, which the
 * webview presents on the control socket. The token never leaves this machine's own processes.
 */
export const desktopAppHost: AppHost = {
  delivery: 'desktop',
  connectStartsDaemon: true,
  async connect() {
    const endpoint = await invoke<DaemonEndpoint>('daemon_connection');
    return connectDaemon(endpoint.url, endpoint.token);
  },
  async revealWindow() {
    const window = getCurrentWindow();
    await window.show();
    await window.setFocus();
  },
};
