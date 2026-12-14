/**
 * Where a settings layer is, as a person reads it inside a sentence: which of their settings and
 * the file that holds them, or the environment, or the command line. A sentence that says "another
 * layer decides" without naming the file is one a person cannot act on. One rule for every face
 * and for the daemon's refusals, so a place is named the same wherever it is read.
 */
export function describeSettingsPlace(place: {
  readonly layer: string;
  readonly source: string;
}): string {
  switch (place.layer) {
    case 'user':
      return `your settings (${place.source})`;
    case 'workspace':
      return `this workspace's settings (${place.source})`;
    case 'env':
      return 'the environment (EYWARIA_TPL_MF__ variables)';
    case 'flags':
      return 'the command line the daemon was started with';
    default:
      return `the ${place.layer} layer (${place.source})`;
  }
}
