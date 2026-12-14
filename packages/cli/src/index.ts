/**
 * The CLI as a library - for the test package and for an app that embeds its commands. The
 * program itself is `main.ts`, which applies the launch rule and runs `createEywariaTplMfCli()`.
 */
export type { CliServices } from './CliServices';
export * from './commands/index';
export { createEywariaTplMfCli } from './createEywariaTplMfCli';
export * from './daemon/index';
export * from './exit/index';
export * from './settings/index';
export * from './view/index';
