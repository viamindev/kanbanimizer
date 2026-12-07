const rules = new Intl.PluralRules('ru');

/** plural(3, ['доска', 'доски', 'досок']) → «3 доски» */
export function plural(count: number, [one, few, many]: [string, string, string]) {
  const rule = rules.select(count);
  return `${count} ${rule === 'one' ? one : rule === 'few' ? few : many}`;
}
