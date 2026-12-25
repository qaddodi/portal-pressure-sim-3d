// "Save figure": the figure drawn for paper, named, laid out, and handed over as a PNG or TIFF at 600 dpi (a share sheet on an iPhone or iPad, a download elsewhere).
import { nextTask } from '../../clock/idle.ts';
import { engine } from '../../engine/boot.ts';
import { latest, shownParams, useEngine, patient as engPatient } from '../../engine/index.ts';
import { NODES } from '../../engine/hales/portal/topology.js';
import { healthyFrame, type HealthyProfile } from '../../scene/twin/twin.ts';
import { UI } from '../strings.generated.ts';
import { useShell } from '../shell/store.ts';
import { isCustomCase } from '../action/case-name.ts';
import { copyText } from '../shell/copy-text.ts';
import { saveBlob } from '../deck/download.ts';
import { deliverWay } from '../capture/capture-model.ts';
import { pngWithDpi, pngWithSrgb } from '../capture/png-text.ts';
import { pictureEncoder, pageEncode } from '../capture/picture-encoder.ts';
import { PAPER, usePaper, type PaperChoice } from './options.ts';
import { MARKS, PRESSURE_KEYS } from './marks.ts';
import { DPI, WIDTH_MM, layout, type Anchor, type PanelIn } from './layout.ts';
import { compose, inkBounds, measurer, union } from './compose.ts';
import { drawFigures, type Drawn } from './render.ts';
import { gradients, legendText } from './legend.ts';
import { stentedBy } from '../../engine/hv-flag.ts';
import { tiff } from './tiff.ts';

const say = (text: string, tone?: 'info' | 'bad', action?: { label: string; run: () => void }, sticky?: boolean) => useShell.getState().say(text, tone, action, sticky);
const nodeIx = new Map((NODES as { id: string }[]).map((n, i) => [n.id, i]));
const one = (v: number): string => v.toFixed(1);

/** What one drawn figure names, as shares of the crop. */
export function anchorsOf(d: Pick<Drawn, 'at'>, labels: PaperChoice['labels'], f: { P: ArrayLike<number> }, crop: { x: number; y: number; w: number; h: number }): Anchor[] {
  if (labels === 'none') return [];
  return MARKS.flatMap((m): Anchor[] => {
    const p = d.at.get(m.key);
    if (!p) return [];
    if (labels === 'pressures' ? !PRESSURE_KEYS.includes(m.key) : m.key === 'SIN_R' || m.key === 'IVCI') return [];
    const text = labels === 'pressures' ? `${m.short ?? m.name} ${one(f.P[nodeIx.get(m.node!)!]!)}` : m.name;
    return [{ key: m.key, text, x: (p.x - crop.x) / crop.w, y: (p.y - crop.y) / crop.h, ...(m.area ? { area: true } : {}) }];
  });
}

const patientName = (): string | null => {
  const id = useEngine.getState().presetId ?? useShell.getState().patientId;
  return isCustomCase(id, engPatient.params) ? null : UI.presets.find((p) => p.id === id)?.label ?? null;
};
const two = (n: number): string => String(n).padStart(2, '0');
const stamp = (d: Date): string => `${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}-${two(d.getHours())}${two(d.getMinutes())}${two(d.getSeconds())}`;

export interface Figure { canvas: HTMLCanvasElement; legend: string }

