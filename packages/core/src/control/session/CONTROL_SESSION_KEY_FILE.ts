/**
 * The file in the app's home that holds the key browser sessions are signed with: made on the first
 * start, owner-only, so a page stays signed in across restarts of the daemon. Deleting it signs every
 * browser out. The web face's development server signs a page's session with it too.
 */
export const CONTROL_SESSION_KEY_FILE = 'control-session.key';
