# eywaria-tpl-mf

A program that runs on a person's own machine: **one daemon** that owns the state, connected to
Eywaria as its own standalone eywarian, and **three faces** that are only its clients - a desktop
window (the default), a CLI, and a browser view the daemon serves itself.

```
                    ┌──────────────── daemon (Node, packages/runtime) ────────────────┐
 desktop window ──┐ │ settings (app-platform layers) · toolchains (provisioned)       │
 (Tauri, token)   │ │ Eywaria connection (standalone eywarian) · activity             │
 CLI ─────────────┼─┤ state store ──changed──▶ control (EywariaTplMfControl)           │
 (token)          │ │ one HTTP server on 127.0.0.1:4460                               │
 browser ─────────┘ │   /control  LiteRPC over WebSocket (token, or session cookie)   │
 (ticket → cookie)  │   /session  one-time ticket → HttpOnly cookie                   │
                    │   /         the built web face                                  │
                    └─────────────────────────────────────────────────────────────────┘
```

## When to choose it

| Choose | When |
| --- | --- |
| `default` (this one) | the app must keep working between uses - stay connected to Eywaria, run scheduled or long jobs, be reachable by the ecosystem at any time - or several faces must see one live state at once. Its daemon is found through `daemon.json` and can be registered as an operating-system service |
| [`in-process`](../in-process/README.md) | the app does its work while a person uses it. Each face holds the runtime in its own process and nothing outlives it: no daemon to find, stop or register, and a crashed face leaves nothing behind. The two share the `core` contract, the pages and the declarations, so moving between them is mostly renaming |

## The faces

| Face | How it starts | How it reaches the daemon |
| --- | --- | --- |
| Desktop | the app with no flag (double-click, dock) | the Rust shell reads `~/.eywaria/<app-id>/daemon.json`, starts the daemon when none answers, and hands the webview its URL and token |
| CLI | `app --cli <command>`, or `pnpm cli <command>` in development | the token from `daemon.json`; commands that need a daemon start one (`start --detach` underneath) |
| Browser | `app --web` (= `open`), `start --view browser` | a one-time link `http://127.0.0.1:4460/#ticket=...`; the page redeems the ticket for an HttpOnly cookie and drops it from the address bar; the daemon signs that cookie with a key it keeps in its home (`control-session.key`), so it holds across a restart of the daemon, and the page reconnects when it is shown or focused again (or with Retry) |

The rule "no flag → window, `--cli`/`--web` first → that face with the rest" is app-platform's
`launch` (`resolveLaunch`); the shell implements it in `src-tauri/src/launch.rs` and hands
`--cli`/`--web` to the Node program unchanged, inheriting the terminal, with no window.

### CLI

```sh
pnpm cli                       # a terminal: the interactive shell
pnpm cli start                 # the daemon here, its state redrawn in place on every change
pnpm cli start --detach        # in the background; output in ~/.eywaria/<app-id>/logs/daemon.log
pnpm cli start --view browser  # and print a one-time link to the web face
pnpm cli status [--json] [--watch]   # exit 3 when no daemon runs
pnpm cli settings explain|get|set|unset [--layer user|workspace]
pnpm cli toolchains list|ensure <id>
pnpm cli open                  # print a one-time link
pnpm cli stop
pnpm cli service install|uninstall|start|stop|restart|status   # kept alive by the operating system
```

Scripted use is non-interactive: `--json` puts the result on stdout, `--no-input` never prompts,
and nothing prompts without a terminal.

| Exit | Means |
| --- | --- |
| 0 | done |
| 1 | a fault - a bug, or a failure nobody named; reported with its stack |
| 2 | the command line was wrong |
| 3 | `status`: no daemon runs |
| 4 | the daemon refused: its sentence on stderr (`{ error, exitCode }` under `--json`), never a stack |
| 5 | `service`: the system's service manager refused, or the service is not installed |

A refusal is recognised in one place for every command: the daemon throws `EywariaTplMfFailure`
with a code, and the CLI declares `daemonRefusalAsCliError` as cli-kit's `expectedError`, so a
command that opens its own connection (`toolchains ensure` follows progress events) answers a
refusal exactly as one that goes through `withDaemon` does. A secret a command needs is never an
argument - shell history, process listings and anything logging the command line keep those -
but asked for hidden at a terminal, or piped in (`readPipedInput` of cli-kit).

## Running as a service

