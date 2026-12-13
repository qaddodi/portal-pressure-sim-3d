// What the page itself holds right now, in one line, for the capture's log: the elements in the document, the canvases, the clock's timers and, where the browser says it, the JS heap.
// Said at the start of every picture and beside a main-thread stall, so a run that grows, or a stall in a page that has grown, shows it (13 Dec: the audit ended in Safari on a run
// of 10 to 55 pictures and no log said what the page held). Safari gives no heap figure, so the other counts carry it.
import { clock } from '../../../clock/frame.ts';

export function pageHolds(doc: Document = document): string {
  const heap = (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize;
  const parts = [
    `${doc.getElementsByTagName('*').length} elements`,
    `${doc.getElementsByTagName('canvas').length} canvases`,
    `${doc.getElementsByTagName('img').length} images`,
    `${clock.stats().timers.length} timers`,
    heap ? `JS heap ${Math.round(heap / 1048576)} MB` : 'no heap figure in this browser',
  ];
  return `page holds: ${parts.join(', ')}`;
}
