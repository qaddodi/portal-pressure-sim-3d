// A slide's chart sits in a tool box (`.pz-tool[data-kind]`, presenter-tools.js): the lifted rules size and fit each chart family by the kind on it (owner, 20 Nov: fix the root cause everywhere).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { toolBoxKind } from '../src/ui/talk/tool-box.ts';

test('the box carries the slide\'s tool kind; the procedure\'s graph is the flow-time box; no tool, no box', () => {
  assert.equal(toolBoxKind({ tool: { kind: 'profile' } }), 'profile');
  assert.equal(toolBoxKind({ tool: { kind: 'scope' } }), 'scope');
  assert.equal(toolBoxKind({ tool: { kind: 'evgraph' } }), 'flowtime');
  assert.equal(toolBoxKind({}), null);
  assert.equal(toolBoxKind({ visual: 'plane' }), 'plane-summary');   // (its room reaches it: Masld 10 at 440 x 736)
  assert.equal(toolBoxKind({ visual: 'table' }), null);
});

test('the chart is mounted inside it, and the profile and flows boxes are containers one level below the card as in the original', () => {
  assert.match(readFileSync('src/ui/talk/ToolCard.tsx', 'utf8'), /className="pz-tool" data-kind=\{kind\}/);
  assert.match(readFileSync('src/ui/deck-ui.css', 'utf8'), /\.pz-data > \.dk-in > \.pz-tool:is\(\[data-kind="profile"\], \[data-kind="flows"\]\) \{ container-type: inline-size; \}/);
});

test('the profile chart box takes its height from the chart (one source), not from a second CSS figure', () => {
  assert.match(readFileSync('src/ui/deck-ui.css', 'utf8'), /\.deck-ui\.pz \.pz-tool > \.pz-prof \{ height: auto; min-height: 0; max-height: none; \}/);
});
