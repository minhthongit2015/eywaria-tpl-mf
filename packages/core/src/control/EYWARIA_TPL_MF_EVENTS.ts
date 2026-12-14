/** The events a daemon's control object announces on itself. */
export const EYWARIA_TPL_MF_EVENTS = Object.freeze({
  /** Anything a face shows changed; the listener gets the whole new state. */
  CHANGED: 'changed',
} as const);
