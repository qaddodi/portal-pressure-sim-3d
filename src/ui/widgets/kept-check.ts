// The settings a card's back keeps, checked when they are read back (Fable second card review, rec 60). They are kept on this device across builds, so a setting an older build saved
// (a vessel that is no longer one the probe can sample, a view or a window that was renamed, a lab value that is no longer a choice) would reach a card or a back that cannot draw it, at
// every start. Each kept setting is checked against the choices its back offers today; one that is not a choice falls back to its default, and the rest of that card's settings stand.
// Pure: node judges it (tests/widget-kept-check.test.ts).
import { DOPPLER_MODES } from '../tests/doppler/copied/doppler-colours.copied.js';
import { WINDOWS, type DopMode } from '../tests/doppler/model.ts';
import { VESSEL_GROUPS } from './vessel-groups.ts';
import { HE_CHOICES, LAB_CHOICES, type ScoreLabs } from './scores-live.ts';
import { SWEEPS } from './decide-tools.ts';
import { STENT_VIEWS } from './stent.tsx';
import { DEFAULT_TUNE, type Tunes } from './store.ts';
import { LIVE_PATHS } from '../charts/path/model.ts';

const obj = (x: unknown): Record<string, unknown> | null => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : null);
/** `v` when it is one of `ok`, else `d`. */
function oneOf<T>(v: unknown, ok: readonly T[], d: T): T { return ok.includes(v as T) ? (v as T) : d; }

const MODES = (DOPPLER_MODES as { id: DopMode }[]).map((m) => m.id);
const VESSELS = VESSEL_GROUPS.flatMap((g) => g.vessels.map((v) => v.id));
const STENTS = ['TIPS', 'DIPS'] as const;

/** The kept settings as the backs offer them today: an unknown card's settings are dropped, an unknown setting is its default. Returns `raw` itself when every setting stands. */
export function checkTunes(raw: unknown): Tunes {
  const t = obj(raw);
  if (!t) return {};
  const out: Tunes = {};
  const d = DEFAULT_TUNE;
  const dop = obj(t.doppler), fib = obj(t.fibroscan), endo = obj(t.endoscopy), lum = obj(t.lumen), st = obj(t.stent), sc = obj(t.scores), wi = obj(t.whatif), fl = obj(t.flows), pa = obj(t.path);
  if (dop) {
    out.doppler = {
      mode: oneOf(dop.mode, MODES, d.doppler.mode),
      invert: typeof dop.invert === 'boolean' ? dop.invert : d.doppler.invert,
      sweep: oneOf(dop.sweep, WINDOWS, d.doppler.sweep),
    };
  }
  if (fib) out.fibroscan = { organ: oneOf(fib.organ, ['liver', 'spleen'] as const, d.fibroscan.organ) };
  if (endo) out.endoscopy = { view: oneOf(endo.view, ['scope', 'wall'] as const, d.endoscopy.view) };
  if (lum) out.lumen = { vessel: oneOf(lum.vessel, VESSELS, d.lumen.vessel) };
  if (st) out.stent = { stent: oneOf(st.stent, STENTS, d.stent.stent), view: oneOf(st.view, STENT_VIEWS.map((v) => v[0]), d.stent.view) };
  if (sc) {
    const labs: ScoreLabs = {};
    for (const k of Object.keys(LAB_CHOICES) as (keyof typeof LAB_CHOICES)[]) if ((LAB_CHOICES[k] as readonly number[]).includes(sc[k] as number)) labs[k] = sc[k] as number;
    if (HE_CHOICES.some(([v]) => v === sc.he)) labs.he = sc.he as ScoreLabs['he'];
    out.scores = labs;
  }
  if (fl) out.flows = { show: oneOf(fl.show, ['goes', 'comes'] as const, d.flows.show) };
  if (pa) out.path = { of: oneOf(pa.of, ['auto', ...LIVE_PATHS] as const, d.path.of) };
  if (wi) out.whatif = { sweep: oneOf(wi.sweep, SWEEPS.map((s) => s[0]), d.whatif.sweep) };
  return JSON.stringify(out) === JSON.stringify(t) ? (t as Tunes) : out;
}
