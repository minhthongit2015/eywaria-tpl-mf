/** A setting's value as one line of text: nothing as `-`, text as it is, anything else as JSON. */
export function formatSettingValue(value: unknown): string {
  if (value === undefined) return '-';
  return typeof value === 'string' ? value : JSON.stringify(value);
}