`service install` registers the daemon with the operating system, so it starts when the person logs
in and comes back after a crash - without a terminal open or the window running:

| Platform | Registered as | Definition |
| --- | --- | --- |
| macOS | a LaunchAgent (launchd) | `~/Library/LaunchAgents/ai.eywaria.<app-id>.plist` |
| Linux | a systemd user unit | `~/.config/systemd/user/eywaria-<app-id>.service` |
| Windows | a logon task (Task Scheduler) | task `Eywaria\<app-id>` |

```sh
node packages/cli/dist/cli.js service install      # registers it, starts it now
node packages/cli/dist/cli.js service status       # exit 3 unless it runs
node packages/cli/dist/cli.js service stop         # ends it; it returns at the next login
node packages/cli/dist/cli.js service uninstall
```

It is app-platform's `service` module (`createAppService`), which the command only presents. What the
person should know, and the code already does:

- **It runs a build.** The service keeps the arguments it was installed with, so `install` from
  source (`pnpm cli`) is refused: `pnpm build`, then run `dist/cli.js`. A release's desktop shell runs
  the same `cli.js` with `--cli service install`.
- **The app's own `stop` still stops it.** `stop` makes the daemon exit cleanly, and a clean exit is
  not restarted; a crash is. `service stop` ends it without un-registering it.
- **Two daemons never run at once** (`claimDaemon`), so `install` while one runs registers for the
  next login instead of starting a second, and `service start` refuses until it is stopped.
- **The log** is `~/.eywaria/<app-id>/logs/service.log`; `PATH` is the installing terminal's and
  `EYWARIA_HOME` is pinned to the home the service was installed for, so it reads the same home as
  the commands.
- **Linux runs it while the person is logged in**; `loginctl enable-linger` keeps it across logouts.

## Distributions

The desktop installer needs a desktop: on Linux it needs WebKitGTK and the GUI libraries behind it.
A server or a CI box runs the same daemon and CLI from a CLI distribution instead. Both kinds below
hold the one program, `dist/cli.js`, with the web face beside it in `web/`, so `start --view browser`
serves the web face from any of them.

| Artefact (`packages/cli/release/`) | For | Install |
| --- | --- | --- |
| `<app-id>-<version>.tgz` | a machine with Node 22.12 or later | `npm install --global ./<app-id>-<version>.tgz` (or the registry name, once published) |
| `<app-id>-<version>-<platform>-<arch>.tar.gz` (`.zip`) | any machine, Node or not | `tar -xzf <file> -C ~/.local/share && ln -s ~/.local/share/<app-id>/bin/<app-id> ~/.local/bin/` |
| the desktop bundle (`pnpm build:desktop`) | a person at a desktop | the installer for that system |

```sh
pnpm build:cli-dist                                  # npm package + this machine's archive
pnpm build:cli-dist --target linux-x64 --target linux-arm64
pnpm build:cli-dist --all-targets                    # linux x64/arm64, darwin arm64/x64, win32 x64

<app-id> start --view browser --host 0.0.0.0 --expose   # headless, the web face on the network
<app-id> service install                                 # from login, kept alive by the system
```

Each archive holds one folder, `<app-id>/`, with `bin/<app-id>` (`<app-id>.cmd` on Windows),
`runtime/node` and Node's licence, and the program. The Node in it is the one app-platform's toolchain
provisioner installs for that machine: the publisher's build, checked against `SHASUMS256.txt`, and
cached in `~/.eywaria/<app-id>/toolchains/node/<platform>-<arch>/`. Packing is app-platform's
`distribution` (`packNodeProgram`); `packages/cli/scripts/pack-dist.mjs` only names the files.

Why these two, measured on Eywaria Station:

| Need | npm package | archive with Node | not built |
| --- | --- | --- | --- |
| what the machine needs | Node 22.12+ | nothing | a Node single executable reads its files from inside itself, so serving the web face and `daemonProgram`'s second start would both need new code, and on macOS it must be signed again after the program is injected |
| size | 7.7 MB packed, 37 MB installed | 46-51 MB packed, 154 MB unpacked (Node is 117-121 MB of it) | a container image adds a base system and needs Docker, and its supervisor replaces `service` |
| upgrade | `npm install --global` again | unpack over the same folder, then `service restart` | |
| a registered service | runs the Node that installed it: moving Node (nvm) breaks it | runs `runtime/node`, which moves with the folder | |

