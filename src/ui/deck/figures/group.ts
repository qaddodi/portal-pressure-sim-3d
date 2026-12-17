// A block's figures as one group in the Lecture notes (owner, 14 Dec 2026: "Timeline slides should get two figures beginning and end", "Slider slides ... multiple figures at set intervals
// of the slider", "Buttons slides should have all states"). A group is a textbook figure panel: panels lettered a, b, c in print order, drawn on one stage box at one scale, with one shared
// caption under them. This file is the whole contract between the threads that draw the figures and the page that prints them; pure, judged in node (tests/notes-figure-group.test.ts).
//
// Keys. The figures of a block are kept in the figures Map (talk/library.ts) under figKey(of, k): `<id>` for the first panel, `<id>#2`, `<id>#3` ... for the rest, in print order
// (the order a reader reads them: time forward, a slider's values rising, the buttons left to right). A block with one figure is `<id>` alone and prints as before; a group is 2 to FIG_MAX.
// Each panel is an ordinary figure SVG (svg.ts figureSvg, every panel of a group the same stage box so the scale is one), tagged with tagPanel: its short label and its lens.

/** The most panels a group prints (a slider's five steps, six buttons). */
export const FIG_MAX = 6;
/** The key a block's k-th figure (1 from the first) is kept under. */
export const figKey = (of: string, k: number): string => (k <= 1 ? of : `${of}#${k}`);
/** A panel's letter, by its place: a, b, c ... */
export const panelLetter = (i: number): string => 'abcdefghij'[i] ?? String(i + 1);
/** The longest a panel's label may be, characters: it stands in the shared caption, "a Day 0 · b Day 90". */
export const LABEL_MAX = 32;

const attr = (s: string): string => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const unattr = (s: string): string => s.replace(/&lt;/g, '<').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
const rootOf = (svg: string): string => /^<svg\b[^>]*>/.exec(svg)?.[0] ?? '';

export interface PanelTag {
  /** what the panel shows, in the notes' words, short ("Day 0", "Albumin 2.5 g/dL", "TIPS open"): never the app's words for a control */
  label?: string;
  /** the lens the panel is coloured by (its key prints under the group), or null */
  lens?: string | null;
}

/** The figure SVG with its panel tag on the root element (`data-panel`, `data-lens`); the tag a panel already carries is replaced. */
export function tagPanel(svg: string, t: PanelTag): string {
  const root = rootOf(svg);
  if (!root) return svg;
  let r = root.replace(/\sdata-panel="[^"]*"/, '').replace(/\sdata-lens="[^"]*"/, '');
  const label = (t.label ?? '').trim().slice(0, LABEL_MAX);
  r = r.replace(/>$/, `${label ? ` data-panel="${attr(label)}"` : ''}${t.lens ? ` data-lens="${attr(t.lens)}"` : ''}>`);
  return r + svg.slice(root.length);
}
/** What a compare panel is when it is not the slide's own case (states.ts `buttonStates`): another patient (a patient the slide's row names, or a button that sets the very thing the own button sets
 *  at another place).
 *  The caption says so after the panel's words: "Mid-stent stenosis (another patient)". */
export type OtherCase = 'patient';
export const OTHER_WORDS: Readonly<Record<OtherCase, string>> = { patient: 'another patient' };
/** The panel's mark as the figure carries it (`data-other`), or null for the slide's own case, a lens, a unit and a panel that no button made. */
export function readOther(svg: string): OtherCase | null {
  const v = /\sdata-other="([^"]*)"/.exec(rootOf(svg))?.[1];
  return v === 'patient' ? v : null;
}
/** A panel's words with its mark: "Mid (another patient)", before the reading's " · " where the words carry one. */
export const withOther = (label: string, other: OtherCase | null): string => {
  if (!other || !label) return label;
  const at = label.indexOf(' · ');
  const mark = ` (${OTHER_WORDS[other]})`;
  return at < 0 ? label + mark : label.slice(0, at) + mark + label.slice(at);
};

