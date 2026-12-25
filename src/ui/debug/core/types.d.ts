// The shapes the debug core's plain JS files share. Types only.

/** One label as the recorder keeps it: name, box, alpha and, while it cross-fades to a new place, `crossing`. */
export type LabelBox = [name: string, x: number, y: number, w: number, h: number, alpha: number, crossing?: number | null, extra?: number | null];
export type CardBox = [id: string, x: number, y: number, w: number, h: number, alpha: number];
/** One recorder sample. A packed one leaves out a part equal to the sample before it; null means the source could not be read. */
export type Sample = { t: number; c?: number[] | null; L?: LabelBox[] | null; K?: CardBox[] | null; W?: unknown[] | null };
export type Stamped = { t: number; [k: string]: unknown };
export type Trace = { at?: number; frames: number[][]; [k: string]: unknown };
export type HistoryParts = { samples?: Sample[]; events?: Stamped[]; traces?: Trace[]; vb?: unknown; env?: unknown; startedAt?: number | null };
export type History = { v: number; seconds: number; step: number; startedAt: number | null; vb: unknown; env: unknown; samples: Sample[]; events: Stamped[]; traces: Trace[] };

export type PacketFinding = { rule: string; what: string; where: string; why?: string; owner?: string; at?: string; scope?: string };
/** A finding as it is handed to the packet, before its fields are made strings. */
export type LooseFinding = { rule?: unknown; what?: unknown; where?: unknown; why?: unknown; owner?: unknown; at?: unknown; scope?: unknown };
export type PacketBuild = { release?: string; badge?: string; commit?: string };
export type PacketDevice = { ua?: string; screen?: string; dpr?: number; renderer?: string; quality?: unknown; look?: string };
export type PacketHealth = { errors?: number; gpuMB?: number; peakMB?: number; slowFrame?: unknown };
export type PacketSources = {
  state?: unknown; link?: string; screen?: unknown; screenText?: string; history?: unknown; findings?: unknown[] | null; watchFindings?: unknown[] | null;
  device?: object; build?: object; health?: object;
};
export type Packet = {
  kind: string; v: number; id: string; at: string; note: string; build: PacketBuild; device: PacketDevice; health: PacketHealth; link: string; state: { log?: unknown; [k: string]: unknown } | null;
  findings: PacketFinding[]; screen: { text: string; json: unknown } | null; history: Partial<History> | null; missing: string[]; sum?: string;
};

/** What a screen reader is handed. `text` gets the part it read; `read` also gets the app's stores and the page's layout (screen/build.ts). */
export type ReaderCtx = { detail: string; env?: object; parts?: object };
/** A reader as registered. `read` and `text` are methods so a reader may name the narrower context and part it takes. */
export type ReaderParts = { id: string; owner: string; order?: number; volatile?: boolean; read(ctx: ReaderCtx): unknown; text?: ((part: unknown, ctx: ReaderCtx) => string[] | null | undefined) | null };
export type Reader = ReaderParts & { order: number; volatile: boolean };

export type RuleKind = 'state' | 'series';
export type RuleHit = { what?: string; where?: string; at?: string; [k: string]: unknown };
export type RuleCtx = { env: object; report?: object };
export type RuleCheck = { check(input: unknown, ctx: RuleCtx): RuleHit[] | null | undefined | void }['check'];
export type RuleParts = { id: string; owner: string; why: string; family?: string; kind?: string; scope?: string; check?: RuleCheck; judge?: RuleCheck };
export type RuleInfo = { id: string; owner: string; why: string; kind: RuleKind; family: string };
export type Rule = RuleInfo & { check: RuleCheck };
export type RuleFinding = RuleHit & { rule: string; why: string; owner: string };
