// The launch, error and edge words (4 Dec UI review, rows E-01, E-03 to E-06, E-08, E-12 to E-18, E-20): each note says what happened and what to do,
// names the device it is on, and never shows internal details (docs/HUMANIZED-DESIGN.md section 4).
import test from 'node:test';
import assert from 'node:assert/strict';

test('E-13: a link and a restored session name the slide by id, which still opens it after the talk is edited', async () => {
  const { stopOfSlide, slideIdAt } = await import('../src/ui/deck/slide-at.ts');
  const { parseDeepLink, talkInHash } = await import('../src/ui/shell/deep-link.ts');
  const { shareUrl } = await import('../src/ui/shell/share.ts');
  const { decodeSession } = await import('../src/ui/patients/session-store.ts');
  const sl = (id: string) => ({ kind: 'slide' as const, slide: { id } as never, beats: 1 });
  const before = [{ kind: 'title' as const }, sl('a'), sl('b'), sl('c'), { kind: 'check' as const }];
  // the link made on slide c (stop 3)
  const url = shareUrl({ preset: 'x', params: {}, view: 'anatomic', sel: null, cam: null, deck: { id: 'talk', slide: 4, slideId: slideIdAt(before, 3) } }, 'https://h/p/');
  // (the one link: the talk and slide ride inside its #s= code, with the learner's settings; a link made before 9 Dec, `?script=talk&slide=4&slideId=c#s=`, still opens the same way)
  assert.match(url, /^https:\/\/h\/p\/#s=[\w-]+$/);
  const link = { script: talkInHash(new URL(url).hash)! };
  assert.deepEqual(link.script, { id: 'talk', slide: 3, slideId: 'c' });
  assert.deepEqual(parseDeepLink('?script=talk&slide=4&slideId=c').script, link.script);
  // a slide split in two before it, and one dropped: the number now points elsewhere, the id does not
  const split = [{ kind: 'title' as const }, sl('a'), sl('a-2'), sl('c'), { kind: 'check' as const }];
  assert.equal(stopOfSlide(split, link.script!.slideId), 3);
  const added = [{ kind: 'title' as const }, sl('new'), sl('a'), sl('b'), sl('c'), { kind: 'check' as const }];
  assert.equal(stopOfSlide(added, 'c'), 4, 'a slide added before it: the id still finds it');
  assert.equal(stopOfSlide(before, 'a-2'), 1, 'a split part that was joined again opens its slide');
  assert.equal(stopOfSlide(before, 'gone'), null, 'a slide that is gone: the number decides');
  assert.equal(slideIdAt(before, 0), null, 'the title stop has no slide id');
  // the session keeps it too
  assert.deepEqual(decodeSession(JSON.stringify({ v: 1, free: null, talk: { id: 'talk', slide: 3, slideId: 'c' } }))?.talk, { id: 'talk', slide: 3, slideId: 'c' });
  assert.deepEqual(decodeSession(JSON.stringify({ v: 1, free: null, talk: { id: 'talk', slide: 3 } }))?.talk, { id: 'talk', slide: 3 }, 'an older record still opens by number');
});

test('E-12: a talk that is not there opens the menu at Present and says so, as a missing patient opens Patients', async () => {
  const { W } = await import('../src/ui/deck/words.ts');
  const { talkMissing } = await import('../src/ui/shell/talk.ts');
  const { useShell } = await import('../src/ui/shell/store.ts');
  useShell.setState({ sheet: null, menuTab: 'patients', toast: null });
  talkMissing();
  const s = useShell.getState();
  assert.equal(s.sheet, 'menu'); assert.equal(s.menuTab, 'present'); assert.equal(s.toast?.text, W.notFound);
  assert.ok(W.notFound.endsWith('Choose one from Present.'));
});

test('E-16: Send feedback says the email app has the report only when one opened; otherwise it offers the report and the address to copy', async () => {
  const { mailOpened, MAIL_OPEN_MS } = await import('../src/ui/shell/send-feedback.ts');
  const { clock } = await import('../src/clock/frame.ts');
  const { FEEDBACK } = await import('../src/ui/shell/words.ts');
  const target = () => { const h = new Map<string, () => void>(); return { addEventListener: (k: string, f: () => void) => h.set(k, f), removeEventListener: (k: string) => h.delete(k), fire: (k: string) => h.get(k)?.(), h }; };
  const w1 = target(), d1 = target();
  const p1 = mailOpened(w1 as never, d1 as never); w1.fire('blur');
  assert.equal(await p1, true, 'the window lost focus: a mail app took it');
  assert.equal(w1.h.size + d1.h.size, 0, 'the listeners are gone');
  const w2 = target(), d2 = target(), real = (clock as unknown as { afterReal: typeof clock.afterReal }).afterReal;
  let fire: (() => void) | null = null, ms = 0;
  (clock as unknown as { afterReal: unknown }).afterReal = (f: () => void, m: number) => { fire = f; ms = m; return real.call(clock, () => undefined, 0); };
  try { const p2 = mailOpened(w2 as never, d2 as never); assert.equal(ms, MAIL_OPEN_MS); fire!(); assert.equal(await p2, false, 'the page kept focus: no mail app'); }
  finally { (clock as unknown as { afterReal: unknown }).afterReal = real; }
  assert.ok(FEEDBACK.noApp.startsWith('No email draft?'), 'the fallback claims nothing about the mail app');
});

// ---- the voice of every edge note (feature 6 of the review): what happened, then what to do; no "could not"; no internal parameter path; "Tap" never in a note a Mac shows; every Settings path real ----
async function edgeStrings(): Promise<string[]> {
  const out: string[] = [];
  const take = (v: unknown): void => {
    if (typeof v === 'string') out.push(v);
    else if (typeof v === 'function') { try { take((v as (...a: unknown[]) => unknown)('x', 2, 3)); } catch { /* (a function that needs real arguments) */ } }
    else if (v && typeof v === 'object') for (const x of Object.values(v)) take(x);
  };
  for (const m of [await import('../src/ui/shell/words.ts'), await import('../src/ui/deck/words.ts'), await import('../src/ui/treat/toast-words.ts'),
    { LAZY: (await import('../src/boot/lazy-retry.ts')).LAZY_WORDS }, { SHARE: (await import('../src/ui/shell/share.ts')).SHARE_WORDS }, { T: (await import('../src/ui/shell/tutorial-link.ts')).TUTORIAL_OFFLINE }]) take(m);
  return out;
}

test('edge notes: no "could not", no dotted parameter path, no "Tap" in a note a Mac shows (E-08, E-14, E-17)', async () => {
  const all = await edgeStrings();
  assert.ok(all.length > 80, `the tables were read (${all.length})`);
  for (const s of all) {
    assert.doesNotMatch(s, /\bcould not\b/i, s);
    const path = s.replace(/https?:\S+|\b\w+\.(?:pdf|png|js|mjs|json)\b|e\.g\.|i\.e\./g, '').match(/\b[a-z][A-Za-z]*\.[a-z][A-Za-z]*\b/);
    assert.equal(path, null, `an internal path (${path?.[0]}): ${s}`);
    assert.doesNotMatch(s, /^Tap |[.:] Tap /, `"Tap" on a Mac: ${s}`);
  }
});

test('every Settings › … path an edge note names is a real row, page and section (E-18)', async () => {
  const { SECTIONS } = await import('../src/ui/settings/rows.ts');
  const { ADV_SECTIONS } = await import('../src/ui/settings/advanced.generated.ts');
  const rows = new Set(SECTIONS.flatMap((s) => s.rows.map((r) => r.row.label)));
  const pages: Record<string, Set<string>> = { 'Advanced physiology': new Set(ADV_SECTIONS.map((a) => a.title)) };
  let n = 0;
  for (const s of await edgeStrings()) {
    for (const m of s.matchAll(/Settings › ([^›.,]+?)(?: › ([^›.,]+?))?(?=[.,]|$)/g)) {
      n++;
      assert.ok(rows.has(m[1]!.trim()), `"${m[1]}" is a Settings row: ${s}`);
      if (m[2]) assert.ok(pages[m[1]!.trim()]?.has(m[2].trim()), `"${m[2]}" is on ${m[1]}: ${s}`);
    }
    assert.doesNotMatch(s, /(?<!Settings › )Advanced ›/, `a path that starts nowhere: ${s}`);
  }
  assert.ok(n >= 1, 'the BRTO note names its path');
});
