// Under the iPhone remote's held finger on an enlarged line chart (docs/approved/lecture-remote.md): a hairline at that moment, a dot on each line and their values, large, for the room.
import { readerOf } from '../../charts/painter.ts';
import { toCss } from '../../charts/colour.ts';
import { readAt, type ReadAt } from '../../charts/scene.ts';
import { readBox } from '../../layout-snap.ts';

/** The least room over the plot for the words (a head and two lines), so they never leave the screen. */
const WORDS_PX = 190;

export interface Readout {
  /** Reads the chart under this place of the window; false (and nothing shown) when there is none. */
  show(x: number, y: number): boolean;
  hide(): void;
}

/** The chart of an enlarged card under a place, and that place in the chart's own px. */
function chartAt(x: number, y: number): { at: ReadAt; box: { left: number; top: number }; k: number } | null {
  if (document.body.dataset.cardZoom === undefined) return null;
  for (const el of document.querySelectorAll('[data-chart] > div')) {
    const r = readerOf(el);
    if (!r) continue;
    const box = readBox(el);
    if (!(box.width > 0) || x < box.left || x > box.left + box.width || y < box.top || y > box.top + box.height) continue;
    const k = box.width / r.w;
    return { at: readAt(r.read, (x - box.left) / k), box, k };
  }
  return null;
}

export function createReadout(doc: Document = document): Readout {
  const root = doc.createElement('div'), line = doc.createElement('i'), dots = doc.createElement('div'), words = doc.createElement('div');
  root.className = 'remote-read';
  root.setAttribute('aria-hidden', 'true');
  root.append(line, dots, words);
  doc.body.append(root);
  const fill = <T extends Element>(host: Element, n: number, tag: string): T[] => {
    // (made anew only when a chart with another number of lines comes, before anything shows)
    if (host.children.length !== n) host.replaceChildren(...Array.from({ length: n }, () => doc.createElement(tag)));
    return [...host.children] as T[];
  };
  return {
    show(x, y) {
      const c = chartAt(x, y);
      if (!c) { this.hide(); return false; }
      const { at, box, k } = c, px = box.left + at.x * k;
      line.style.transform = `translate(${px - 1}px, ${box.top + at.top * k}px) scaleY(${(at.bottom - at.top) * k})`;
      fill<HTMLElement>(dots, at.dots.length, 'i').forEach((d, i) => {
        d.style.transform = `translate(${px}px, ${box.top + at.dots[i]!.y * k}px)`;
        d.style.backgroundColor = toCss(at.dots[i]!.color);
      });
      const rows = fill<HTMLElement>(words, at.dots.length + 1, 'p');
      rows[0]!.textContent = at.head;
      at.dots.forEach((d, i) => { rows[i + 1]!.textContent = d.s; rows[i + 1]!.style.color = toCss(d.color); });
      // (the words stand beside the line, on the side with room, over the plot so they cover no line)
      const left = px > window.innerWidth / 2;
      words.style.transform = `translate(${px + (left ? -16 : 16)}px, ${Math.max(WORDS_PX, box.top + at.top * k)}px) translate(${left ? '-100%' : '0px'}, -100%)`;
      root.setAttribute('data-on', '');
      return true;
    },
    hide() { root.removeAttribute('data-on'); },
  };
}
