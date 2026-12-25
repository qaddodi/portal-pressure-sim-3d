// new-feature: scripts/notices.mjs (THIRD-PARTY-NOTICES.md is generated from package-lock.json, so it cannot drift)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build, runtimePackages } from '../scripts/notices.mjs';

test('THIRD-PARTY-NOTICES.md is what the lockfile says', () => {
  assert.equal(readFileSync('THIRD-PARTY-NOTICES.md', 'utf8'), build(), 'run: node scripts/notices.mjs');
});

test('every runtime package the lockfile reaches is named, with its permission text', () => {
  const lock = JSON.parse(readFileSync('package-lock.json', 'utf8'));
  const text = readFileSync('THIRD-PARTY-NOTICES.md', 'utf8');
  const names = (runtimePackages(lock) as { name: string }[]).map((p) => p.name);
  for (const n of ['react', 'three', 'zustand', 'its-fine', 'suspend-react', 'react-use-measure', 'use-sync-external-store', '@babel/runtime']) assert.ok(names.includes(n), n);
  for (const n of names) assert.ok(text.includes(`| ${n} |`), `${n} is missing from the notices`);
  assert.match(text, /Permission is hereby granted, free of charge/);
});
