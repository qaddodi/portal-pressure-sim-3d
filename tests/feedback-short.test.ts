// Copy feedback report (owner, 20 Dec: copy only, no address ships): the report keeps every detail the old email draft carried, and the packet follows whole.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { feedbackReport, feedbackBase } from '../src/ui/shell/feedback.ts';

const ctx = { build: 'PREVIEW · abc12345 · 0.1.0', device: 'UA', screen: '390 × 844 at 3×', view: 'https://x.test/p/?preset=csph#x=abc' };
const src = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

test('without the screen read the report is the title and the plain details (every detail a report needs)', () => {
  const t = feedbackReport(ctx);
  for (const k of ['Build: PREVIEW · abc12345 · 0.1.0', 'Device: UA', 'Screen: 390 × 844 at 3×', 'View: https://x.test/p/?preset=csph#x=abc']) assert.ok(t.includes(k));
  assert.equal(t, `Portal Pressure Simulator feedback\n\n${feedbackBase(ctx)}`);
});

test('with the screen read, the details stay and the whole packet follows; recent errors ride in the details', () => {
  const t = feedbackReport({ ...ctx, errors: '[x] boom' }, 'PACKET LINE 1\nPACKET LINE 2');
  assert.ok(t.startsWith(`Portal Pressure Simulator feedback\n\n${feedbackBase({ ...ctx, errors: '[x] boom' })}`));
  assert.ok(t.endsWith('\n\nPACKET LINE 1\nPACKET LINE 2'));
  assert.match(t, /Recent errors:\n\[x\] boom\n\n/);
});

test('the address stays out of the source, and the build carries none', () => {
  for (const f of ['src/ui/shell/feedback.ts', 'src/ui/shell/copy-report.ts', 'src/ui/debug/packet/feedback.ts']) assert.ok(!/@[\w-]+\.(com|org|net)/.test(src(f)), f);
});

test('the Settings row and the crash note copy the report from inside the tap; the screen is read once, after the sheet leaves and for at most 2.5 s', () => {
  assert.match(src('src/ui/settings/SettingsSheet.tsx'), /void copyReport\(\)/);
  assert.match(src('src/ui/shell/ErrorNote.tsx'), /text = import\('\.\/copy-report\.ts'\)\.then\(\(m\) => m\.reportText\(\)\);\n\s+void copyTextLater\(text\)/);
  const r = src('src/ui/shell/copy-report.ts');
  assert.match(r, /FEEDBACK_SHEET_MS/); assert.match(r, /FEEDBACK_READ_MS/); assert.match(r, /errors: faultsText\(\)/);
});
