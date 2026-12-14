import {
  BiRegularCog,
  BiRegularDesktop,
  BiRegularPackage,
  BiRegularPulse,
} from '@eywaria-libs/icons/bi';
import { nordicDarkTheme, nordicLightTheme } from '@eywaria-libs/design-systems/themes';
import { createAppComposite } from '@eywaria-libs/ui-prebuilt/infrastructure';
import { APP_INFO } from '@eywaria-tpl-mf/core';
import { ACCOUNT_ROUTE_PATH, AccountEntry } from './account/index';
import { useProductCommands } from './commands/useProductCommands';
import type { AppDestination } from './components/commands/AppDestination';
import { CommandPaletteButton } from './components/commands/CommandPaletteButton';
import { APP_ROUTES } from './routing/APP_ROUTES';

/** The routes with a place in the navigation, which the command palette also goes to. */
const ROUTES = [
  {
    path: APP_ROUTES.overview,
    label: 'This machine',
    shortLabel: 'Machine',
    icon: BiRegularDesktop,
    description: 'What it serves, and its link to Eywaria.',
    component: () => import('./pages/OverviewPage'),
  },
  {
    path: APP_ROUTES.activity,
    label: 'Activity',
    icon: BiRegularPulse,
    description: 'What the daemon did and saw.',
    component: () => import('./pages/ActivityPage'),
  },
  {
    path: APP_ROUTES.toolchains,
    label: 'Toolchains',
    icon: BiRegularPackage,
    description: 'What it runs things with, and installing what is missing.',
    component: () => import('./pages/ToolchainsPage'),
  },
  {
    path: APP_ROUTES.settings,
    label: 'Settings',
    icon: BiRegularCog,
    description: 'Each setting and the layer that decided it.',
    component: () => import('./pages/SettingsPage'),
  },
];

/** Every view the palette goes to: the navigation's, by their labels. */
const DESTINATIONS: readonly AppDestination[] = ROUTES.map((route) => ({
  label: route.label,
  path: route.path,
  icon: route.icon,
}));

/**
 * The application frame - bootstrap, providers, router, theme shell, responsive chrome - from the
 * shared composite; this file holds only the route table, **where an app adds a page**: a lazy
 * page module under `pages/`, its path in `APP_ROUTES`, and a row here.
 *
 * The shape is Eywaria Station's *Station Board* (its Art Bible): home is the board of what this
 * machine serves, and the machine views sit one step away - four destinations, no section heading,
 * the same four in the phone's bottom bar. The theme is the design-systems Nordic pair, low-chroma
 * so a lamp's colour is the only saturated thing on screen.
 *
 * `responsive`: a desktop window is resizable down to a phone's width, and the browser face renders
 * the same table.
 */
export const App = createAppComposite({
  layout: 'responsive',
  title: APP_INFO.name,
  brandSubtitle: 'On this machine',
  // Every destination is one level deep and the bar names the app: a trail would repeat both.
  breadcrumbs: false,
  // The board is rows read across - a name, its lamp, its switch. Past this measure a wide window
  // only moves the switch away from the name it acts on (1920: 1350 px apart at the shell's 1600).
  contentMaxWidth: '1040px',
  lightTheme: nordicLightTheme,
  darkTheme: nordicDarkTheme,
  // Every view and every act of the product, by typing part of its name (Mod+K) - beside the rail.
  persistentActions: () => {
    // The hook runs once, here: written in the prop, it ran again on every read of the prop (a
    // Solid prop is a getter), and each run asked the daemon for the kinds anew (measured 2026-11-18).
    const commands = useProductCommands();
    return <CommandPaletteButton destinations={DESTINATIONS} commands={commands} />;
  },
  // The shared account pages (sign-in, register, forgot and reset password, verify email, confirm
  // email change, profile, provider return): no label and not in ROUTES, so a route and not a
  // destination - the navigation and the command palette never list it.
  routes: [
    ...ROUTES,
    {
      path: ACCOUNT_ROUTE_PATH,
      component: () =>
        import('@eywaria-libs/ui-integrations/account-menu').then((kit) => ({
          default: kit.AccountPagesRoute,
        })),
    },
  ],
  // Read when the shell renders, inside the accounts provider and the router: an element written here
  // would be created at import, before either exists.
  get userMenu() {
    return <AccountEntry />;
  },
  bottomNavigationIds: [
    APP_ROUTES.overview,
    APP_ROUTES.activity,
    APP_ROUTES.toolchains,
    APP_ROUTES.settings,
  ],
  notFound: () => import('./pages/NotFoundPage'),
});
