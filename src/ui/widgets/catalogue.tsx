// Each widget card's picture: the chart family's own Card (the one a slide's data card mounts, ui/talk/ToolCardBody.tsx), fed the patient on screen instead of a slide's state.
// The list, names and groups are catalogue-list.ts's.
import type { ReactNode } from 'react';
import { latest, patient, useEngine } from '../../engine/index.ts';
import { ProfileCard } from '../charts/profile/ProfileCard.tsx';
import { LadderStrip } from '../charts/ladder/LaddersCard.tsx';
import { FlowsCard } from '../charts/flows/FlowsCard.tsx';
import { flowsInputOf } from '../charts/flows/parts.ts';
import { LobuleCard } from '../charts/lobule/LobuleCard.tsx';
import { StiffCard } from '../charts/stiff/StiffCard.tsx';
import { AbdomenPane } from '../tests/abdomen/AbdomenPane.tsx';
import { LumenCard } from '../charts/lumen/LumenCard.tsx';
import { WallsCard } from '../charts/walls/WallsCard.tsx';
import { PathCard } from '../charts/path/PathCard.tsx';
import { VitalsCard } from '../charts/vitals/VitalsCard.tsx';
import { FluidCard } from '../charts/fluid/FluidCard.tsx';
import { isChartFp, isParams, useHealthyFp, useLiveFp } from './live.ts';
import type { CardId } from './catalogue-list.ts';

const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const NO_TOOL = {};

/** The Starling card reads the live frame's fluid terms, so it follows the model's frames (the others read the fingerprint, which changes only when a printed number does). */
function Fluid() {
  useEngine((s) => s.frames);
  return <FluidCard frame={latest.frame} params={isParams(patient.params) ? patient.params : null} />;
}

/** The cards that do not read the fingerprint (their own engine reads, or none). */
function still(id: 'walls' | 'vitals' | 'abdomen' | 'fluid', square: number): ReactNode {
  switch (id) {
    case 'abdomen': return <AbdomenPane square={square} />;
    case 'walls': return <WallsCard />;
    case 'vitals': return <VitalsCard tool={NO_TOOL} />;
    case 'fluid': return <Fluid />;
  }
}

/** The picture of one card for the patient on screen; while the first frame has not come, nothing (the card waits). `square`: the abdomen's side, px. */
export function CardPicture({ id, square }: { id: CardId; square: number }): ReactNode {
  const f = useLiveFp(), healthy = useHealthyFp();
  const raw: unknown = f, chart = isChartFp(raw) ? raw : null;
  if (!f || !chart) return id === 'walls' || id === 'vitals' || id === 'abdomen' || id === 'fluid' ? still(id, square) : null;
  switch (id) {
    case 'profile': return <ProfileCard fp={chart} healthy={healthy} />;
    case 'ladder': return <LadderStrip fp={chart} healthy={healthy} id="widget" />;
    case 'flows': return <FlowsCard of="portal" input={flowsInputOf(chart)} healthy={flowsInputOf(healthy)} />;
    case 'lobule': return <LobuleCard p={{ pv: num(f.pv), sin: num(f.sin), cv: num(f.cv) }} />;
    case 'stiffness': return <StiffCard lsm={num(f.lsm)} plt={num(f.plt)} note />;
    case 'abdomen': return still(id, square);
    case 'lumen': return <LumenCard params={isParams(patient.params) ? patient.params : null} vessel="PV_TRUNK" />;
    case 'walls': return still(id, square);
    case 'path': return <PathCard of="first-visit" patient={{ lsm: num(f.lsm), plt: num(f.plt), bmi: false, ant: false }} fp={f} />;
    case 'vitals': case 'fluid': return still(id, square);
  }
}
