// Nothing from a closed card stays on screen (4 Dec 2026, iPhone, Lobule lens: after a vessel card closed, its slider's track and dot stayed above the bar).
// A card hides by its own `visibility: hidden` (the action card, a sheet, a menu) and every part of it inherits that. A part whose transition lists `visibility` eases even an
// inherited change, so it alone stays `visible` for its duration inside a card that is already hidden and see-through. The slider's `.range-wrap` (SliderRow's track, a
// shown fade element) was the one part of the vessel card that did: fade.css gave every `[data-fade]` a `visibility var(--d-small)` transition, on or off.
// The rule held here, across every stylesheet and every element that fades (fadeAttrs / <Fade> / useFadePresence): a SHOWN faded element never transitions its visibility;
// only the off state (its own fade-out) does. Node only, source-reading.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parseCss, splitSel, spec, cmpSpec, type Rule } from './css-parse.ts';

function walk(d: string, ext: RegExp, out: string[] = []): string[] {
  for (const e of readdirSync(d, { withFileTypes: true })) {
    const p = join(d, e.name);
    if (e.isDirectory()) { if (e.name !== 'engine') walk(p, ext, out); } else if (ext.test(e.name)) out.push(p);
  }
  return out;
}
const rules: Rule[] = walk('src', /\.css$/).sort().flatMap((f) => parseCss(f, readFileSync(f, 'utf8')));

/** The classes of the elements that fade (the className within a few lines before a fadeAttrs / useFadePresence / <Fade>). */
function fadeClasses(): Set<string> {
  const out = new Set<string>();
  for (const f of walk('src', /\.tsx$/)) {
    const lines = readFileSync(f, 'utf8').split('\n');
    lines.forEach((l, i) => {
      if (!/fadeAttrs\(|useFadePresence\(|<Fade\b/.test(l)) return;
      for (const m of lines.slice(Math.max(0, i - 3), i + 1).join(' ').matchAll(/className="([^"]+)"/g)) for (const c of m[1]!.split(/\s+/)) if (c) out.add(c);
    });
  }
  return out;
}

/** Does this transition (shorthand) or transition-property list visibility with a duration above 0? */
function easesVisibility(r: Rule): boolean {
  const t = r.decls.filter((d) => d.prop === 'transition' || d.prop === 'transition-property' || d.prop === 'transition-duration');
  const short = t.filter((d) => d.prop === 'transition').at(-1);
  if (short) {
    for (const item of short.value.split(/,(?![^()]*\))/)) {
      const w = item.trim().split(/\s+(?![^()]*\))/);
      if (!w.includes('visibility') && !w.includes('all')) continue;
      const dur = w.find((x) => /^(\d|\.|var\(--d-)/.test(x));
      if (dur && !/^0m?s$/.test(dur)) return true;
    }
  }
  const prop = t.filter((d) => d.prop === 'transition-property').at(-1);
  return !!prop && /(^|,\s*)(visibility|all)(\s*,|$)/.test(prop.value);
}

/** The selector's last compound (the element the rule styles). */
const subject = (one: string): string => one.replace(/::?[\w-]+(\([^)]*\))?$/, '').split(/\s*[\s>+~]\s*(?![^()[\]]*[)\]])/).at(-1) ?? one;

test('a SHOWN faded element never eases its visibility, in any stylesheet, so it takes a closing card\'s hidden at once', () => {
  const classes = [...fadeClasses()];
  assert.ok(classes.length >= 20, `${classes.length} faded classes found`);
  const bad: string[] = [];
  // the shown state's own rules in fade.css, which every other rule here must not undo (their specificity is what the generic rules have)
  const onRule = rules.find((r) => r.file.endsWith('fade.css') && r.sel === 'html [data-fade="on"]' && !r.ctx);
  const onAxis = rules.find((r) => r.file.endsWith('fade.css') && r.sel === 'html [data-fade-axis][data-fade="on"]' && !r.ctx);
  assert.ok(onRule && !easesVisibility(onRule), 'fade.css: html [data-fade="on"] gives a shown element a transition without visibility');
  assert.ok(onAxis && !easesVisibility(onAxis), 'fade.css: the grid-collapsing fade has the same shown rule');
  for (const r of rules) {
    if (!easesVisibility(r)) continue;
    for (const one of splitSel(r.sel)) {
      const s = subject(one);
      if (/\[data-fade="off"\]/.test(s)) continue;   // (its own fade-out: visible while its opacity eases)
      const fades = /\[data-fade(-axis)?(="on"|="[xy]")?\]/.test(s) || classes.some((c) => new RegExp(`\\.${c}(?![\\w-])`).test(s));
      if (!fades) continue;
      // (fade.css's generic rules are the off state's and the cascade's base; the shown rules above, later and at least as specific, take visibility out)
      if (r.file.endsWith('fade.css') && (one === 'html [data-fade]' || one === 'html [data-fade-axis]')) {
        const over: Rule = one === 'html [data-fade]' ? onRule! : onAxis!;
        assert.ok(over.order > r.order && cmpSpec(spec(over.sel), spec(one)) >= 0, `${over.sel} comes after and outranks ${one}`);
        continue;
      }
      if (r.ctx.includes('prefers-reduced-motion') && /^\*|\.pz \*|\.pz$|#stageView/.test(one)) continue;   // (the blanket: held by the next test)
      bad.push(`${r.file}: ${one}${r.ctx ? ` (${r.ctx})` : ''}`);
    }
  }
  assert.deepEqual(bad, [], 'a shown faded element would outlive its card\'s hide by its visibility transition');
});

test('Reduce Motion: the blankets keep `opacity, visibility` and take each element\'s own durations in order, so a shown faded element names visibility second, at 0s', () => {
  const blankets = rules.filter((r) => r.ctx.includes('prefers-reduced-motion') && r.decls.some((d) => d.prop === 'transition-property' && d.important && /^opacity,\s*visibility$/.test(d.value)));
  assert.ok(blankets.length >= 2, 'the blankets are where they were (app-03-layouts.css, app-05-presenter-cards.css)');
  const classes = [...fadeClasses()], bad: string[] = [];
  for (const r of rules) {
    if (r.ctx.includes('prefers-reduced-motion')) continue;
    const short = r.decls.filter((d) => d.prop === 'transition').at(-1);
    if (!short) continue;
    for (const one of splitSel(r.sel)) {
      const s = subject(one);
      if (/\[data-fade="off"\]/.test(s)) continue;
      if (r.file.endsWith('fade.css') && (one === 'html [data-fade]' || one === 'html [data-fade-axis]')) continue;   // (the shown rules outrank them: the test above)
      const items = short.value.split(/,(?![^()]*\))/).map((x) => x.trim());
      // (a faded element's own fade list: one that names [data-fade], or a faded class whose list names visibility. A list without visibility at all is every transitioning
      //  element's case under the blanket, not the fade's: reported apart, 4 Dec)
      const ownFade = /\[data-fade(-axis)?(="on"|="[xy]")?\]/.test(s) || (classes.some((c) => new RegExp(`\\.${c}(?![\\w-])`).test(s)) && items.some((x) => /^visibility\b/.test(x)));
      if (!ownFade) continue;
      const second = items[1 % items.length]!.split(/\s+/);
      const dur = second.find((x) => /^(\d|\.|var\(--d-)/.test(x));
      if (dur && !/^0m?s$/.test(dur)) bad.push(`${r.file}: ${one} (the blanket's visibility would take "${items[1 % items.length]}")`);
    }
  }
  assert.deepEqual(bad, [], 'under Reduce Motion a shown faded element would ease its visibility again');
});
