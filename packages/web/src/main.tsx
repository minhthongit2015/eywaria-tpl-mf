import { mountApp } from '@eywaria-tpl-mf/app';
import { webAppHost } from './webAppHost';

/** The browser delivery, in full: the same product, reaching the daemon the browser's way. */
mountApp(webAppHost);
