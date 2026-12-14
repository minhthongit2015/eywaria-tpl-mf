# @eywaria-tpl-mf/web

The browser face: the document the app serves, its Vite build, and the browser host. The pages
themselves are `@eywaria-tpl-mf/app`'s; this package only delivers them.

```sh
pnpm --filter @eywaria-tpl-mf/web build          # dist/
pnpm --filter @eywaria-tpl-mf/web check:budget   # fails when dist/ costs more than its budget
```

From the repository root, `pnpm build:web` (and so `pnpm build`) runs both, so a build over budget
fails.

## Delivery budget

What the page may cost to deliver, checked on every build by `scripts/check-budget.mjs` against
`scripts/DELIVERY_BUDGET.mjs`; gzip unless a figure says raw. The numbers came with the template
from Eywaria Station, whose README gives the reasoning, and they are a ceiling, not a target:
200 kB gzip is the outer limit for what one route's first load may weigh, split as 180 kB for the
entry and 20 kB for any route's own code, with 640 kB of raw entry (what a mid-range phone parses
in about 0.65 s), 215 kB for every JavaScript file the build emits, and 10 kB of stylesheets.

**Set them for this app before the first screen is designed**: name the read the face exists for,
the device and the network it happens on, and how long it lasts, and write each figure here with
its reason and its measured baseline. A budget with no reason is only a record of the current build.

| Figure | Baseline | Budget | Why this number |
| --- | --- | --- | --- |
| Home first load: document, entry, Home's code | not measured | 350 kB | the outer limit of a route plus the account surface |
| Entry and its static imports | not measured | 330 kB | 180 for the face + 150 for the account surface |
| Entry, raw | not measured | 1200 kB | 640 for the face + 560 for the account surface |
| Any route's own code, beyond the entry | not measured | 40 kB | 20 for a page + 20 for the shared account pages |
| All JavaScript the build emits | not measured | 400 kB | the entry's budget plus every route, with headroom |
| All stylesheets | not measured | 10 kB | styles live in JavaScript; a stylesheet is a shift |

**The account surface is in every figure.** Every app has several accounts, the shared account pages and the account menu (§ Accounts of the project README): the provider, the Eywaria client, the menu and, because `AccountPagesRoute` is in the same kit module as `MultiAccountApp`, the account pages load with the entry. The figures above are the face's own (Eywaria Station's) plus a provisional allowance for that surface - +150 kB gzip and +560 kB raw on the entry - which nobody has measured yet. Replace it with the measured cost, as with every other row.

Not measured: the template is not installed, so it cannot be built in place. The first build of an
app made from it gives the baseline, and `check:budget` prints it.

**Changing a budget** is a decision: change `scripts/DELIVERY_BUDGET.mjs` and this table together,
with the reason, in the same change as the code that needed it.
