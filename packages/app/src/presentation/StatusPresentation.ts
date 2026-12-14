import type { StatusMarkTone } from '@eywaria-libs/ui-library';

/** How a status reads on screen: the mark's tone and its words. */
export interface StatusPresentation {
  readonly tone: StatusMarkTone;
  readonly label: string;
}
