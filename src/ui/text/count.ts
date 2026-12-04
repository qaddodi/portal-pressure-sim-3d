// A number with its noun, singular for one ("1 day", "2 days", "1.5 days"): one place for every count the app writes in words (review 4 Dec T-25: the chart printed "Day 12 · 1 days").
/** `n` and `noun` (singular), with the plural `nouns` (noun + "s" when not given) for anything but exactly one. */
export const count = (n: number | string, noun: string, nouns = `${noun}s`): string => `${n} ${Number(n) === 1 ? noun : nouns}`;
