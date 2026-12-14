// The narrow subpath, not the package root: the root index reaches the agent and tool runtimes,
// which drag the MCP SDK and its Node-only dependencies into a browser bundle that never runs a
// line of them - and the build then fails on `child_process`, pointing at somebody else's package.
import { defineEywarian } from '@eywaria/eywarian-core/define';
import { FACE_INFO } from '@eywaria-tpl-mf/core';

/**
 * The faces as an Eywarian: the one definition the page's accounts mount registers into each
 * signed-in account's client (`MultiAccountApp`), browser-safe by construction.
 *
 * It is not the daemon's (`createEywariaTplMfEywarianDef`, a standalone eywarian that registers over
 * the daemon's own connection) and it publishes no operations: the product's API is the daemon's,
 * reached through the control endpoint. What this definition is for is the identity - `clientId` of
 * the account pages, the storage namespace of the several accounts, the id in the registration
 * manifest's `app` entry whose origins the mailed links return to. It is read from `FACE_INFO`
 * rather than re-typed, because the scaffolder rewrites that literal and a second copy is a second
 * thing to rewrite correctly.
 */
export const eywariaTplMfFaceEywarianDef = defineEywarian({
  id: FACE_INFO.id,
  info: {
    name: FACE_INFO.name,
    description: FACE_INFO.description,
  },
  privateFields: {},
});
