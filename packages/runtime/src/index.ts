/**
 * The daemon, as the CLI starts it and a test drives it: `startEywariaTplMf` is the composition
 * root; `composeDaemonServices` is where an app adds what its daemon does; `EYWARIA_TPL_MF_SETTINGS`
 * and `EYWARIA_TPL_MF_TOOLCHAINS` are where it declares what it can be told and what it runs with.
 */
export * from './control/index';
export * from './daemon/index';
export * from './eywaria/index';
export * from './home/index';
export * from './settings/index';
export * from './toolchains/index';
export * from './web/index';
