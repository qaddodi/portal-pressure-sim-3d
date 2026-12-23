// The phone's side of the moving picture (remote-live.ts): drawn on one canvas over the sharp picture, outside React, and faded away when the next sharp one is in.
let pane: HTMLCanvasElement | null = null, on = false;

export const liveView = {
  /** The canvas the picture's frame lends it (null when the page lets it go). */
  bind(c: HTMLCanvasElement | null): void { pane = c; on = false; },
  show(img: HTMLImageElement): void {
    if (!pane) return;
    if (pane.width !== img.naturalWidth || pane.height !== img.naturalHeight) { pane.width = img.naturalWidth; pane.height = img.naturalHeight; }
    pane.getContext('2d')?.drawImage(img, 0, 0);
    on = true;
    pane.style.opacity = '1';
  },
  hide(): void { on = false; if (pane) pane.style.opacity = '0'; },
  get on(): boolean { return on; },
};
