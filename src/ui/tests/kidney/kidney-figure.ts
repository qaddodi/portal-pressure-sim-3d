// The atlas kidney of the Kidney pane's Sodium picture (Mohammad's pick, round 14 mock 3, 7 Dec 2026; docs/approved/kidney-card.md): a coronal cut in the anatomy plate's kidney tones
// (--og-kidney-1/2/3), drawn in a 100 x 160 box with the hilum at the right, or mirrored (`flip`) for the left kidney the figure models, its light still from the top left. Pure: an SVG string.
// Drawn from the mock's own script (/mnt/project-files/mocks/kidney-test-card/kidney-fig.mjs), so the pane is the picture he picked.
const OUT = 'M52,4 C22,4 4,36 4,80 C4,124 22,156 52,156 C76,156 94,140 92,120 C90,106 74,100 71,92 C68,85 68,75 71,68 C74,60 90,54 92,40 C94,20 76,4 52,4 Z';
const HILUM = { x: 74, y: 80 };
const C = { x: 72, y: 80 }, E = { x: 44, y: 80, rx: 31, ry: 60 };
const ANG = [128, 147, 165, 182, 199, 217, 236];
const F1 = 'var(--og-kidney-1)', F2 = 'var(--og-kidney-2)', F3 = 'var(--og-kidney-3)', URINE = 'var(--urine)';
function ray(th: number): { c: number; s: number; t: number } {
  const c = Math.cos(th * Math.PI / 180), s = Math.sin(th * Math.PI / 180), dx = C.x - E.x, dy = C.y - E.y;
  const a = (c / E.rx) ** 2 + (s / E.ry) ** 2, b = 2 * (dx * c / E.rx ** 2 + dy * s / E.ry ** 2), cc = (dx / E.rx) ** 2 + (dy / E.ry) ** 2 - 1;
  return { c, s, t: (-b + Math.sqrt(b * b - 4 * a * cc)) / (2 * a) };
}
const P = (th: number, t: number): [number, number] => { const r = ray(th); return [C.x + t * r.c, C.y + t * r.s]; };

/** The kidney's cut face at (X, Y), `sc` px per unit, `id` unique in the document (its clip paths). The hilum is at X + 26 sc when flipped, X + 74 sc when not; its middle at Y + 80 sc. */
export function kidneySvg(X: number, Y: number, sc: number, id: string, flip = false): string {
  const inner = kidney0(X, Y, sc, id, flip);
  return flip ? `<g transform="translate(${(2 * X + 100 * sc).toFixed(2)},0) scale(-1,1)">${inner}</g>` : inner;
}
function kidney0(X: number, Y: number, sc: number, id: string, lightRight: boolean): string {
  const n = (v: number): string => v.toFixed(2), g = (x: number, y: number): string => `${n(X + x * sc)},${n(Y + y * sc)}`, W = (u: number): string => n(u * sc);
  const tr = `transform="translate(${X},${Y}) scale(${sc})"`, sw = (px: number): string => (px / sc).toFixed(3), step = 3;
  let o = `<defs><clipPath id="${id}"><path d="${OUT}" ${tr}/></clipPath><clipPath id="${id}x"><rect x="${n(X + (HILUM.x - 8) * sc)}" y="${Y}" width="${W(20)}" height="${W(160)}"/></clipPath></defs>`;
  // the face: the shaded tone, the light face a hard cel step up and toward the light
  o += `<path d="${OUT}" ${tr} fill="${F2}"/>`;
  o += `<g clip-path="url(#${id})"><path d="${OUT}" transform="translate(${n(X + (lightRight ? step : -step) * sc)},${n(Y - (step - 1) * sc)}) scale(${sc})" fill="${F1}"/></g>`;
  // the urinary space under the pyramids: a cup at each papilla, the band joining them, the pelvis
  const cups = ANG.map((th) => { const [ax, ay] = P(th, 20), [bx, by] = P(th, 25.5); return `M${g(ax, ay)} L${g(bx, by)}`; }).join(' ');
  const [u1x, u1y] = P(ANG[0]!, 18), [u2x, u2y] = P(ANG[ANG.length - 1]!, 18), [umx, umy] = P(182, 18);
  const band = `M${g(u1x, u1y)} Q${g(umx - 4, umy)} ${g(u2x, u2y)}`;
  const pelvis = `M${g(C.x - 16, C.y - 13)} C${g(C.x - 6, C.y - 14)} ${g(C.x + 1, C.y - 4)} ${g(HILUM.x + 6, C.y - 3)}`
    + ` L${g(HILUM.x + 6, C.y + 3)} C${g(C.x + 1, C.y + 4)} ${g(C.x - 6, C.y + 14)} ${g(C.x - 16, C.y + 13)} Q${g(C.x - 21, C.y)} ${g(C.x - 16, C.y - 13)} Z`;
  const urine = (ink: string, wd: number): string => `<path d="${cups}" stroke="${ink}" stroke-width="${W(7.5 + wd)}" stroke-linecap="round" fill="none"/>`
    + `<path d="${band}" stroke="${ink}" stroke-width="${W(7 + wd)}" stroke-linecap="round" fill="none"/>`;
  o += urine(F3, 1.4) + `<path d="${pelvis}" fill="${URINE}" stroke="${F3}" stroke-width="${W(0.7)}"/>` + urine(URINE, 0) + `<path d="${pelvis}" fill="${URINE}"/>`;
  // the medullary pyramids, each a cone with its papilla in its cup; the renal columns of cortex between them
  for (const th of ANG) {
    const d = 7.2, tb1 = ray(th - d).t, tb2 = ray(th + d).t, tm = ray(th).t, ta = 25.5;
    const [p1x, p1y] = P(th - 3.4, ta), [p2x, p2y] = P(th + 3.4, ta), [px, py] = P(th, ta - 3);
    const [l1x, l1y] = P(th - d, tb1 - 1), [l2x, l2y] = P(th + d, tb2 - 1), [mx, my] = P(th, tm + 2);
    const [s1x, s1y] = P(th - d * 0.55, (tb1 + ta) / 2), [s2x, s2y] = P(th + d * 0.55, (tb2 + ta) / 2);
    const cone = `M${g(p1x, p1y)} Q${g(s1x, s1y)} ${g(l1x, l1y)} Q${g(mx, my)} ${g(l2x, l2y)} Q${g(s2x, s2y)} ${g(p2x, p2y)} Q${g(px, py)} ${g(p1x, p1y)} Z`;
    o += `<path d="${cone}" fill="${F2}" stroke="${F3}" stroke-width="1" stroke-linejoin="round"/>`;
    for (const f of [-0.45, 0, 0.45]) {
      const [bx, by] = P(th + f * d, ray(th + f * d).t - 2.5), [cx, cy] = P(th + f * 2, ta + 2.5);
      o += `<path d="M${g(bx, by)} L${g(cx, cy)}" stroke="${F3}" stroke-opacity=".3" stroke-width="0.8"/>`;
    }
  }
  // the capsule, then the pelvis leaving through the hilum over it
  o += `<path d="${OUT}" ${tr} fill="none" stroke="${F3}" stroke-width="${sw(2.2)}"/>`;
  o += `<path d="${pelvis}" fill="${URINE}" stroke="${F3}" stroke-width="1.2" clip-path="url(#${id}x)"/>`;
  return o;
}
