import { resolveAppHome } from '@eywaria-libs/app-platform/home';
import { defineEywarianViteConfig } from '@eywaria-libs/eywarian-vite';
import { controlSessionDevelopment } from '@eywaria/control-endpoint/vite';
import {
  CONTROL_SESSION_COOKIE,
  CONTROL_SESSION_KEY_FILE,
} from '@eywaria-tpl-mf/core/control-session';
import { APP_INFO } from '@eywaria-tpl-mf/core/info';
import { mergeConfig } from 'vite';

/** The daemon in development: `pnpm dev` listens here (`control.port`, `ports.json`). */
const DAEMON = '127.0.0.1:4460';

/**
 * The browser face. In production the daemon serves `dist/` itself, so the page, the session
 * route and the control socket share one origin. In development this server (4463, the fourth port
 * of the template's block) stands in for that origin: it proxies the two daemon routes, so the
 * cookie the session route sets is this origin's, and the daemon admits it because `pnpm dev`
 * starts it with `--allow-origin http://localhost:4463`.
 *
 * It also opens the page's session itself (`controlSessionDevelopment`): signed with the key the
 * daemon keeps in the app's home, handed only to a page this server served. So
 * http://localhost:4463/ works however it is opened - devhub's open button, a bookmark, a reload in
 * a new tab - before or after the daemon starts, with no `#ticket=` from `pnpm cli open`. Only under
 * `vite serve`: the built page the daemon serves still needs a ticket.
 */
export default mergeConfig(
  defineEywarianViteConfig({
    port: 4463,
    open: false,
  }),
  {
    plugins: [
      controlSessionDevelopment({
        cookieName: CONTROL_SESSION_COOKIE,
        sessionKeyFile: resolveAppHome(APP_INFO.id).path(CONTROL_SESSION_KEY_FILE),
      }),
    ],
    server: {
      proxy: {
        '/control': { target: `ws://${DAEMON}`, ws: true },
        '/session': { target: `http://${DAEMON}` },
      },
    },
  },
);
