import { useContext, useMemo, useRef } from 'react';
import { Chart, ChartEnv } from '../Chart.tsx';
import { useUi } from '../../ui-store.ts';
import type { Fingerprint } from '../fmt.ts';
import { pendingFrame, WAIT_WORDS } from '../fit.ts';
import { pathFrame } from './frame.ts';
import { pathPatient, phoneLayout, readsModel } from './data.ts';
import { pathWords } from './model.ts';
import '../charts.css';

export interface PathProps {
  /** the algorithm: 'first-visit' | 'bleed' | 'gastric' | 'ascites' | 'stopcarv' | 'holdcarv' | 'secprop' | 'psvdscope' | 'pvtocc' | 'pvtdur' | 'psvdscore' | 'recomp' | 'pvtgrid' | 'ladder' */
  of?: string;
  /** the slide's own facts: { lsm, plt, bmi, ant, ssm } | { src, cp, active, hvpg, ctrl, fit } | the answers of a score card, grid or ladder */
  patient?: Record<string, unknown> | null;
  /** the model's readings (the tiles' keys: lsm, plt, ssm, hvpg), which replace the slide's own where it has them */
  fp?: Fingerprint | null;
  /** the tile keys the card's header row already shows, left out of the patient's numbers */
  tiled?: ReadonlySet<string>;
  /** the room the card has for its picture, px (the rows stand closer when the picture is taller) */
  room?: number;
  /** the shown state has the patient taking carvedilol: the stopping chart then has no HVPG measured off it (data.ts pathPatient) */
  onDrug?: boolean;
}

/** The guideline path card for a slide: a Baveno VIII (or AASLD) flowchart, or a score card, grid or ladder, with the patient's own path lit. A phone or an iPad held upright gets the small map with one reading. */
export function PathCard({ of = 'first-visit', patient = null, fp = null, tiled, room, onDrug = false }: PathProps) {
  const env = useContext(ChartEnv), app = useUi((s) => s.device), phone = phoneLayout(env?.device ?? app);
  const p = useMemo(() => pathPatient(of, patient, fp, onDrug), [of, patient, fp, onDrug]);
  const waiting = !fp && readsModel(of, patient, onDrug);
  // (the room the card landed with picks its form once; the screen's size, or another algorithm, starts it again)
  const landed = useRef<{ k: string; room: number } | null>(null), vp = useUi((st) => st.vp), lk = `${of}|${phone}|${vp.w}x${vp.h}`;
  if (room && room > 0 && (!landed.current || landed.current.k !== lk)) landed.current = { k: lk, room };
  const formRoom = landed.current?.k === lk ? landed.current.room : undefined;
  // (on paper, the printed notes: the whole algorithm, never the small map, whatever the page's device or room)
  const paper = !!env?.print;
  const key = JSON.stringify([of, p, phone, room, formRoom, tiled ? [...tiled] : null, paper, waiting]);
  return (
    <div className="pz-path">
      <Chart tag="chart:path" deps={[key]} label={waiting ? WAIT_WORDS : pathWords(of, p)}
        build={(c) => {
          const f = pathFrame({ of, patient: p, opts: paper ? { tiled, paper } : { phone, tiled, room, formRoom } }, c);
          // (waiting: only the box's size is taken from the frame, which no patient changes, so nothing moves when the readings land)
          return waiting ? pendingFrame(`path|${of}`, f.w, f.h, '', c) : f;
        }} />
    </div>
  );
}
