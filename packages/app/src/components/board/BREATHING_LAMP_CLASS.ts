import { css, keyframes } from '@eywaria-libs/ui-library';

const breathe = keyframes({
  '0%, 100%': { opacity: 1 },
  '50%': { opacity: 0.45 },
});

/**
 * The Art Bible's one surface motion: a lamp breathes while the thing it stands for is between
 * steps (a `StatusMark` glyph, passed as `classes.glyph`). Only the glyph moves, never the word, so
 * the state stays readable; under reduced motion it stands still.
 */
export const BREATHING_LAMP_CLASS = css({
  '@media (prefers-reduced-motion: no-preference)': {
    animation: `${breathe} 1.6s ease-in-out infinite`,
  },
});
