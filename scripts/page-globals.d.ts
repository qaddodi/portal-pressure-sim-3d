// For the typecheck only: the handles the scripts reach on the page under test (inside page.evaluate), and Playwright, which is not a dependency of this repo.
declare module 'playwright';

interface Window {
  __snapshot: import('../src/debug/snapshot/types.ts').SnapshotApi;
  __look: import('../src/debug/look-app.ts').LookApi;
  /** card-drift-probe keeps the store here, paging-probe the store's state */
  __ui: any;
  pps: Record<string, any>;
  ppsBootErrors?: string[];
  __laidZoom?: unknown;
  __notesErr: string;
  __shots: Record<string, any>; __extras: Record<string, any>; __miss: any[]; __log: string[]; __parts: number;
  __seq: { part: number; i: number; block: any; svg: string | null }[];
}
