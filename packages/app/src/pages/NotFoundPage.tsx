import type { Component } from 'solid-js';
import { BiRegularArrowBack, BiRegularDesktop } from '@eywaria-libs/icons/bi';
import { ErrorPage } from '@eywaria-libs/ui-prebuilt/templates/site';
import { APP_ROUTES } from '../routing/APP_ROUTES';

/**
 * Any path the route table does not match is answered, not rendered as an empty frame. The ways
 * out are named as the app names them - home is *This machine*, as in the navigation - in sentence
 * case like every other action here; the template's stock "Go Home" / "Go Back" named neither.
 */
const NotFoundPage: Component = () => (
  <ErrorPage
    code={404}
    actions={[
      {
        label: 'This machine',
        variant: 'contained',
        startIcon: <BiRegularDesktop />,
        href: APP_ROUTES.overview,
      },
      {
        label: 'Go back',
        variant: 'outlined',
        startIcon: <BiRegularArrowBack />,
        onClick: () => window.history.back(),
      },
    ]}
  />
);

export default NotFoundPage;