**Upgrading keeps the path.** A service keeps the program it was installed with
(`<folder>/runtime/node <folder>/cli.js start --view none`), and the folder has no version in its
name, so unpacking a newer archive over it upgrades the service as well: `stop` (or `service stop`),
unpack, `service start`.

## Settings

Declared once in `packages/runtime/src/settings/EYWARIA_TPL_MF_SETTINGS.ts`, read through
app-platform's layers, lowest first:

| Layer | Where |
| --- | --- |
| `defaults` | the declaration |
| `user` | `~/.eywaria/<app-id>/config.json` |
| `workspace` | `<folder the daemon was started in>/.eywaria/<app-id>.json`, committed and shared |
| `env` | `<APP_ID>__CONTROL__PORT=4470`: the app id in capitals, `-` as `_` |
| `flags` | `start --port 4470` |

`settings explain` and the Settings page show every value with the layer that decided it. A change
made through a face goes through the running daemon (so every face sees it at once); with no daemon
running, the CLI writes the file directly. A hand edit of either file is picked up by the daemon.

Every `settings` command takes a key inside a `record` or `json` setting as well as a declared
setting (`settings set <record>.<entry>.enabled false`), and speaks about that key, never the value
around it: `set` and `unset` say what they wrote or removed, in which file, and what the key
resolves to now and which layer decides it (core's `settingViewAt`, with the merge rules: in a
record the highest layer that said something about the key decides it, and a `null` on the way to
it removes it).

## Toolchains

Declared in `packages/runtime/src/toolchains/EYWARIA_TPL_MF_TOOLCHAINS.ts` (Node to start with). The
machine's copy is used when it is good enough; otherwise app-platform's provisioner installs the
publisher's build, verified, into `~/.eywaria/<app-id>/toolchains/` on first use. Every step it
announces becomes the toolchain's state, so the Toolchains page and the CLI's live view show an
install as it happens.

## The control endpoint

`EywariaTplMfControl` (`packages/core/src/control/`) is the one contract every face calls; its
`changed` event carries the whole new `DaemonState` on every change - no face asks on a timer.
It travels over `@eywaria/control-endpoint`: LiteRPC on a WebSocket at `/control`, admitting a
client that presents the token from `daemon.json` (readable by its owner only) or a page holding a
session cookie this daemon set from its own origin. The daemon listens on loopback; `start --host
0.0.0.0 --expose` listens beyond it and still requires the token or the cookie - the socket is not
encrypted, so expose it only on a network you trust.

## Eywaria

The daemon registers as a **standalone** eywarian (`eywaria.registration.json`), signing in with its
own key from `~/.eywaria/<app-id>/keys/` or `EYWARIA_API_KEY`. Its connection is the daemon's alone:
nothing in a face touches it. The faces are a second eywarian, an **app** one (`<app-id>-face` in the
manifest, `FACE_INFO` in core), which signs a _person_ in with an account - see Accounts below.
`eywaria.connect` (a setting) turns the daemon's connection off; it does not affect the faces' accounts.

## Accounts

Several accounts can be signed in at once, in the desktop window and in the browser tab alike, through
the one shared implementation: the sign-in, register, forgot and reset password, verify email, confirm
email change, profile and provider-return pages are the account kit's (`@eywaria-libs/ui-integrations`),
never a flow of this template's own. The decisions, each with its reason:

