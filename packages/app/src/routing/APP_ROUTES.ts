/** Every address the app answers, named once: the route table and every link read from here. */
export const APP_ROUTES = Object.freeze({
  overview: '/',
  activity: '/activity',
  settings: '/settings',
  toolchains: '/toolchains',
});

export type AppRoutePath = (typeof APP_ROUTES)[keyof typeof APP_ROUTES];
