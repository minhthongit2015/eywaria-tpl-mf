import { defineEywarianViteConfig } from '@eywaria-libs/eywarian-vite';
import { mergeConfig, type UserConfig } from 'vite';

/**
 * The webview build of the desktop face.
 *
 * 4461: the second port of the template's block (`ports.json`), beside the daemon's 4460 and the
 * browser face's 4463. It is also `build.devUrl` and in the development CSP of
 * src-tauri/tauri.conf.json - change all three together. `base: './'` because the window loads
 * the bundle from the app's own origin, where `/assets/...` resolves to nothing.
 */
const shared = defineEywarianViteConfig({
  base: './',
  port: 4461,
  open: false,
});

/** What only a Tauri webview needs; see the tauri-app template for the reason behind each. */
const tauriSpecific: UserConfig = {
  clearScreen: false,
  envPrefix: ['VITE_', 'TAURI_ENV_'],
  server: { watch: { ignored: ['**/src-tauri/**'] } },
  build: {
    // WKWebView's floor is Safari 15, not the oldest macOS Tauri runs on: this bundle carries
    // Eywaria's transport, whose message protection counts a 96-bit nonce in BigInt and writes it
    // with `DataView.setBigUint64` (Safari 15). Below that it cannot run at all, and a lower target
    // only made the build report BigInt literals it cannot lower (TOLERATED_TRANSFORM).
    target: process.env['TAURI_ENV_PLATFORM'] === 'windows' ? 'chrome105' : 'safari15',
    modulePreload: { polyfill: false },
  },
};

export default mergeConfig(shared, tauriSpecific);
