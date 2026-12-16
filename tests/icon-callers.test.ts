// Two rules for the icon family that nothing pinned (16 Dec review, lane 09 ICON-02 and ICON-05):
// 1. every glyph drawn in src/ui/shell/icon-paths.ts has a caller (a stray glyph is drawn, shipped and never seen);
// 2. every class an `<I>` call gives its icon has a stylesheet rule that sizes it (a bare `.ic` is 1em, off the 16/20/24 ladder).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { ICON_PATHS } from '../src/ui/shell/icon-paths.ts';

const walk = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const FILES = walk('src');
const CODE = FILES.filter((p) => /\.(tsx?|js)$/.test(p) && !p.endsWith('icon-paths.ts'));
const read = (p: string) => readFileSync(p, 'utf8');

/** Names a call site gives a glyph: an icon prop or call, or a quoted name on a line that speaks of icons, or a value in an icon map. */
function calledGlyphs(): Set<string> {
  const used = new Set<string>();
  const lineHint = /icon|\bn=|<I |<Icon/i;
  const maps = /(?:const (?:ICON|HELP_ICON|TAB_ICON|TAB_ICONS|LOOK_ICON)\b[^=]*= )(\{[^;]*?\});/g;
  for (const p of CODE) {
    const t = read(p);
    for (const line of t.split('\n')) {
      if (!lineHint.test(line)) continue;
      for (const m of line.matchAll(/['"`]([a-z0-9-]+)['"`]|(?:^|[\s{,])([a-z0-9]+)\s*:/g)) used.add((m[1] ?? m[2])!);
    }
    for (const m of t.matchAll(maps)) for (const v of m[1]!.matchAll(/'([a-z0-9-]+)'/g)) used.add(v[1]!);
  }
  return used;
}

test('every drawn glyph has a caller', () => {
  const used = calledGlyphs();
  const stray = Object.keys(ICON_PATHS).filter((n) => !used.has(n));
  assert.deepEqual(stray, [], 'glyphs drawn in icon-paths.ts that no call site names: wire them or delete them');
});

test('every class on an <I> icon has a rule that sizes it', () => {
  const css = FILES.filter((p) => p.endsWith('.css')).map(read).join('\n');
  const classes = new Map<string, string>();
  for (const p of CODE) for (const m of read(p).matchAll(/<I\b[^>]*?className="([^"]+)"/g)) for (const c of m[1]!.split(/\s+/)) classes.set(c, p);
  assert.ok(classes.size > 5, 'the scan found the <I className> calls');
  const unsized: string[] = [];
  for (const [c, p] of classes) {
    const esc = c.replace(/[-]/g, '\\-');
    const rules = [...css.matchAll(new RegExp(`[^{}]*\\.${esc}(?![\\w-])[^{}]*\\{([^}]*)\\}`, 'g'))];
    if (!rules.some((r) => /\b(?:width|font-size)\s*:/.test(r[1]!))) unsized.push(`${c} (${p})`);
  }
  assert.deepEqual(unsized, []);
});