/** The finished figure for `c`, with the legend that goes under it in the manuscript. Null before the model has a patient. */
export async function makeFigure(c: PaperChoice): Promise<Figure | null> {
  const frame = latest.frame;
  if (!frame) return null;
  const who = { frame, params: shownParams() }, name = patientName();
  // lint-ok unsafe-cast: the host's answer to healthyProfile, typed as scene/twin/split.ts reads it
  const healthy = await engine().request({ type: 'healthyProfile' }) as unknown as HealthyProfile;
  const reference = healthyFrame(healthy), pair = c.panels === 'healthy';
  const drawn = await drawFigures(who, healthy, reference, pair);
  const frames = pair ? [reference, frame] : [frame];
  const crop = union(drawn.map((d) => inkBounds(d.canvas)));
  // (a stented patient's pair prints no HVPG in either panel)
  const stented = stentedBy(who.params);
  const under = (f: typeof frame, i: number): string => {
    const ppg = (f.metrics as { ppg?: number } | undefined)?.ppg ?? f.P[nodeIx.get('CONF')!]! - f.P[nodeIx.get('IVCS')!]!;
    const patientPanel = !pair || i === 1;
    return gradients(f.metrics, ppg, patientPanel ? who.params : null, stented && !patientPanel);
  };
  const panels: PanelIn[] = drawn.map((d, i) => ({
    ...(pair ? { letter: 'AB'[i]! } : {}), ...(c.labels === 'pressures' ? { under: under(frames[i]!, i) } : {}), anchors: anchorsOf(d, c.labels, frames[i]!, crop),
  }));
  const page = layout({ widthMm: WIDTH_MM[c.width], aspect: crop.w / crop.h, panels, labels: c.labels, scale: c.labels === 'pressures', measure: await measurer() });
  const used = [...panels.flatMap((p) => p.anchors.map((a) => a.text)), ...panels.map((p) => p.under ?? '')];
  return { canvas: compose(page, drawn.map((d) => d.canvas), crop), legend: legendText({ panels: c.panels, labels: c.labels, patient: name, used }) };
}

async function fileOf(fig: Figure, kind: PaperChoice['file']): Promise<Blob | null> {
  if (kind === 'tiff') {
    const { width: w, height: h } = fig.canvas, rgba = fig.canvas.getContext('2d')!.getImageData(0, 0, w, h).data;
    return new Blob([await tiff(rgba, w, h, DPI, nextTask) as BlobPart], { type: 'image/tiff' });
  }
  const png = (await pictureEncoder.encode(fig.canvas, 'image/png').bytes) ?? (await pageEncode(fig.canvas, 'image/png'));
  return png ? new Blob([pngWithDpi(pngWithSrgb(png), DPI) as BlobPart], { type: 'image/png' }) : null;
}

function copyLegend(text: string): void {
  void copyText(text).then((ok) => say(ok ? PAPER.copied : PAPER.copyFailed, ok ? 'info' : 'bad'));
}

/** Draw the figure the choices ask for and hand it over. */
export async function saveFigure(): Promise<void> {
  const { busy, set, width, panels, labels, file: kind } = usePaper.getState();
  if (busy) return;
  set({ busy: true });
  try {
    say(PAPER.saving, 'info', undefined, true);   // (stays until the figure is ready: drawing takes a while)
    pictureEncoder.warm();
    const fig = await makeFigure({ width, panels, labels, file: kind });
    const blob = fig && await fileOf(fig, kind);
    if (!fig || !blob) { say(PAPER.failed, 'bad'); return; }
    const id = useEngine.getState().presetId ?? useShell.getState().patientId ?? 'patient';
    const name = `portal-pressure-figure-${id}-${stamp(new Date())}.${kind === 'png' ? 'png' : 'tif'}`;
    const legend = { label: PAPER.copyLegend, run: () => copyLegend(fig.legend) };
    const download = (): void => { saveBlob(blob, name, 10000); say(PAPER.saved, 'info', legend); };
    const file = new File([blob], name, { type: blob.type });
    if (deliverWay({ touchPoints: navigator.maxTouchPoints || 0, canShareFiles: !!navigator.canShare?.({ files: [file] }) }) === 'download') { download(); return; }
    const share = (again: () => void): void => {
      navigator.share({ files: [file] }).then(() => say(PAPER.shared, 'info', legend), (e: unknown) => {
        if ((e as { name?: string })?.name === 'AbortError') say(PAPER.notShared, 'info', legend);
        else again();
      });
    };
    // (drawing takes longer than a tap's permission lasts on an iPhone: the picture then waits for one more tap)
    share(() => say(PAPER.ready, 'info', { label: PAPER.share, run: () => share(download) }));
  } catch (e) {
    console.warn('[paper figure] could not be drawn', e);
    say(PAPER.failed, 'bad');
  } finally { usePaper.getState().set({ busy: false }); }
}
