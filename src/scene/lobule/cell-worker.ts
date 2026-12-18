// The cell plate's data in a worker (hepatocytes.ts CellClient): the distance field, the two layouts and the morph between them (hepatocytes.ts cellDataSteps, whole), built for the one Lobule
// every view draws (geometry.ts buildLobule, as the plate and strand workers build it) and handed to the page with its buffers moved. Pure: it reads no page.
import { buildLobule } from './geometry.ts';
import { cellDataSteps, cellFirstBuffers, cellMorphBuffers, type CellData, type SecondLayout } from './hepatocytes.ts';

self.onmessage = (e: MessageEvent<{ kind?: SecondLayout }>) => {
  const post = (m: unknown, t: Transferable[] = []) => (self as { postMessage(m: unknown, t?: Transferable[]): void }).postMessage(m, t);
  try {
    const box: { data?: CellData; lazy?: Generator<void> } = {};
    const g = cellDataSteps(buildLobule(), box, false, e.data?.kind === 'nrh' ? 'nrh' : 'cirrhosis');
    while (!g.next().done) { /* the distance field and the two layouts: this thread is the worker's own */ }
    const d = box.data!;
    // (the data goes at once, so the page's first picture waits for under half of the work; the morph follows)
    post({ data: d }, cellFirstBuffers(d));
    while (!box.lazy!.next().done) { /* the morph between the layouts */ }
    post({ morph: d.morph }, cellMorphBuffers(d.morph!));
  } catch (err) { post({ error: String(err) }); }
};
