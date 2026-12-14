const LAYER_NAMES: Readonly<Record<string, string>> = {
  defaults: 'Default',
  user: 'Your settings',
  workspace: 'This workspace',
  env: 'Environment',
  flags: 'Command line',
};

/** A settings layer's id in a person's words: `user` → "Your settings". */
export function describeLayer(layer: string | undefined): string {
  return LAYER_NAMES[layer ?? 'defaults'] ?? layer ?? 'Default';
}