/** A panel's tag, read back from its SVG. */
export function readPanel(svg: string): { label: string; lens: string | null } {
  const root = rootOf(svg);
  return { label: unattr(/\sdata-panel="([^"]*)"/.exec(root)?.[1] ?? ''), lens: /\sdata-lens="([^"]*)"/.exec(root)?.[1] ?? null };
}

/** Which artery a figure's picture shows (scene/artery-shot.ts, read off the scene when the picture was drawn: in-app.ts drawFigure), on its root as `data-artery`; null for none. A printed
 *  scale key names it (handout.ts figKeyHTML, the owner's 14 Dec 2026 pick "Keep red, name it"). */
export type ArteryShown = 'artery' | 'arteriole';
export function tagArtery(svg: string, kind: ArteryShown | null): string {
  const root = rootOf(svg);
  if (!root) return svg;
  const r = root.replace(/\sdata-artery="[^"]*"/, '').replace(/>$/, kind ? ` data-artery="${kind}">` : '>');
  return r + svg.slice(root.length);
}
/** Which view and lens the figure was in when the picture was drawn (scene/api.ts figureView, lenses/store.ts: body, lobule, sinusoid or circuit; the lens id), on its root as `data-view` and
 *  `data-drawn-lens`. A figure's legend and key say what the picture shows, so they read these, never the view and lens its slide asks for: a slide's beats change both, and a camera that could
 *  not arrive leaves a picture that is not the slide's base scene (notes audit, 17 Dec 2026: Ascites Figs 3, 9 and 15 captioned "seen in section" under the whole abdomen). `data-lens` is the
 *  panel's tag (tagPanel) and is left to it. */
export type ViewShown = 'body' | 'lobule' | 'sinusoid' | 'circuit';
const VIEWS_SHOWN: readonly string[] = ['body', 'lobule', 'sinusoid', 'circuit'];
export function tagView(svg: string, view: string | null | undefined, lens?: string | null): string {
  const root = rootOf(svg);
  if (!root) return svg;
  let r = root.replace(/\sdata-view="[^"]*"/, '').replace(/\sdata-drawn-lens="[^"]*"/, '');
  r = r.replace(/>$/, `${view && VIEWS_SHOWN.includes(view) ? ` data-view="${view}"` : ''}${lens ? ` data-drawn-lens="${attr(lens)}"` : ''}>`);
  return r + svg.slice(root.length);
}
export function readView(svg: string): ViewShown | null {
  const v = /\sdata-view="([^"]*)"/.exec(rootOf(svg))?.[1];
  return v && VIEWS_SHOWN.includes(v) ? (v as ViewShown) : null;
}
export const readDrawnLens = (svg: string): string | null => /\sdata-drawn-lens="([^"]*)"/.exec(rootOf(svg))?.[1] ?? null;

export function readArtery(svg: string): ArteryShown | null {
  const v = /\sdata-artery="([^"]*)"/.exec(rootOf(svg))?.[1];
  return v === 'artery' || v === 'arteriole' ? v : null;
}

/** The block's figures in print order: its keys from the first on while each holds an SVG, at most FIG_MAX. A state that came out as the picture of another (a bare zero-size svg marked
 *  `data-same`, states.ts sameAs) is kept by the walk but never printed: the panels after it close up. */
export function panelsOf(figures: ReadonlyMap<string, string> | undefined, of: string): string[] {
  const out: string[] = [];
  for (let k = 1; k <= FIG_MAX; k++) {
    const svg = figures?.get(figKey(of, k));
    if (!svg || !svg.startsWith('<svg')) break;
    if (/\sdata-same=/.test(svg.slice(0, 240))) continue;
    out.push(svg);
  }
  return out;
}

/** How n panels stand: panels per row. Two and three stand in one row, four in two rows of two, five and six in two rows of three (a short last row is centred). */
export const colsOf = (n: number): number => (n <= 3 ? Math.max(1, n) : n === 4 ? 2 : 3);
/** The air between panels, as a share of the group's width, so the group scales as one (the page lays it as a picture). */
export const GAP_SHARE = 0.03;
/** A panel's width as a share of the group's width, a column of the grid; the group's height over its width, from the panels' shape (`aspect`, width over height). */
export function gridOf(n: number, aspect: number): { cols: number; rows: number; pw: number; gap: number; aspect: number } {
  const cols = colsOf(n), rows = Math.ceil(n / cols), pw = 1 / cols - GAP_SHARE;
  // (the rows' air under each, the last row's taken off again: the group ends at its last panel)
  const h = rows * (pw / aspect) + (rows - 1) * GAP_SHARE;
  return { cols, rows, pw, gap: GAP_SHARE, aspect: 1 / h };
}

/** The shape (width over height) of a figure SVG, from its viewBox, or 0. */
export function svgAspect(svg: string): number {
  const m = /^<svg\b[^>]*\sviewBox="-?[\d.]+ -?[\d.]+ ([\d.]+) ([\d.]+)"/.exec(svg);
  return m && Number(m[2]) > 0 ? Number(m[1]) / Number(m[2]) : 0;
}
/** The words of a group's shared caption: "a Day 0 · b Day 90"; a panel with no label is its letter alone ("a, b"). */
export function legendOf(labels: readonly string[]): string[] {
  return labels.map((l, i) => (l ? `${panelLetter(i)} ${l}` : panelLetter(i)));
}

/** The distinct lenses of a group's panels in order, each with the letters of the panels it colours (null lens: no key). */
export function lensesOf(lenses: readonly (string | null)[]): { lens: string; letters: string[] }[] {
  const out: { lens: string; letters: string[] }[] = [];
  lenses.forEach((l, i) => {
    if (!l) return;
    const e = out.find((x) => x.lens === l);
    if (e) e.letters.push(panelLetter(i)); else out.push({ lens: l, letters: [panelLetter(i)] });
  });
  return out;
}
