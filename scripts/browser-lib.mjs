// @ts-check
// The judging half of scripts/browser-check.mjs, with no browser in it (tests/browser-check.test.ts).
import { inflateSync } from 'node:zlib';

/** A PNG as Playwright writes it (8-bit RGB or RGBA, not interlaced) into its pixels. @param {Buffer} png */
export function decodePng(png) {
  let at = 8, width = 0, height = 0, channels = 0;
  const idat = [];
  while (at < png.length) {
    const len = png.readUInt32BE(at), type = png.toString('latin1', at + 4, at + 8), data = png.subarray(at + 8, at + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0); height = data.readUInt32BE(4);
      if (data[8] !== 8 || (data[9] !== 2 && data[9] !== 6) || data[12] !== 0) throw new Error('png: only 8-bit RGB or RGBA, not interlaced');
      channels = data[9] === 6 ? 4 : 3;
    } else if (type === 'IDAT') idat.push(data);
    at += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat)), row = width * channels, pixels = Buffer.alloc(row * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (row + 1)], from = y * (row + 1) + 1, to = y * row;
    for (let x = 0; x < row; x++) {
      const a = x >= channels ? pixels[to + x - channels] : 0, b = y ? pixels[to + x - row] : 0, c = x >= channels && y ? pixels[to + x - row - channels] : 0;
      let v = raw[from + x];
      if (filter === 1) v += a;
      else if (filter === 2) v += b;
      else if (filter === 3) v += (a + b) >> 1;
      else if (filter === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      pixels[to + x] = v & 255;
    }
  }
  return { width, height, channels, pixels };
}

/** @typedef {{ x: number, y: number, w: number, h: number }} Box */

/** A pixel this far from the page's commonest colour (summed over red, green and blue) is part of the figure. */
export const INK = 18;

/**
 * How much of a figure-only picture is drawn: the share of the screen that is not the commonest colour, and the share of that which no card stands over.
 * A canvas that drew nothing, or one flat colour, reads 0. Every second pixel each way is enough. @param {ReturnType<typeof decodePng>} img @param {Box[]} cards
 */
export function figureShares(img, cards) {
  const { width, height, channels, pixels } = img, count = new Map();
  let n = 0;
  for (let y = 0; y < height; y += 2) for (let x = 0; x < width; x += 2) {
    const i = (y * width + x) * channels, key = (pixels[i] << 16) | (pixels[i + 1] << 8) | pixels[i + 2];
    count.set(key, (count.get(key) ?? 0) + 1); n++;
  }
  let bg = 0, most = 0;
  for (const [key, c] of count) if (c > most) { most = c; bg = key; }
  const br = bg >> 16, bgn = (bg >> 8) & 255, bb = bg & 255;
  let drawn = 0, clear = 0;
  for (let y = 0; y < height; y += 2) for (let x = 0; x < width; x += 2) {
    const i = (y * width + x) * channels;
    if (Math.abs(pixels[i] - br) + Math.abs(pixels[i + 1] - bgn) + Math.abs(pixels[i + 2] - bb) <= INK) continue;
    drawn++;
    if (!cards.some((c) => x >= c.x && x < c.x + c.w && y >= c.y && y < c.y + c.h)) clear++;
  }
  return { drawn: drawn / n, clear: clear / n };
}

/** Under this share of the screen drawn, the figure is blank. */
export const BLANK_UNDER = 0.01;
/** Under this share of the screen showing figure that no card stands over, the cards cover it (slides whose card is meant to sit in the middle are not judged). */
export const CLEAR_UNDER = 0.02;
/** A card may not take more of the screen than this. */
export const CARD_MOST = 0.8;

/** What is wrong with where the cards stand. @param {(Box & { name: string })[]} cards @param {{ w: number, h: number }} view @returns {string[]} */
export function cardFaults(cards, view) {
  const out = [], say = (/** @type {Box} */ b) => `${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.w)}x${Math.round(b.h)}`;
  for (const c of cards) {
    if (c.x < -2 || c.y < -2 || c.x + c.w > view.w + 2 || c.y + c.h > view.h + 2) out.push(`card "${c.name}" runs off the screen (${say(c)} on ${view.w}x${view.h})`);
    if (c.w * c.h > CARD_MOST * view.w * view.h) out.push(`card "${c.name}" fills the screen (${say(c)} on ${view.w}x${view.h})`);
  }
  for (let i = 0; i < cards.length; i++) for (let j = i + 1; j < cards.length; j++) {
    const a = cards[i], b = cards[j], w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    if (w > 8 && h > 8) out.push(`cards "${a.name}" (${say(a)}) and "${b.name}" (${say(b)}) lie on each other`);
  }
  return out;
}

/** Console lines that are the browser talking about itself on a machine with no graphics chip, never the app's fault. Each says why. */
export const NOT_THE_APP = [
  /GL Driver Message|GPU stall due to ReadPixels/,          // the software GL driver's own performance notes
  /KHR_parallel_shader_compile extension not supported/,    // software GL has no parallel compile
  /Service Worker registration blocked by Playwright/,      // the check blocks it on purpose, to read the build's own files
  /GroupMarkerNotSet|Automatic fallback to software WebGL/, // the browser saying it has no GPU
];
export const isNoise = (/** @type {string} */ line) => NOT_THE_APP.some((r) => r.test(line));
