/** The choices of a switch or a list: each value with its name. */
export const named = <T extends string>(values: readonly T[], names: Record<T, string>): { value: T; label: string }[] =>
  values.map((value) => ({ value, label: names[value] }));
