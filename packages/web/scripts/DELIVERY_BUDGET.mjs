/**
 * What the browser face may cost to deliver, in bytes of the built output - gzip unless the name
 * says raw. Each figure, its baseline and its reason are in the package README (§ Delivery
 * budget); `check-budget.mjs` fails the build gate when one is exceeded. Raising a figure is a
 * decision written there with its reason, never an edit made to get a build through.
 *
 * Three of the figures carry the account surface every app has (the several-accounts provider, the
 * Eywaria client, the account menu and the shared account pages, which share the kit module of the mount
 * and so load with the entry): a provisional allowance of +150 kB gzip and +560 kB raw on the entry,
 * written in the README beside the table and replaced by the first build's measured figures.
 */
export const DELIVERY_BUDGET = {
  /** The first screen a glance lands on: the document, the entry and everything Home loads. */
  homeFirstLoadGzip: 350_000,
  /** The entry chunk and its static imports: what every route pays before its own code. */
  entryGzip: 330_000,
  /** The same, minified but not compressed: what a phone parses and compiles. */
  entryRaw: 1_200_000,
  /** Any one route's own code beyond the entry, Home included. */
  routeGzip: 40_000,
  /** Every JavaScript file the build emits. */
  allJsGzip: 400_000,
  /** Every stylesheet the build emits (styles are in JavaScript today, so none). */
  allCssGzip: 10_000,
};
