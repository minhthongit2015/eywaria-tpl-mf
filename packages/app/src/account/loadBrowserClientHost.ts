import {
  createBrowserSolidJSClientHost,
  type BrowserSolidJSClientHost,
} from '@eywaria/eywaria-client-solidjs';

/** The one host of this page, created by the first call. */
let host: Promise<BrowserSolidJSClientHost> | undefined;

/**
 * The page's one Eywaria client host, and nothing this app invented: the per-account client registry,
 * the transport policy, the development message security and the `import.meta.env` reads all belong
 * to the platform, so all of them are `createBrowserSolidJSClientHost`.
 *
 * It lives in the product surface and not in `packages/client`, because that package is the daemon's:
 * its index reaches `@eywaria/eywaria-client/node`, which a page cannot import. The daemon's own
 * connection (`connectStandaloneEywarian`) is untouched by anything here - the faces and the daemon
 * are two eywarians (`FACE_INFO` and `APP_INFO`) with two ways of signing in.
 *
 * The endpoint it dials is the Eywaria server's, never the daemon's. Under a development server that
 * is the local one (`ws://localhost:4000/ws`). A **production** build is served by the daemon, not by
 * an Eywaria server, so there is no page-derived endpoint to fall back on: build it with
 * `VITE_EYWARIA_SERVER_WEB_SOCKET_URL` set to the server's `wss://` URL (README § Accounts).
 *
 * The host does not open a client by itself. `AccountsRoot` asks it for one client per account - the
 * signed-in accounts of this browser, switched, added and signed out from the account menu - and
 * registers the faces' definition into each.
 *
 * A function the caller awaits, not a module-level `await`: the transport policy has to be adopted before the
 * first client is configured and a SolidJS provider cannot await, so `AccountsRoot` waits for it before it
 * renders the provider - but a module that awaits at its top level cannot be loaded lazily by a desktop dev
 * bundler (it wraps modules in plain functions: `SyntaxError: Unexpected reserved word`), and a function can.
 * Memoised, because the host is the page's one; a failed attempt is forgotten, so the next call tries again.
 */
export function loadBrowserClientHost(): Promise<BrowserSolidJSClientHost> {
  host ??= createBrowserSolidJSClientHost().catch((error: unknown) => {
    host = undefined;
    throw error;
  });
  return host;
}
