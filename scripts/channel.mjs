// @ts-check
// What tells the preview copy from the released site to a search engine, a link preview and a home screen (25 Dec review). Applied by the build.
export const SITE = 'https://qaddodi.github.io/portal-pressure-sim-3d/';

/** The built page's head for its channel. The release names its own address; any other build is not to be indexed, unfurls as no card and is named as the preview.
 *  @param {string} html @param {string | undefined} channel VITE_CHANNEL */
export function channelHead(html, channel) {
  if (channel === 'live') return html.replace('</head>', `  <link rel="canonical" href="${SITE}">\n</head>`);
  return html.replace(/^[ \t]*<meta (?:property="og:|name="twitter:)[^>]*>\r?\n/gm, '')
    .replace(/(<meta charset="[^"]*">)/i, '$1\n  <meta name="robots" content="noindex">')
    .replace(/(<meta name="apple-mobile-web-app-title" content=")[^"]*(">)/, '$1Portal Preview$2');
}

/** The web app manifest for its channel. Each `id` is the address that copy already had, so an installed one stays the same app if start_url moves.
 *  @param {string} json @param {string | undefined} channel */
export function channelManifest(json, channel) {
  const m = JSON.parse(json);
  if (channel === 'live') return `${JSON.stringify({ ...m, id: new URL(SITE).pathname }, null, 2)}\n`;
  return `${JSON.stringify({ ...m, id: `${new URL(SITE).pathname}preview/`, name: `${m.name} Preview`, short_name: 'Portal Preview' }, null, 2)}\n`;
}
