// "Issues only": the report plus the pictures the run's findings name (a card past its box, a failed check). Pure: tests/capture-issues.test.ts. A picture that failed its check twice
// was never kept (the README names it), so what can be shown is each flagged slide's own picture.
/** A picture file (the zip's non-picture files are the report). */
export const isPicture = (name: string): boolean => /\.(jpe?g|png|webp)$/i.test(name);

/** The last two path parts (talk folder and file): a finding's `where` and a stored name differ only by the size folder in front. */
const tail = (path: string): string => path.split('/').slice(-2).join('/');

/** The `where` of every finding in a findings.json text (nothing for a text that is not one). */
export function findingPlaces(text: string): string[] {
  try {
    const f = JSON.parse(text) as { findings?: { where?: unknown }[] };
    return (f.findings ?? []).map((x) => (typeof x.where === 'string' ? x.where : '')).filter((w) => isPicture(w));
  } catch { return []; }
}

/** The pictures among `names` that a finding names. */
export function flaggedPictures(names: readonly string[], places: readonly string[]): string[] {
  const flagged = new Set(places.map(tail));
  return names.filter((n) => isPicture(n) && flagged.has(tail(n)));
}

/** The issues-only zip's name: the run's, with `-issues`. */
export const issuesZipName = (zipName: string): string => zipName.replace(/(\.zip)?$/, '-issues.zip');
