#!/usr/bin/env node
import { LAUNCH_FACES, resolveLaunch } from '@eywaria-libs/app-platform/launch';
import { createEywariaTplMfCli } from './createEywariaTplMfCli';

/*
  The one executable rule (app-platform `launch`): the desktop shell hands `--cli ...` and
  `--web ...` to this program unchanged. `--cli` is the CLI given the rest; `--web` is the web face,
  which here is `open` - start the daemon if needed and print the link. With no face flag this
  program is the CLI, since the window is the shell's to open.
*/
const launch = resolveLaunch(process.argv.slice(2), {
  faces: [LAUNCH_FACES.CLI, LAUNCH_FACES.WEB],
  defaultFace: LAUNCH_FACES.CLI,
});
const args = launch.face === LAUNCH_FACES.WEB ? ['open', ...launch.args] : [...launch.args];

process.exitCode = await createEywariaTplMfCli().run(args);
