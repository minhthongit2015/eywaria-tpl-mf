import { APP_INFO } from '../../info/APP_INFO.ts';

/**
 * The browser session cookie, named for the app so two apps on one host never read each other's.
 * Read by the host that admits it and by the web face's development server, which opens a page's
 * session itself (`packages/web/vite.config.ts`).
 */
export const CONTROL_SESSION_COOKIE = `${APP_INFO.id}-control`;
