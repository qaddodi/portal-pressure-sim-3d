// What the treatment menu works out from the engine, kept apart from the card so the bake (baked/make.ts, in node) and the card read one function.
import type { RunFn, SlideState } from '../curve/data.ts';
import { baseName, menuPoints, menuSteps } from './menu-pure.generated.js';
import { menuOptionsOf } from './menu-types.ts';
import type { MenuBase, MenuDot } from './frame.ts';

/** The dots a menu draws, the patient they start from and its name. */
export interface MenuWork { dots: MenuDot[]; base: MenuBase | null; name: string }

/** The key a menu's work is kept under (the live session and the baked file): the slide, and the rows the tool lists. */
export const menuKey = (id: string, rows: readonly string[] | null | undefined): string => JSON.stringify([id, rows ?? null]);

/** The treatments this patient could get, each worked out on the slide's own state (one step a treatment, each from the slide's state), as dots (the original menuWork). */
export async function menuWorkOf(rows: readonly string[] | null, slide: SlideState, run: RunFn): Promise<MenuWork | null> {
  const opts = menuOptionsOf(slide.params, rows) as unknown[];
  const outs = opts.length ? await run(menuSteps(opts)) : [];
  const dots = menuPoints(opts, outs) as MenuDot[] | null;
  return dots && { dots, base: slide.fp as MenuBase, name: baseName(slide.params) as string };
}
