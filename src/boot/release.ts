// Which version and build this page is, in one place: About shows it, the feedback draft and the report carry it, so a bug report names the exact release.
// `VITE_RELEASE` is package.json's version (scripts/build.mjs stamps it); `VITE_BUILD` is "branch@commit" (build.mjs, the Pages workflow). Pure: handed the two strings, so a node test drives it.

/** The short commit of a "branch@commit" build id, or '' for a local run (`dev`, `local`, none). */
export const commitOf = (build: string | undefined): string => { const c = (build ?? '').split('@').pop() ?? ''; return c && c !== 'dev' && c !== 'local' ? c : ''; };

/** "Version 1.0.0-beta.1 · build 7e5d6f99", or whichever part this build has (a local run has neither: "source"). */
export function releaseLine(version: string | undefined, build: string | undefined): string {
  const parts = [version ? `Version ${version}` : '', commitOf(build) ? `build ${commitOf(build)}` : ''].filter(Boolean);
  return parts.length ? parts.join(' · ') : 'source';
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** "December 20, 2026" from the build's own commit date ("2026-12-20", build.mjs VITE_BUILT), or '' for a build with none (a local run): About never types a date by hand (audit F-10). */
export function builtOnWords(built: string | undefined): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(built ?? '');
  const month = m ? MONTHS[Number(m[2]) - 1] : undefined;
  return m && month ? `${month} ${Number(m[3])}, ${m[1]}` : '';
}
/** The printed notes' foot (his card, 25 Dec): the credit, then the version's date, so a fellowship can tell which pages it holds; the credit alone with no date. */
export function datedCredit(credit: string, built: string | undefined): string {
  const on = builtOnWords(built);
  return on ? `${credit} · Updated ${on}` : credit;
}
/** About's second line: "Updated December 20, 2026 · Version 1.0.0 · build 7e5d6f99", the date left out when the build has none. */
export function aboutLine(built: string | undefined, version: string | undefined, build: string | undefined): string {
  const on = builtOnWords(built);
  return [on ? `Updated ${on}` : '', releaseLine(version, build)].filter(Boolean).join(' · ');
}

/** The build line of a feedback draft: "v1.0.0-beta.1 · PREVIEW · 7e5d6f99" on the preview copy, "v1.0.0-beta.1 · 7e5d6f99" on the live site. */
export function feedbackBuild(version: string | undefined, build: string | undefined, channel: string | undefined): string {
  return [version ? `v${version}` : '', channel === 'preview' ? 'PREVIEW' : '', commitOf(build) || 'local'].filter(Boolean).join(' · ');
}

const env = (): Record<string, string | undefined> => ((import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {});
/** About's second line for this page, from the build's own stamps. */
export const thisAboutLine = (): string => aboutLine(env().VITE_BUILT, env().VITE_RELEASE, env().VITE_BUILD);
export const thisDatedCredit = (credit: string): string => datedCredit(credit, env().VITE_BUILT);
export const thisVersion = (): string => env().VITE_RELEASE ?? '';
