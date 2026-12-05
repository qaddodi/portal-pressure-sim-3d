// The cell plate's data in a worker (cell-client.ts): the distance field, the two layouts and the morph between them (hepatocytes.ts cellDataSteps, whole), built for the one Lobule
// every view draws (geometry.ts buildLobule, as the plate and strand workers build it) and handed to the page with its buffers moved. Pure: it reads no page.
import { buildLobule } from './geometry.ts';
import { cellDataSteps, type CellData } from './hepatocytes.ts';
import { cellDataBuffers } from './cell-client.ts';

self.onmessage = () => {
  const post = (m: unknown, t: Transferable[] = []) => (self as { postMessage(m: unknown, t?: Transferable[]): void }).postMessage(m, t);
  try {
    const box: { data?: CellData } = {};
    const g = cellDataSteps(buildLobule(), box, true);
    while (!g.next().done) { /* the whole build: this thread is the worker's own */ }
    post({ data: box.data }, cellDataBuffers(box.data!));
  } catch (err) { post({ error: String(err) }); }
};
