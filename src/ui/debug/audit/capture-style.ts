// The look of the capture screens' own controls and progress panel, as one stylesheet put in the page once.
// No imports: the pure form pieces (capture-what.ts, capture-pick.ts) read it in Node tests too.
/** The look of the capture screens' own controls (shared by the outer page and the self-test panel, on a light page or a dark one: every colour is the text's own, mixed). A choice between words
 *  is a row of real buttons, each with its own frame and an edge below it; the chosen one is filled. */
const STYLE = `div.cap-segs{display:flex;gap:4px;margin:0 0 8px}
div.cap-segs>button.cap-seg{flex:1 1 0;min-width:0;min-height:40px;margin:0;padding:2px 4px;font:inherit;font-size:13px;font-weight:500;line-height:1.15;text-align:center;color:inherit;opacity:1;
  border:1px solid color-mix(in srgb,currentColor 40%,transparent);border-radius:6px;background:color-mix(in srgb,currentColor 7%,transparent);
  box-shadow:0 1px 0 color-mix(in srgb,currentColor 26%,transparent);
  transition:background-color .15s ease,border-color .15s ease,color .15s ease,box-shadow .15s ease,transform .1s ease}
div.cap-segs>button.cap-seg:hover{background:color-mix(in srgb,currentColor 13%,transparent)}
div.cap-segs>button.cap-seg:active{transform:translateY(1px);box-shadow:none}
div.cap-segs>button.cap-seg[aria-pressed=true]{background:#408cff;border-color:#408cff;color:#fff;font-weight:600;box-shadow:inset 0 1px 3px rgba(0,0,0,.28)}
div.cap-segs>button.cap-seg[hidden]{display:none}
div label.cap-np-row{display:flex;align-items:center;gap:10px;min-height:44px;font-size:14px;cursor:pointer}
@media(pointer:fine){div label.cap-np-row{min-height:28px}}
.cap-prog{flex:1 1 100%;box-sizing:border-box;margin:4px 0 8px;font-variant-numeric:tabular-nums}
.cap-prog[hidden],.cap-prog [hidden]{display:none!important}
.cap-prog .cap-row{display:flex;align-items:baseline;gap:12px;min-width:0}
.cap-prog .cap-grow{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cap-prog .cap-num{flex:none;text-align:right;white-space:nowrap}
.cap-prog .cap-title{font-size:17px;font-weight:600}
.cap-prog .cap-big{font-size:17px;font-weight:600;width:11ch}
.cap-prog .cap-dim{font-size:12px;color:color-mix(in srgb,currentColor 65%,transparent)}
.cap-prog .cap-rail{height:5px;border-radius:3px;overflow:hidden;margin:6px 0;background:color-mix(in srgb,currentColor 16%,transparent)}
.cap-prog .cap-rail.cap-thin{height:3px;margin:4px 0}
.cap-prog .cap-fill{height:100%;width:100%;background:#408cff;transform-origin:0 50%;transform:scaleX(0);transition:transform .3s ease}
.cap-prog .cap-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px 12px;margin:6px 0 4px}
.cap-prog .cap-stats b{display:block;font-size:15px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
@media (max-width:480px){.cap-prog .cap-stats{grid-template-columns:repeat(2,minmax(0,1fr))}}
.cap-prog .cap-size{padding:7px 0 6px;border-top:1px solid color-mix(in srgb,currentColor 16%,transparent)}
.cap-prog .cap-name{font-weight:600}
.cap-prog .cap-w-of{width:10ch}.cap-prog .cap-w-eta{width:15ch}.cap-prog .cap-w-count{width:19ch}
.cap-prog .cap-bad{color:#d4574f}
.cap-prog .cap-sum{border-top:1px solid color-mix(in srgb,currentColor 16%,transparent);padding-top:8px;margin-top:2px;font-size:13px;line-height:1.45}
.cap-prog .cap-sum div+div{margin-top:3px}
.cap-prog .cap-sum .cap-head{font-size:15px;font-weight:600}`;

/** Puts the shared stylesheet in the page once (the buttons' look and the progress panel). */
export function ensureCaptureStyle(doc: Document): void {
  if (doc.getElementById?.('cap-cap-style')) return;
  const st = doc.createElement('style'); st.id = 'cap-cap-style'; st.textContent = STYLE; (doc.head ?? doc.body).append(st);
}

