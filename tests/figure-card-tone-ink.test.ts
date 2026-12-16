// A figure card's custom tone as words wears the tone's ink twin (review, run-time inks): the colour stays for the ring and the leader, the words take `--tr-<tone>-ink` or the accent's ink.
import test from 'node:test';
import assert from 'node:assert/strict';
import { toneOf } from '../src/scene/labels/figure-cards.ts';

test('a station tone\'s words take its ink twin, the accent its accent ink, block and note have none', () => {
  assert.equal(toneOf('sv').css, 'var(--tr-sv)');
  assert.equal(toneOf('sv').ink, 'var(--tr-sv-ink, var(--tr-sv))');
  assert.equal(toneOf('treat').ink, 'var(--accent-ink)');
  assert.equal(toneOf('accent').ink, 'var(--accent-ink)');
  assert.equal(toneOf('--tr-hv').ink, 'var(--tr-hv-ink, var(--tr-hv))');
  assert.equal(toneOf('block').ink, null);
  assert.equal(toneOf('note').ink, null);
});
