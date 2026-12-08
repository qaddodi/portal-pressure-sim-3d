// The Lobule's zone marks as DOM (zone-marks.ts holds where they stand): three bold numbers in the step numbers' look and two arrows between them in the labels' line, each wearing the labels' halo.
// Built once; a frame writes only transform and opacity (the shaft is drawn by scaleX, as the step leaders are, so nothing is laid out per frame), and the marks fade with the captions' own gate
// and ease out when a card covers one or the camera leaves the three in view, never pop.
import { ZONE_ARROW, type ZoneMarkPlan } from './zone-marks.ts';

const HEAD = ZONE_ARROW.head, HW = ZONE_ARROW.halfHead;
/** The head, tip at the origin and pointing along +x. */
const HEAD_PATH = `M0 0L${-HEAD} ${-HW}L${-HEAD * 0.78} 0L${-HEAD} ${HW}Z`;
/** How fast the marks ease toward their goal (a time constant, ms). */
const EASE_MS = 110;

interface Arrow { shaft: HTMLElement; head: HTMLElement; txS: string; txH: string }

export class ZoneMarksDom {
  private readonly nums: HTMLElement[] = [];
  private readonly arrows: Arrow[] = [];
  private readonly tx: string[] = [];
  private level = 0;
  private shown = false;
  private easing = false;
  private readonly root: HTMLElement;

  constructor(root: HTMLElement) {
    this.root = root;
    for (let i = 0; i < 3; i++) {
      const n = document.createElement('b'); n.className = 'zm-n'; n.textContent = String(i + 1); n.setAttribute('aria-hidden', 'true');
      root.appendChild(n); this.nums.push(n); this.tx.push('');
    }
    for (let i = 0; i < 2; i++) {
      const shaft = document.createElement('i'); shaft.className = 'zm-s';
      const head = document.createElement('i'); head.className = 'zm-h';
      const w = HEAD + 8, h = 2 * HW + 8;
      head.innerHTML = `<svg width="${w}" height="${h}" viewBox="${-HEAD - 4} ${-HW - 4} ${w} ${h}" style="left:${-HEAD - 4}px;top:${-HW - 4}px" aria-hidden="true"><path d="${HEAD_PATH}"/></svg>`;
      root.appendChild(shaft); root.appendChild(head); this.arrows.push({ shaft, head, txS: '', txH: '' });
    }
  }

  /** True while the marks are still easing (the caller keeps its clock hold). */
  get busy(): boolean { return this.easing; }

  /** One frame. `plan` is where the marks stand now (null when the slide does not ask for them), `goal` how visible they should be (0 to 1: the captions' own fade, 0 when they may not show). */
  paint(dt: number, plan: ZoneMarkPlan | null, goal: number): void {
    const want = plan ? goal : 0;
    const k = 1 - Math.exp(-dt / EASE_MS);
    this.level = Math.abs(want - this.level) < 0.004 ? want : this.level + (want - this.level) * k;
    this.easing = this.level !== want;
    const on = this.level > 0.004;
    if (!on) {
      if (this.shown) { this.shown = false; for (const e of this.all()) { e.style.opacity = '0'; e.removeAttribute('data-on'); } }
      return;
    }
    if (!plan) return;
    this.shown = true;
    const op = String(Math.round(this.level * 1000) / 1000);
    plan.nums.forEach((p, i) => {
      const e = this.nums[i]!, t = `translate3d(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px,0) translate(-50%,-50%)`;
      if (this.tx[i] !== t) { this.tx[i] = t; e.style.transform = t; }
      e.style.opacity = op; e.setAttribute('data-on', '');
    });
    plan.arrows.forEach((a, i) => {
      const r = this.arrows[i]!, ang = (a.angle * 180) / Math.PI;
      const body = Math.max(0, a.len - HEAD * 0.6);
      const ts = `translate3d(${a.x0.toFixed(1)}px,${a.y0.toFixed(1)}px,0) rotate(${ang.toFixed(2)}deg) scaleX(${body.toFixed(2)})`;
      const th = `translate3d(${a.x1.toFixed(1)}px,${a.y1.toFixed(1)}px,0) rotate(${ang.toFixed(2)}deg)`;
      if (r.txS !== ts) { r.txS = ts; r.shaft.style.transform = ts; }
      if (r.txH !== th) { r.txH = th; r.head.style.transform = th; }
      r.shaft.style.opacity = op; r.head.style.opacity = op; r.shaft.setAttribute('data-on', ''); r.head.setAttribute('data-on', '');
    });
  }

  private all(): HTMLElement[] { return [...this.nums, ...this.arrows.flatMap((a) => [a.shaft, a.head])]; }
  dispose(): void { for (const e of this.all()) e.remove(); }
}