| Decision | Why |
| --- | --- |
| The faces are their own **app** eywarian (`FACE_INFO.id`), registered beside the daemon's standalone one | The daemon signs in with a key of its own and must keep doing so; an app signs a person in and holds no key. One id cannot be both, and the account pages need an Eywaria client of their own in the page (`clientId`, the origins mailed links return to) |
| The wiring is once, in `packages/app` (`src/account/`), so both faces get it | The window and the browser run the same pages; `mount.tsx` mounts `AccountsRoot`, `app.tsx` routes `/account/*` and puts `AccountEntry` in the header |
| Accounts are `optional` (`account-access.json`, basis `local-only`): a link, never a gate | Every page is drawn from the daemon, so the app is fully usable with no account and no Eywaria server. A signed-out visitor sees **Sign in**, an account holder the account menu (Profile, Sign out, Add account, Switch), and no page ever waits for either |
| The browser host is `app/src/account/loadBrowserClientHost.ts`, not `packages/client` | `client` is the daemon's Node connection (its index reaches `@eywaria/eywaria-client/node`), which a page cannot import |
| The definition is `eywarian/src/face`, reached as `@eywaria-tpl-mf/eywarian/face` | The package root reaches the agent and tool runtimes and is the daemon's; a page imports only this browser-safe subpath. It publishes no operations - the product's API is the daemon's, over the control endpoint |
| `clientId` and the storage namespace are `FACE_INFO.id`, the manifest's `eywarianId` | Mailed links return to the origins the manifest lists for that id; local storage is shared by every page of an origin, so the namespace is the app's own |
| The daemon's static server needs no change for `/account/*` | It answers any path that names no file with `index.html` (`serveStaticFile` of `@eywaria/control-endpoint`), so a mailed link and a reload land on the app; under Vite the dev server does the same. `startEywariaTplMf.accountRoute.test.ts` holds it |
| The Tauri CSP's `connect-src` adds `http://localhost:*`, `http://127.0.0.1:*`, `https:` and `wss:` | The window's page dials the Eywaria server (its session route over http(s), its socket over ws(s)); it only reached the daemon's loopback socket before |
| The daemon keeps no table of people | Per-person data a daemon later holds is keyed by the Eywaria principal id the server attached to the call (`currentCaller()`), never by an email or an id the client sent; every security step (hashing, tokens, mail, provider exchanges) is the server's, the page holds none |

**Origins.** `eywaria.registration.json` lists 4460 (the daemon, which serves the built face), 4463 (the browser face under Vite) and 4461 (the desktop webview under Vite), on `localhost` and `127.0.0.1`, plus the
window's own (`tauri://localhost`, `http://tauri.localhost` on Windows). The window's origin is never
accepted as a mail-link return origin (only https, or http on a loopback host, is), so a person signs
in with a password in the window, and the three mail-link pages (verify email, reset password,
confirm email change) complete in the browser face. A `--port` other than 4460 is an origin to add.

**Which server the page dials.** Under a development server it is the local Eywaria server
(`ws://localhost:4000/ws`). A **production** build of the web face is served by the daemon, not by an
Eywaria server, so nothing derives the endpoint from the page: build it with
`VITE_EYWARIA_SERVER_WEB_SOCKET_URL=wss://<your server>/ws` (see `.env.example`). Set it for every production build of the web face and of the
window, in `packages/web/.env` and `packages/desktop/.env`; it is a build-time value, read by Vite and not by the app's own settings.

**Who can register: `"users": "owner-reach"`.** The manifest entry admits only the accounts its owner can reach: a person who registers on their own is refused at sign-in, and the sign-in and register pages ask the server whether registration is open for this app's `clientId`, so they show no Register link and the register form says it is closed. That is the right start for an app still being built, and nobody can sign up to it by accident. To let anyone create an account, set `"users": "any"` on the entry and run the `apply` above; the Register link, the form and the social "create account" buttons then appear with no change to the code.

**Staying signed in (session resumption).** The Tauri webview is cross-site to the Eywaria server, which neither stores nor sends the `SameSite=Strict` session cookie there, so without help a relaunch signs the person out. The accounts mount is given `sessionResumption={shellSessionResumption()}` (`AccountsRoot`): inside the Tauri webview (`tauri://localhost`, `http://tauri.localhost`, all in `origins` of `eywaria.registration.json`) it is the shell's store, in a browser tab it is nothing and the cookie applies. The credential is a bearer secret good for days, so it belongs in the OS keychain (a keyring or Stronghold plugin), never `localStorage`; this template declares no keyring or Stronghold plugin (it needs its native side registered, which the template check builds neither of), so `account/secureStoreOfShell.ts` is the one seam to fill and, until it is, it keeps nothing and throws the typed `NoSecureStoreSuppliedError` - which stops the sign-in flow before the server issues a credential nobody could keep, and leaves the app exactly as it was: the person signs in again at each start. `account-access.json` records the store as `unsupplied-secure-store` with that reason; change it to the real one when you fill the seam. The seam also holds the install's device id (`readDeviceId` / `writeDeviceId`, kept apart from the credential so a sign-out leaves it): the server issues a credential only to the device the sign-in named, so a store filled in without them makes every start a new device. The model and the per-shell table: `eywaria/technical-docs/architecture/session-resumption-for-native-shells.md`.

## Where to add things

