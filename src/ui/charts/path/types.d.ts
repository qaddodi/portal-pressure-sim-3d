// Shapes shared by the path card's `.generated.js` modules (path-cards, path-data, algos/*). Types only.

/** A node of a flowchart (algos' `tree`). */
export type TreeNode = { id: string; t: string; r?: string; s?: string; stmt?: string; tone?: string; sh?: string; act?: boolean; kids?: TreeNode[] };
export type Fp = Readonly<Record<string, number | null | undefined>>;
export type Shown = (k: string, v: number) => number;
export type Tiled = ReadonlySet<string>;
export type Reading = { head: string; tone: string; stmt: string; why: string; next: string; z?: number; score?: number };
export type Tool<P> = { of?: string; patient?: Partial<P> } | null | undefined;

export type Patient = Record<string, unknown>;
export type FirstVisitPatient = { lsm: number; plt: number; bmi?: boolean; ant?: boolean; ssm?: boolean; decomp?: boolean; ctx?: string; ctxHead?: string };
export type BleedPatient = { src?: string; cp: number; active?: boolean; hvpg: number | null; ctrl?: boolean; fit?: boolean };
export type GastricPatient = { src?: string; cp: number; fit?: boolean };
export type AscitesPatient = { tips?: boolean; lt?: boolean };
export type StopCarvPatient = { hv: string; lsm: number; ssm: number; never?: boolean; ctx?: string; ctxHead?: string };
export type HoldCarvPatient = { held: boolean; sbp: number; hrs: boolean; map?: number };
export type SecPropPatient = { more: boolean; can: string };
export type PsvdScopePatient = { ssm: number; bili: number; v?: string };
export type PvtOccPatient = { rl: number };
export type PvtDurPatient = { at: string; rec: boolean; rev: boolean; perm: boolean; ext: boolean };
export type GridPatient = { r: string; c: string };
/** The index of the option chosen in each score row. */
export type ScorePatient = Record<string, number>;
export type LadderPatient = { s: number; rc?: boolean; flat?: boolean };

export type ScoreRow = { k: string; n: string; d?: string; o: [string, number][] };
export type Verdict = { head: string; tone: string; z: number; next?: string };
/** [from, to (99: no top), name, tone]. */
export type ScoreZone = [number, number, string, string?];
export type ScoreVerdict = (t: number, p: ScorePatient, rows: ScoreRow[]) => Verdict;
export type ScoreSpec = { kind: 'score'; rows: ScoreRow[]; zones: ScoreZone[]; verdict: ScoreVerdict; allOf?: boolean };
export type GridSpec = {
  kind: 'grid'; rowsH: string[][]; colsH: string[][]; cells: Record<string, string[]>;
  reading(key: string, p: GridPatient): { head: string; why: string; next: string; tone: string };
};
export type LadderSpec = { kind: 'ladder'; steps: string[][]; back: string };
export type CardSpec = ScoreSpec | GridSpec | LadderSpec;

/** One drawn piece of a card: words, a box, a straight line or a path through points. */
export type TextOp = { k: 't'; face: string; x: number; y: number; text: string; on: boolean; tone?: string; box?: number[] };
export type RectOp = { k: 'r'; look: string; x: number; y: number; w: number; h: number; rx: number; on: boolean; tone?: string };
export type LineOp = { k: 'p'; look: string; x1: number; y1: number; x2: number; y2: number; on: boolean; tone?: string };
export type ShapeOp = { k: 'd'; look: string; pts: number[][]; rad: number; on: boolean; tone?: string };
export type Op = TextOp | RectOp | LineOp | ShapeOp;

export type Algo = {
  id: string; label: string; kind: string; source: string; cite: string; tree?: TreeNode; live?: boolean; mapWords?: Record<string, string[]>; outcomes?: string[];
  worst?: Patient; notes?: string;
  lit?(p: Patient): Set<string>;
  outcomeOf?(L: Set<string>): string | null;
  reading?(key: string, p: Patient): Reading;
  chips?(p: Patient, tiled?: Tiled): string[];
  patientFor(tool: Tool<Patient>, fp?: Fp | null, shown?: Shown): Patient;
};

/** What a score card is made from (algos/helpers scoreKit: psvdscore, recomp). */
export type ScoreKitOptions = { rows: ScoreRow[]; verdict: ScoreVerdict; zones: ScoreZone[]; allOf?: boolean; defaults: ScorePatient; stmt: string };
