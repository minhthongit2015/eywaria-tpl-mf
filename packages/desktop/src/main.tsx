import { mountApp } from '@eywaria-tpl-mf/app';
import { desktopAppHost } from './desktopAppHost';

/** The desktop delivery, in full: the same product, reaching the daemon through the Rust shell. */
mountApp(desktopAppHost);
