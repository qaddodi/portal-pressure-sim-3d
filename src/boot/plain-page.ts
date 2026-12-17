/**
 * A page that is not the app (the device frame, the look board, the self-test) puts nothing in #root, so the loading cover (index.html #boot) would stay over it for 20 s and take every click,
 * and the saved look's colour scheme would turn its form controls dark on its own light page. It lifts the cover at once, gives the page the browser's own scheme, takes the empty full-screen
 * #root out of the way of its clicks (tests/debug-audit.test.ts holds the three callers), and lets the page scroll.
 */
export function plainPage(win: Window & { ppsBootLift?: () => void } = window, doc: Document = document): void {
  win.ppsBootLift?.();
  doc.documentElement.style.colorScheme = win.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  // (#root is position:fixed over the whole screen (global.css): empty, it still paints above the page's own unpositioned content and takes every click)
  const root = doc.getElementById('root'); if (root) root.style.display = 'none';
  // (a page that is not the app is a document and scrolls when its content is taller than the screen: the app's body does not, global.css `body.pps-plain`.
  // 17 Dec 2026, owner: "the ?audit page does NOT scroll": the audit's Mac page took the app's `body { overflow: hidden }` in the built copy and its form was out of reach)
  doc.body.classList.add('pps-plain');
}
