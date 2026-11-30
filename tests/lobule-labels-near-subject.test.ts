// A lobule name stands near what it names (iPhone, 30 Nov: "Central vein 5.2" at the hexagon's top edge on a 144 px leader, "Sinusoids 7.3" off the bottom-left corner).
// Root cause: the central vein's `clearLines` pass took any spot wholly clear of the lines at any distance (CV_REACH 300 px), and a plate that fills the screen has none near, and every other
// name paid 8 per line its box crossed against 0.2 per px of leader, so a far spot outside the rim beat one beside the dot. Now a clear spot counts only within CLEAR_NEAR, and crossings are capped (LINE_CAP).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildLobule } from '../src/scene/lobule/geometry.ts';
import { buildLobuleCaptions } from '../src/scene/lobule/captions.ts';
import { solve } from '../src/scene/labels/solver.ts';

const net = buildLobule();
const SIZES: [string, number, number][] = [['iPhone 393', 393, 852], ['iPhone 375', 375, 667], ['iPhone Plus 430', 430, 932], ['iPad portrait', 820, 1180], ['iPad landscape', 1180, 820], ['Mac', 1440, 900]];
const FILLS = [0.46, 0.4, 0.3];   // the hexagon's corner-to-centre as a share of the shorter side's width: zoomed out to full width, and wider views
const LEAD_MAX: Record<string, number> = { cv: 110, sin: 110 };   // px from the dot to the box: the central vein and the sinusoids stand close; the tract names reach as far as 2D's (LOBULE_REACH 140)

test('every name stands within a short leader of its dot, at every size, zoom, layer and slide request', () => {
  for (const [nm, w, h] of SIZES) for (const fill of FILLS) for (const lymph of [false, true]) for (const must of [undefined, new Set(['sin']), new Set(['cv', 'triad'])]) {
    const R = fill * Math.min(w, h * 0.6 + 0) * (w < h ? 1 : 1.2), cx = w / 2, cy = h * 0.46;
    const proj = (x: number, y: number): [number, number] => [cx + x * R, cy + y * R];
    const vp = { w, h };
    const c = buildLobuleCaptions({ proj, vp, measure: (t: string) => t.length * 6.2, net, layers: { zones: false, lymph }, must, unit: true });
    const out = solve({ items: c.items, view: { x0: 0, y0: 60, x1: w, y1: h - 150 }, blockers: [], lines: c.lines, keep: c.keep });
    for (const p of out.placed) {
      const it = c.items.find((x) => x.id === p.id)!, vw = it.vw ?? 0;
      const bx0 = it.ax + p.dx, by0 = it.ay + p.dy, bx1 = bx0 + p.w, by1 = by0 + p.h;
      const gap = Math.hypot(Math.max(bx0 - it.ax, 0, it.ax - bx1), Math.max(by0 - it.ay, 0, it.ay - by1)) - vw;
      assert.ok(gap <= (LEAD_MAX[p.id] ?? 140), `${nm} fill ${fill} lymph ${lymph} must ${must ? [...must] : '-'}: ${p.id} stands ${Math.round(gap)} px from its dot`);
    }
  }
});
