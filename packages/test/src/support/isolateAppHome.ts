import { temporaryAppHomePath } from '@eywaria-libs/app-platform/testing';

/**
 * Gives this suite's process a home of its own. Suites run in parallel processes, and a daemon one
 * suite starts claims `daemon.json` in the home; a second suite sharing that home would find it
 * running - so every suite that starts a daemon or asks whether one runs calls this first.
 */
export function isolateAppHome(label: string): string {
  const home = temporaryAppHomePath(label);
  process.env['EYWARIA_HOME'] = home;
  return home;
}
