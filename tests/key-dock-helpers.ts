// Shared by tests/key-fits-card.test.ts and tests/core-slides-*.test.ts: where a lens key docks on a screen, from the key's own sizes. Pure; node only.
import { keyFontPx, dockKey, type Dock } from '../src/scene/labels/key-dock.ts';
import { keyModel, keyLeans, keyNameShown, type KeyModel } from '../src/scene/labels/key.ts';
import { planLayout } from '../src/ui/layout/plan.ts';
import { layoutOf, isSideways } from '../src/ui/layout/rules2d.ts';
import { LABEL_NAMES } from '../src/scene/labels/names.copied.ts';

export const S = (top = 0, right = 0, bottom = 0, left = 0) => ({ top, right, bottom, left });
export const SCREENS = {
  'iphone-se': { w: 375, h: 667, safe: S(20) }, 'iphone-15': { w: 393, h: 852, safe: S(59, 0, 34) }, 'iphone-max': { w: 430, h: 932, safe: S(59, 0, 34) },
  'ipad-mini': { w: 744, h: 1133, safe: S(24, 0, 20) }, 'ipad-portrait': { w: 820, h: 1180, safe: S(24, 0, 20) },
  'ipad-landscape': { w: 1180, h: 820, safe: S(24, 0, 20) }, mac: { w: 1440, h: 900, safe: S() }, 'mac-small': { w: 1280, h: 720, safe: S() },
  'iphone-landscape': { w: 852, h: 393, safe: S(0, 59, 21, 59) },
} as const;
const K = LABEL_NAMES.LABEL_STYLE.KEY;

// One line's width in px, from the key's own sizes (em of its type size) and a character width of .44 em, fitted to two phone captures (Velocity 186 px, Direction 225 px, both 12 px type).
const CH = 0.44;
type Form = 'full' | 'short' | 'unit' | 'bare';
function width(m: KeyModel, fs: number, form: Form, controls: string[] = []): { w: number; h: number } {
  const t = m.scale ? K.GRAD : K.TYPE, named = keyNameShown(m.name, controls), grad = !!m.scale;
  const gap = t.gap * fs, text = (s: string) => s.length * CH * fs;
  const parts: number[] = [];
  const head = form === 'bare' ? 0 : (named ? text(m.name) : 0) + (m.unit && form !== 'unit' ? (named ? 0.4 * fs : 0) + text(m.unit) : 0);
  if (head > 0) parts.push(head + 0.1 * fs);
  if (m.swatches) {
    const useShort = form === 'short' || form === 'bare';
    parts.push(m.swatches.reduce((a, s, i) => a + (i ? 0.55 * fs : 0) + (K.SWATCH.w + 0.35) * fs + text(useShort && s.short ? s.short : s.label), 0));
  } else parts.push(K.BAR.w * fs);
  const w = grad ? Math.max(...parts) : parts.reduce((a, p, i) => a + p + (i ? gap : 0), 0);
  return { w: Math.ceil(w + 2 * t.padX), h: Math.ceil(fs * K.TYPE.line + (t.padTop + t.padBottom) * fs) };
}

export function dockOf(name: keyof typeof SCREENS, lens: string, look: 'dark' | 'light', lean: boolean, controls: string[] = []): { d: Dock; vp: (typeof SCREENS)[typeof name]; words: { x: number; y: number; w: number; h: number } | null } {
  const vp = SCREENS[name], m = keyModel(lens, look)!, fs = keyFontPx(vp, !!m.scale), side = isSideways(vp.w, vp.h);
  const words = side ? null : planLayout(vp, [{ id: 'teach' as const, slot: 'words' as const, h: 300 }], 'words').cards.find((c) => c.slot === 'words')?.rect ?? null;
  const hasShort = !!m.swatches?.some((s) => s.short), lns = keyLeans(m);
  const d = dockKey({
    vp, words, natural: width(m, fs, 'full', controls), short: hasShort ? width(m, fs, 'short', controls) : null,
    ...(lean ? { lean: { unit: lns.unit ? width(m, fs, 'unit', controls) : null, bare: lns.bare ? width(m, fs, 'bare', controls) : null }, leanShort: hasShort } : {}),
  });
  return { d, vp, words };
}
export const outside = (d: Dock, vp: { w: number; h: number }) => (layoutOf(vp.w, vp.h) === 'stack' || layoutOf(vp.w, vp.h) === 'tab' ? d.at === 'above-pill' : !isSideways(vp.w, vp.h) && d.at === 'over-pill');

