// Shared by tests/key-fits-card.test.ts and tests/card-box-sequences.test.ts: where a lens key stands on a screen (beside the slide pill, joined to it: Mohammad, 2 Dec 2026,
// option B; key-dock.ts), from the key's own size worked out in node (key-dock.ts keySizeOf, Inter's widths). Pure; node only.
import { dockKey, keySizeOf, keyRise, pillBox, type Dock } from '../src/scene/labels/key-dock.ts';
import { keyModel, keyNameShown } from '../src/scene/labels/key.ts';
import { barOf, cardColumn, credRow, planLayout } from '../src/ui/layout/plan.ts';
import { layoutOf, isSideways } from '../src/ui/layout/rules2d.ts';
import type { Viewport } from '../src/ui/layout/device.ts';
import type { Box } from '../src/scene/labels/geometry.ts';

export const S = (top = 0, right = 0, bottom = 0, left = 0) => ({ top, right, bottom, left });
export const SCREENS = {
  'iphone-se': { w: 375, h: 667, safe: S(20) }, 'iphone-15': { w: 393, h: 852, safe: S(59, 0, 34) }, 'iphone-max': { w: 430, h: 932, safe: S(59, 0, 34) },
  'ipad-mini': { w: 744, h: 1133, safe: S(24, 0, 20) }, 'ipad-portrait': { w: 820, h: 1180, safe: S(24, 0, 20) },
  'ipad-landscape': { w: 1180, h: 820, safe: S(24, 0, 20) }, mac: { w: 1440, h: 900, safe: S() }, 'mac-small': { w: 1280, h: 720, safe: S() },
  'iphone-landscape': { w: 852, h: 393, safe: S(0, 59, 21, 59) },
} as const;
export type ScreenName = keyof typeof SCREENS;
/** Every iPhone from the smallest SE to the largest Pro Max, upright and on its side, with the iPad and Mac sizes besides (the pill and key audit, tests/pill-key-fit.test.ts). */
export const PHONES = {
  'se1-320': { w: 320, h: 568, safe: S(20) }, 'se3-375': { w: 375, h: 667, safe: S(20) }, 'mini-375': { w: 375, h: 812, safe: S(50, 0, 34) }, '14-390': { w: 390, h: 844, safe: S(47, 0, 34) },
  '16pro-402': { w: 402, h: 874, safe: S(62, 0, 34) }, '15-393': { w: 393, h: 852, safe: S(59, 0, 34) }, 'plus-428': { w: 428, h: 926, safe: S(47, 0, 34) },
  'promax-430': { w: 430, h: 932, safe: S(59, 0, 34) }, '16promax-440': { w: 440, h: 956, safe: S(62, 0, 34) },
  'se1-568-side': { w: 568, h: 320, safe: S(0, 0, 0, 0) }, 'se3-667-side': { w: 667, h: 375, safe: S(0, 20, 0, 20) }, 'mini-812-side': { w: 812, h: 375, safe: S(0, 50, 21, 50) },
  '15-852-side': { w: 852, h: 393, safe: S(0, 59, 21, 59) }, '16pro-874-side': { w: 874, h: 402, safe: S(0, 62, 21, 62) }, 'promax-932-side': { w: 932, h: 430, safe: S(0, 59, 21, 59) },
  '16promax-956-side': { w: 956, h: 440, safe: S(0, 62, 21, 62) },
} as const;
export const ALL_SCREENS = { ...SCREENS, ...PHONES } as const;
export type AnyScreenName = keyof typeof ALL_SCREENS;

/** Where a lens's key stands on a screen, and the pill it is joined to. `controls`: the names the slide's buttons carry (the key leaves the name to them). */
export function dockOf(name: AnyScreenName, lens: string, look: 'dark' | 'light', controls: readonly string[] = []): { d: Dock; vp: Viewport; pill: Box; rise: number } {
  const vp = ALL_SCREENS[name], m = keyModel(lens, look)!, named = keyNameShown(m.name, controls);
  return { d: dockKey({ vp, size: keySizeOf(m, vp, named) }), vp, pill: pillBox(vp), rise: keyRise(m, vp, named) };
}

/** Where the pill stands in the words card (a phone, an upright iPad): the words' lowest edge, from the card's foot padding (deck-ui.css: --pad-y 24, the pill's 50, the credit
 *  row and the key's rise) and the card's foot (the pill's inset under it). Null where the pill is not in the card. */
export function wordsFloor(name: AnyScreenName, rise: number): number | null {
  const vp = ALL_SCREENS[name], l = layoutOf(vp.w, vp.h);
  if ((l !== 'stack' && l !== 'tab') || isSideways(vp.w, vp.h)) return null;
  const bar = barOf(vp).rect, cardBottom = bar.y + bar.h + (l === 'stack' ? 14 : 12) + credRow(vp);
  return cardBottom - (24 + 50 + credRow(vp) + rise);
}

/** What is wrong with a key's place, if anything: off the screen, apart from its pill, over the pill, in the credit row, past the card's edge, or over the card's words. */
export function keyFaults(name: AnyScreenName, lens: string, look: 'dark' | 'light', controls: readonly string[] = [], cardRise?: number): string[] {
  // (`cardRise`: the room the words card keeps at this slide, deck-link.ts keyRiseAt; by default the lens's own)
  const { d, vp, pill, rise: own } = dockOf(name, lens, look, controls), x = d.box, out: string[] = [], rise = cardRise ?? own;
  if (x.x0 < -0.5 || x.y0 < -0.5 || x.x1 > vp.w + 0.5 || x.y1 > vp.h + 0.5) out.push('off the screen');
  const joined = d.at === 'beside-pill' ? Math.abs(x.x1 - pill.x0) < 0.5 && Math.abs(x.y1 - pill.y1) < 0.5 : Math.abs(x.y1 - pill.y0) < 0.5 && Math.abs(x.x1 - pill.x1) < 0.5;
  if (!joined) out.push(`not joined to the pill (${d.at})`);
  if (x.x0 < pill.x1 - 0.5 && x.x1 > pill.x0 + 0.5 && x.y0 < pill.y1 - 0.5 && x.y1 > pill.y0 + 0.5) out.push('over the pill');
  const l = layoutOf(vp.w, vp.h);
  if ((l === 'stack' || l === 'tab') && x.y1 > vp.h - credRow(vp) + 0.5) out.push("in the credit line's row");
  const floor = wordsFloor(name, rise);
  if (floor != null) {
    if (x.x0 < cardColumn(vp).left - 0.5) out.push("past the card's edge");
    // (the key keeps 6 px clear of the card's words)
    if (x.y0 < floor + 6 - 0.5) out.push(`over the card's words (${Math.round(floor + 6 - x.y0)} px)`);
  }
  if (floor == null) {
    // (a wide screen and a phone on its side: the cards stand in their own column, whatever their height; the key stands clear of every one)
    for (const h of [200, 500, 900]) {
      const p = planLayout(vp, [{ id: 'teach' as const, slot: 'words' as const, h }, { id: 'ladder' as const, slot: 'data' as const, h }], 'words');
      for (const c of p.cards) {
        const r = c.rect;
        if (x.x0 < r.x + r.w - 0.5 && x.x1 > r.x + 0.5 && x.y0 < r.y + r.h - 0.5 && x.y1 > r.y + 0.5) out.push(`over the ${c.slot} card (cards ${h} px tall)`);
      }
    }
  }
  return out;
}
