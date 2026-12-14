/**
 * The account surface of this app: several accounts at once (`AccountsRoot`, the shared
 * `MultiAccountApp` with no session required) and the header's account entry (`AccountEntry`: the router
 * bridge, the Sign in link and the account menu). The account pages are the shared `AccountPagesRoute`,
 * mounted as the `/account/*` route (`ACCOUNT_ROUTE_PATH`) in `app.tsx`. All of it is the shared kit -
 * `@eywaria/eywaria-client-solidjs` and `@eywaria-libs/ui-integrations` - wired to the faces' id and
 * tenant; none of it is a flow of its own.
 */
export { ACCOUNT_ROUTE_PATH } from './ACCOUNT_ROUTE_PATH';
export { AccountEntry } from './AccountEntry';
export { AccountsRoot } from './AccountsRoot';
export { signInHrefFrom } from './signInHrefFrom';
export { NoSecureStoreSuppliedError } from './NoSecureStoreSuppliedError';
export { secureStoreOfShell } from './secureStoreOfShell';
export { shellSessionResumption } from './shellSessionResumption';
