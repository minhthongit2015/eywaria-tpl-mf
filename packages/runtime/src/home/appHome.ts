import { resolveAppHome, type AppHome } from '@eywaria-libs/app-platform/home';
import { APP_INFO } from '@eywaria-tpl-mf/core';

/**
 * This app's folder in the user profile, `~/.eywaria/<app-id>/` (`EYWARIA_HOME` relocates it; tests
 * set it to a temporary folder). The daemon's record, the person's settings and the toolchains it
 * installs all live here. The contract is the container's `technical-docs/app-platform.md`; the
 * desktop shell's `app_home.rs` implements the same layout in Rust.
 *
 * In `runtime` rather than `core`, where the other templates keep it: `core` here is also read by
 * the browser and the desktop webview, and resolving a home needs Node.
 */
export function appHome(): AppHome {
  return resolveAppHome(APP_INFO.id);
}
