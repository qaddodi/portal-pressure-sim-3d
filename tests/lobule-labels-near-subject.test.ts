// A lobule name stands near what it names (iPhone, 30 Nov: "Central vein 5.2" at the hexagon's top edge on a 144 px leader, "Sinusoids 7.3" off the bottom-left corner).
// Root cause: the central vein's `clearLines` pass took any spot wholly clear of the lines at any distance (CV_REACH 300 px), and a plate that fills the screen has none near, and every other
// name paid 8 per line its box crossed against 0.2 per px of leader, so a far spot outside the rim beat one beside the dot. Now a clear spot counts only within CLEAR_NEAR, and crossings are capped (LINE_CAP).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildLobule } from '../src/scene/lobule/geometry.ts';
import { buildLobuleCaptions } from '../src/scene/lobule/captions.ts';
import { solve } from '../src/scene/labels/solver.ts';
import { budgetTable } from './budgets.ts';

const net = buildLobule();
const SIZES: [string, number, number][] = [['iPhone 393', 393, 852], ['iPhone 375', 375, 667], ['iPhone Plus 430', 430, 932], ['iPad portrait', 820, 1180], ['iPad landscape', 1180, 820], ['Mac', 1440, 900]];
const FILLS = [0.46, 0.4, 0.3];   // the hexagon's corner-to-centre as a share of the shorter side's width: zoomed out to full width, and wider views
const LEAD_MAX = budgetTable(import.meta.url, 'LEAD_MAX');   // px from the dot to the box: the central vein and sinusoids stand close; the tract names reach as far as the original (LOBULE_REACH 140)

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
      assert.ok(gap <= (LEAD_MAX[p.id] ?? LEAD_MAX.default!), `${nm} fill ${fill} lymph ${lymph} must ${must ? [...must] : '-'}: ${p.id} stands ${Math.round(gap)} px from its dot`);
    }
  }
});

// Desktop (Mac, 30 Nov capture): the plate fills the height, not the width. Every name that has its dot in view is placed (none missing), none on another, all near.
const DESK: [string, number, number][] = [['Mac 1440', 1440, 900], ['Mac 1512', 1512, 982], ['HD', 1920, 1080], ['Mac capture', 2000, 1125], ['wide', 2560, 1440], ['short', 1280, 720]];
test('desktop: every name is placed, none lies on another, each stands near its dot', () => {
  for (const [nm, w, h] of DESK) for (const rf of [0.4, 0.44, 0.48]) for (const mir of [1, -1]) for (const lymph of [false, true]) for (const dock of [60, 100]) {
    const R = rf * h, cx = w / 2, cy = h * 0.475, vw = { x0: 0, y0: 60, x1: w, y1: h - dock };
    const proj = (x: number, y: number): [number, number] => [cx + mir * x * R, cy + y * R];
    const inView = (x: number, y: number) => x > vw.x0 + 64 && x < vw.x1 - 64 && y > vw.y0 + 64 && y < vw.y1 - 64;
    const c = buildLobuleCaptions({ proj, vp: { w, h }, measure: (t: string) => t.length * 7, net, layers: { zones: false, lymph }, unit: false, inView });
    const out = solve({ items: c.items, view: vw, blockers: [], lines: c.lines, keep: c.keep });
    const tag = `${nm} rf ${rf} mir ${mir} lymph ${lymph} dock ${dock}`;
    assert.deepEqual(c.items.filter((i) => !out.placed.some((p) => p.id === i.id)).map((i) => i.id), [], `${tag}: names missing`);
    const bx = out.placed.map((p) => { const i = c.items.find((x) => x.id === p.id)!; return { id: p.id, x0: i.ax + p.dx, y0: i.ay + p.dy, x1: i.ax + p.dx + p.w, y1: i.ay + p.dy + p.h, gap: Math.hypot(Math.max(i.ax + p.dx - i.ax, 0, i.ax - (i.ax + p.dx + p.w)), Math.max(p.dy, 0, -(p.dy + p.h))) - (i.vw ?? 0) }; });
    for (let i = 0; i < bx.length; i++) {
      assert.ok(bx[i]!.gap <= (LEAD_MAX[bx[i]!.id] ?? LEAD_MAX.default!), `${tag}: ${bx[i]!.id} stands ${Math.round(bx[i]!.gap)} px away`);
      for (let j = i + 1; j < bx.length; j++) { const a = bx[i]!, b = bx[j]!; assert.ok(a.x1 <= b.x0 || b.x1 <= a.x0 || a.y1 <= b.y0 || b.y1 <= a.y0, `${tag}: ${a.id} and ${b.id} overlap`); }
    }
  }
});