| To add | Do this |
| --- | --- |
| a capability every face can call | a method on `EywariaTplMfControl` (core), its implementation in `createEywariaTplMfControl` (runtime), a command, and a page where a person needs it |
| something the daemon runs | a `DaemonService` in `runtime/src/daemon/composeDaemonServices.ts`; it writes what it does to the state store |
| a setting | one line in `EYWARIA_TPL_MF_SETTINGS`; the CLI and the Settings page list it |
| a toolchain | a `ToolchainSpec` in `EYWARIA_TPL_MF_TOOLCHAINS` |
| a CLI command | a `CommandSpec` file under `cli/src/commands/`, listed in `EYWARIA_TPL_MF_COMMANDS` |
| a page | a module under `app/src/pages/`, its path in `APP_ROUTES`, a row in `app.tsx` |
| what the daemon serves, on home | `app/src/overview/ProductBoard.tsx`: drawn between the link to Eywaria and the machine strip; empty until the app fills it |

## Packages

| Package | Owns |
| --- | --- |
| `core` | the domain with no I/O: `DaemonState`, `EywariaTplMfControl`, the state store, `APP_INFO` - read by the daemon and by the webviews |
| `runtime` | the daemon: settings, toolchains, the Eywaria connection, the control endpoint, `daemon.json` |
| `cli` | the CLI face, and the one bundled program (`dist/cli.js`) a release runs for both CLI and daemon |
| `app` | the pages both the window and the browser show, behind the `AppHost` port, and the faces' account surface (`src/account/`) |
| `web` | the browser delivery the daemon serves |
| `desktop` | the Tauri shell and its webview delivery |
| `eywarian`, `client` | the daemon's Eywaria entity and its Node connection, as in every template; `eywarian/face` is the faces' browser-safe one |
| `test` | every test |

## Development

Ports (`ports.json` at the container root): 4460 daemon, 4461 desktop Vite, 4462 inspector,
4463 web Vite. A port lives in `EYWARIA_TPL_MF_SETTINGS` (4460), `packages/web/vite.config.ts`
(4463, and its proxy to 4460), `packages/cli/package.json` (`--allow-origin`, inspector),
`packages/desktop/vite.config.ts` and `src-tauri/tauri.conf.json` (4461).

```sh
pnpm dev            # the daemon, restarted on change, admitting the web Vite origin
pnpm dev:web        # the web face with hot reload on 4463 - open http://localhost:4463/ directly
pnpm dev:desktop    # the Tauri window over 4461 (needs Rust: pnpm setup:rust)
pnpm build          # web face (fails over its delivery budget: packages/web/README.md) + dist/cli.js
pnpm build:desktop  # + the Node sidecar (packages/desktop/scripts/fetch-node-sidecar.mjs) + tauri build
pnpm build:cli-dist # + the CLI distributions (packages/cli/scripts/pack-dist.mjs): see Distributions
pnpm test | typecheck | lint | format:check
```

A release bundles Node as a Tauri `externalBin` sidecar and `cli.js` plus the web face as
resources (`src-tauri/tauri.bundle.conf.json`, merged only by `bundle`, so `cargo check` needs no
sidecar). A debug build of the shell uses the `node` on PATH and `packages/cli/dist/cli.js`.

### Starting each mode to try it

Start the scripts from devhub - its panel, or `devhub up <this package> <script>`, or with `pnpm <script>` in this folder:

| Mode | Start | Then |
| --- | --- | --- |
| Browser, hot reload | `dev` (the daemon, 4460) and `dev:web` (4463), either order | open http://localhost:4463/ any way - devhub's open button, a bookmark, a reload in a new tab. The dev server opens the page's session itself, signed with the daemon's key (`~/.eywaria/<app-id>/control-session.key`), so no ticket is involved; a page opened before `dev` is up connects when you return to it, and one left open across a restart of `dev` does the same |
| Browser, as shipped | `build:web`, then `dev` | `pnpm cli open` prints a one-time link to 4460: the daemon serves `packages/web/dist`, and that page, like a release's, refuses a visit with no ticket or cookie |
| CLI | `dev` | `pnpm cli status`, `pnpm cli settings explain`, ... against the running daemon; with none running, a command that needs one starts it |
| Desktop | `dev:desktop` (Rust first: `pnpm setup:rust`) | the Tauri window over 4461; it finds the daemon `dev` runs, or starts one |

The session route the dev server adds (`POST /session/development`, from `@eywaria/control-endpoint/vite`)
answers only a page it served on localhost or 127.0.0.1, and exists only under `vite serve`. If
the page says the daemon does not admit it, the daemon was started some other way than `dev`
(`start`, a release) and does not allow the dev server's origin: stop it and start `dev`.
