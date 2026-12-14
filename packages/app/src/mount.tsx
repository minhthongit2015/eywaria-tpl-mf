import { render } from 'solid-js/web';
import { APP_INFO } from '@eywaria-tpl-mf/core';
import { AccountsRoot } from './account/index';
import { App } from './app';
import { DaemonSessionProvider } from './daemon/daemonSessionContext';
import type { AppHost } from './host/AppHost';
import { AppHostProvider } from './host/appHostContext';
import { scheduleWindowReveal } from './reveal/scheduleWindowReveal';

/** The element every delivery mounts into; each delivery's `index.html` carries it. */
export const APP_ROOT_ID = 'app';

/**
 * Starts the product on whichever delivery is showing it - the browser and the desktop window run
 * exactly this, differing only in the host they pass. The pages reach the daemon through one
 * session the provider opens. The daemon's own connection to Eywaria is the daemon's; what is mounted
 * here for Eywaria is the faces' account surface (`AccountsRoot`): several accounts of a person at
 * once, the shared account pages and the account menu - optional, so no page waits for them.
 */
export function mountApp(host: AppHost): void {
  const root = document.getElementById(APP_ROOT_ID);
  if (!root) {
    // On the screen as well as thrown: in a desktop shell a blank window says nothing of its cause.
    const message = `Root element #${APP_ROOT_ID} not found. The delivery's index.html must contain <div id="${APP_ROOT_ID}"></div>.`;
    document.body.textContent = message;
    throw new Error(message);
  }
  document.title = APP_INFO.name;
  render(
    () => (
      <AppHostProvider host={host}>
        <DaemonSessionProvider>
          <AccountsRoot>
            <App />
          </AccountsRoot>
        </DaemonSessionProvider>
      </AppHostProvider>
    ),
    root,
  );
  scheduleWindowReveal(host);
}
