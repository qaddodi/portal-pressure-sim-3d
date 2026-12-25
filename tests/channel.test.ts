// new-feature: scripts/channel.mjs
// The preview copy and the released site are told apart by search engines, link previews and home screens (25 Dec review).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { channelHead, channelManifest, SITE } from '../scripts/channel.mjs';

test('the preview asks not to be indexed, unfurls no card and is named as the preview; the release names its own address', () => {
  const page = readFileSync('index.html', 'utf8');
  const beta = channelHead(page, 'preview');
  assert.match(beta, /<meta charset="utf-8">\n {2}<meta name="robots" content="noindex">/);
  assert.doesNotMatch(beta, /og:|twitter:|rel="canonical"/);
  assert.match(beta, /apple-mobile-web-app-title" content="Portal Preview"/);
  assert.equal(channelHead(page, undefined), beta, 'a local build is a preview too');
  const live = channelHead(page, 'live');
  assert.ok(live.includes(`<link rel="canonical" href="${SITE}">`));
  assert.doesNotMatch(live, /noindex|Portal Preview/);
  assert.match(live, /property="og:url"/, 'the release keeps its card');
});

test('the preview installs under its own name and keeps the id an installed preview already has', () => {
  const manifest = readFileSync('public/manifest.webmanifest', 'utf8');
  // the release names the id it already had too (25 Dec review F14), and nothing else in it changes
  const { id, ...rest } = JSON.parse(channelManifest(manifest, 'live'));
  assert.equal(new URL(id, SITE).href, new URL(rest.start_url, `${SITE}manifest.webmanifest`).href);
  assert.deepEqual(rest, JSON.parse(manifest));
  const m = JSON.parse(channelManifest(manifest, 'preview'));
  assert.equal(m.short_name, 'Portal Preview');
  assert.notEqual(m.name, JSON.parse(manifest).name);
  // (the id a browser gave the preview before the manifest named one: its start address)
  assert.equal(new URL(m.id, SITE).href, new URL(m.start_url, `${SITE}preview/manifest.webmanifest`).href);
});

test('the missing-page file is self-contained and links to the release from any depth', () => {
  const page = readFileSync('public/404.html', 'utf8');
  assert.match(page, /name="robots" content="noindex"/);
  assert.doesNotMatch(page, /<script|(?:href|src)="(?!\/portal-pressure-sim-3d\/)/, 'no script, and no address relative to the folder that was asked for');
});
