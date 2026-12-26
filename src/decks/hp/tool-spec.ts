// A slide's `tool: { kind, … }`, one member for each kind (25 Dec review, F6): a misspelled field in a talk fails the typecheck, not the card.
// A new field goes here first. Cards' own prop types are used where they have one, so the two cannot drift.
import type { Json } from './types.ts';
import type { PlaneSpec } from '../../ui/charts/plane/model.ts';
import type { StentCardProps } from '../../ui/charts/stent/StentCard.tsx';
import type { TraceTool } from '../../ui/charts/trace/data.ts';
import type { StudyDraw, StudyResult } from '../study.ts';
import type { ScoresIn } from '../../ui/charts/scores/model.ts';
import type { PairRow } from '../../ui/charts/trial/pair.ts';

type Table = { [k: string]: Json };

/** The fields of the instrument kinds that every one reads (ui/talk/instruments.ts COMMON). */
type Instrument = { title?: string; delta?: string | boolean; deltaLabel?: string };

export type ToolSpec =
  | (Instrument & {
    kind: 'doppler'; vessel?: string; gate?: string; mode?: string; waves?: boolean; pair?: boolean; calipers?: boolean; probe?: string; points?: boolean;
    scale?: number; baseline?: Json;
  })
  | (Instrument & { kind: 'fibroscan'; organ?: string; bar?: boolean })
  | (Instrument & { kind: 'abdomen' })
  | (Instrument & { kind: 'scope'; open?: boolean; readings?: boolean; air?: number; red?: boolean })
  | (Instrument & { kind: 'hvpg'; catheter?: boolean; rewedge?: boolean })
  | (Instrument & { kind: 'reading'; of?: Json })
  | {
    kind: 'criteria'; title?: string; short?: string; ticks?: boolean; lead?: string; rows?: Json[]; verdict?: string; ordered?: boolean; rule?: string;
    zones?: string; patient?: boolean; key?: Json[]; against?: boolean; span?: [number, number];
  }
  | { kind: 'scores'; facts?: ScoresIn }
  | { kind: 'path'; of?: string; short?: string; patient?: Table }
  | { kind: 'profile'; from?: string | boolean; fromLabel?: string; spans?: string[] }
  | {
    kind: 'curve'; title?: string; x?: string; param?: string; from?: number; to?: number; step?: number; lines?: string[]; pointTag?: string; against?: Table | Table[];
    label?: string; unit?: string; days?: number; patient?: Table; oneScale?: boolean; xCuts?: number[]; reading?: string; cuts?: string | number[]; styles?: string[];
    dots?: Table[]; ring?: boolean; xFrom?: number; xTo?: number; ends?: boolean; gap?: boolean; zone?: Table; points?: Table[]; walk?: boolean;
  }
  | { kind: 'course'; title?: string; reading?: string; from?: Table; event?: Table; wait?: number; after?: number; then?: Table[]; words?: Table; zones?: boolean }
  | { kind: 'menu'; rows?: string[] }
  | { kind: 'fluid'; window?: boolean; forces?: boolean; caveat?: boolean; only?: 'forces' | 'day' }
  | ({ kind: 'stent' } & Pick<StentCardProps, 'vessel' | 'show' | 'lens' | 'color' | 'colorSwitch' | 'pick' | 'panels' | 'to' | 'max' | 'gate'>)
  | { kind: 'lumen'; was?: string; vessel?: string; name?: string; site?: string }
  | { kind: 'flows'; of?: string }
  | { kind: 'plane'; plane?: PlaneSpec; trail?: { slide: string; name: string }[]; patient?: Table }
  | { kind: 'trial'; id?: string; pressure?: boolean; at?: string; facts?: Table; only?: 'who' | 'result' }
  | { kind: 'trialpair'; ids?: string[]; ask?: string; rows?: PairRow[] }
  | { kind: 'forest'; ids?: string[] }
  | (TraceTool & { kind: 'trace'; deltaLabel?: string; ekg?: boolean; bp?: boolean })
  | { kind: 'shift' }
  | { kind: 'stiffness' }
  | {
    kind: 'flowtime'; title?: string; clock?: string; lines?: string[]; keepTiles?: boolean; given?: Record<string, number>; view?: Table; refs?: Table[];
    bands?: string[]; delta?: string | boolean;
  }
  | { kind: 'saag'; of?: (string | { id?: string; name?: string; title?: string; short?: string })[]; extra?: { id?: string; name: string; saag: number; tp: number }[]; own?: string }
  | { kind: 'evgraph'; title?: string }
  /* course: the flowsheet, one column a step ([slide id, name]); pressures: portal ones in place of BP; target: transfusion range; later: Hb by 48 h */
  | { kind: 'vitals'; title?: string; show?: string[]; hold?: boolean; rail?: string; course?: [string, string][]; pressures?: boolean; target?: boolean; later?: boolean }
  | { kind: 'lobule'; title?: string; view?: string }
  | {
    kind: 'study'; authors: string; year: number; journal: string; who: string; counted: string; found: string; limit: string;
    where?: string; pmid?: string; result?: StudyResult; draw?: StudyDraw;
  };

export type ToolKind = ToolSpec['kind'];
/** The spec of one kind. */
export type ToolOf<K extends ToolKind> = Extract<ToolSpec, { kind: K }>;
