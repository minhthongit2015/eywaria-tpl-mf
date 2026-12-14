/**
 * What the faces are called to Eywaria: the browser page and the desktop window, which are one
 * surface (`packages/app`) in two shells.
 *
 * `APP_INFO.id` is the daemon: a standalone eywarian that signs in with a key of its own. The faces
 * hold no key; a person signs in to them with an account, and the account pages and the several
 * accounts of one browser need an Eywaria client of their own in the page. That client is this
 * eywarian, registered as an `app` in `eywaria.registration.json`, so the daemon's connection stays
 * as it was. The scaffolder rewrites the id with the manifest's.
 */
export const FACE_INFO = Object.freeze({
  id: 'eywaria-tpl-mf-console',
  name: 'Multi-face app faces',
  description:
    'The desktop window and the browser view of the app, signed in with a person’s account.',
});
