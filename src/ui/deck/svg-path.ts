// An SVG path's `d` read as the few steps a PDF draws (Print notes' figures and charts drawn as shapes, notes-svg-pdf.ts): every command, relative or absolute, becomes a move, a line,
// a cubic curve or a close, in absolute coordinates. Quadratic curves are raised to cubics and arcs are cut into cubics of at most a quarter turn. Pure.

export type PathStep = { k: 'M' | 'L'; x: number; y: number } | { k: 'C'; x1: number; y1: number; x2: number; y2: number; x: number; y: number } | { k: 'Z' };

const ARGS: Record<string, number> = { m: 2, l: 2, h: 1, v: 1, c: 6, s: 4, q: 4, t: 2, a: 7, z: 0 };

/** The tokens of a path: command letters and numbers (an arc's flags may be written without a space: `a1 1 0 011 1`). */
function tokens(d: string): (string | number)[] {
  const out: (string | number)[] = [];
  const re = /([MmLlHhVvCcSsQqTtAaZz])|([-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(d))) out.push(m[1] ?? Number(m[2]));
  return out;
}

/** The steps of path `d`, or null when it cannot be read (the caller draws the figure as a picture instead). */
export function pathSteps(d: string): PathStep[] | null {
  const t = tokens(d), out: PathStep[] = [];
  let i = 0, cmd = '', x = 0, y = 0, sx = 0, sy = 0, cx = 0, cy = 0, qx = 0, qy = 0, last = '';
  const num = (): number => { const v = t[i++]; if (typeof v !== 'number') throw new Error('a number was wanted'); return v; };
  try {
    while (i < t.length) {
      if (typeof t[i] === 'string') cmd = t[i++] as string;
      else if (!cmd) return null;
      const lc = cmd.toLowerCase(), rel = cmd !== cmd.toUpperCase(), n = ARGS[lc];
      if (n === undefined) return null;
      if (lc === 'z') { out.push({ k: 'Z' }); x = sx; y = sy; last = 'z'; continue; }
      const ox = rel ? x : 0, oy = rel ? y : 0;
      if (lc === 'm') {
        x = ox + num(); y = oy + num(); sx = x; sy = y; out.push({ k: 'M', x, y });
        cmd = rel ? 'l' : 'L'; last = 'm'; continue;
      }
      if (lc === 'l') { x = ox + num(); y = oy + num(); out.push({ k: 'L', x, y }); }
      else if (lc === 'h') { x = ox + num(); out.push({ k: 'L', x, y }); }
      else if (lc === 'v') { y = oy + num(); out.push({ k: 'L', x, y }); }
      else if (lc === 'c' || lc === 's') {
        let x1: number, y1: number;
        if (lc === 'c') { x1 = ox + num(); y1 = oy + num(); } else { x1 = last === 'c' || last === 's' ? 2 * x - cx : x; y1 = last === 'c' || last === 's' ? 2 * y - cy : y; }
        const x2 = ox + num(), y2 = oy + num(), ex = ox + num(), ey = oy + num();
        out.push({ k: 'C', x1, y1, x2, y2, x: ex, y: ey }); cx = x2; cy = y2; x = ex; y = ey;
      } else if (lc === 'q' || lc === 't') {
        let px: number, py: number;
        if (lc === 'q') { px = ox + num(); py = oy + num(); } else { px = last === 'q' || last === 't' ? 2 * x - qx : x; py = last === 'q' || last === 't' ? 2 * y - qy : y; }
        const ex = ox + num(), ey = oy + num();
        out.push({ k: 'C', x1: x + (2 / 3) * (px - x), y1: y + (2 / 3) * (py - y), x2: ex + (2 / 3) * (px - ex), y2: ey + (2 / 3) * (py - ey), x: ex, y: ey });
        qx = px; qy = py; x = ex; y = ey;
      } else if (lc === 'a') {
        const rx = num(), ry = num(), rot = num(), large = num(), sweep = num(), ex = ox + num(), ey = oy + num();
        out.push(...arcSteps(x, y, rx, ry, rot, !!large, !!sweep, ex, ey));
        x = ex; y = ey;
      }
      last = lc;
    }
  } catch { return null; }
  return out;
}

/** An SVG arc as cubic curves (the endpoint form turned to the centre form, SVG 1.1 appendix F.6), each at most a quarter turn. */
function arcSteps(x0: number, y0: number, rx0: number, ry0: number, rotDeg: number, large: boolean, sweep: boolean, x: number, y: number): PathStep[] {
  if (x0 === x && y0 === y) return [];
  let rx = Math.abs(rx0), ry = Math.abs(ry0);
  if (!rx || !ry) return [{ k: 'L', x, y }];
  const phi = (rotDeg * Math.PI) / 180, cos = Math.cos(phi), sin = Math.sin(phi);
  const dx = (x0 - x) / 2, dy = (y0 - y) / 2, x1 = cos * dx + sin * dy, y1 = -sin * dx + cos * dy;
  const lam = (x1 * x1) / (rx * rx) + (y1 * y1) / (ry * ry);
  if (lam > 1) { rx *= Math.sqrt(lam); ry *= Math.sqrt(lam); }
  const num = rx * rx * ry * ry - rx * rx * y1 * y1 - ry * ry * x1 * x1, den = rx * rx * y1 * y1 + ry * ry * x1 * x1;
  const k = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, num / den));
  const cxp = (k * rx * y1) / ry, cyp = (-k * ry * x1) / rx;
  const cx = cos * cxp - sin * cyp + (x0 + x) / 2, cy = sin * cxp + cos * cyp + (y0 + y) / 2;
  const ang = (ux: number, uy: number, vx: number, vy: number): number => Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
  const t1 = ang(1, 0, (x1 - cxp) / rx, (y1 - cyp) / ry);
  let dt = ang((x1 - cxp) / rx, (y1 - cyp) / ry, (-x1 - cxp) / rx, (-y1 - cyp) / ry);
  if (!sweep && dt > 0) dt -= 2 * Math.PI; else if (sweep && dt < 0) dt += 2 * Math.PI;
  const n = Math.max(1, Math.ceil(Math.abs(dt) / (Math.PI / 2))), step = dt / n, h = (4 / 3) * Math.tan(step / 4), out: PathStep[] = [];
  const at = (t: number): [number, number] => [cx + rx * Math.cos(t) * cos - ry * Math.sin(t) * sin, cy + rx * Math.cos(t) * sin + ry * Math.sin(t) * cos];
  const tan = (t: number): [number, number] => [-rx * Math.sin(t) * cos - ry * Math.cos(t) * sin, -rx * Math.sin(t) * sin + ry * Math.cos(t) * cos];
  for (let s = 0; s < n; s++) {
    const a = t1 + s * step, b = a + step, [ax, ay] = at(a), [bx, by] = at(b), [tax, tay] = tan(a), [tbx, tby] = tan(b);
    const end = s === n - 1 ? [x, y] : [bx, by];
    out.push({ k: 'C', x1: ax + h * tax, y1: ay + h * tay, x2: bx - h * tbx, y2: by - h * tby, x: end[0]!, y: end[1]! });
  }
  return out;
}
