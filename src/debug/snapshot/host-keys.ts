// What the snapshot host says about the page: the three keys a ticket carries (what the picture is made of, which model moment, where things stand) and the facts the runner logs.
// A key is a string, so a second reading is compared with a plain `===` and a difference can be named.
import { clock } from '../../clock/frame.ts';
import { useEngine, latest, live } from '../../engine/index.ts';
import { useShell } from '../../ui/shell/store.ts';
import { useTests } from '../../ui/tests/store.ts';
import { useSettings } from '../../state/settings.ts';
import { cel } from '../../scene/api.ts';
import { chromeClaims } from '../../scene/labels/chrome-claims.ts';
import { readRect, readMetric } from '../../ui/layout-snap.ts';
import { q, boxKey, canvasOf } from './host-lib.ts';
import type { Facts } from './types.ts';
import type { Keys } from './coordinator.ts';

const rectKey = (r: { x: number; y: number; width: number; height: number }): string => `${Math.round(r.x)},${Math.round(r.y)},${Math.round(r.width)},${Math.round(r.height)}`;

/** The cards of a talk as they stand: which, in what phase, and where. */
const cardsKey = (): string => [...document.querySelectorAll<HTMLElement>('.dk-card[data-card]')]
  .map((e) => `${e.getAttribute('data-card')}/${e.getAttribute('data-phase')}/${rectKey(readRect(e))}`).join(';');
/** The names on the figure now, as words (a name that came or went changes the picture). */
const namesKey = (): string => [...document.querySelectorAll('.lb-layer [data-on]')].map((e) => (e.textContent ?? '').trim()).filter(Boolean).sort().join('|');

function renderKey(): string {
  const cam = cel.rig.camera, c = canvasOf(), st = useSettings.getState(), html = document.documentElement.dataset;
  return [
    `${c?.width}x${c?.height}@${q(window.devicePixelRatio, 2)}`, html.look ?? '', cel.view, `lite${st.lite ? 1 : 0}`, `blur${st.blur ? 1 : 0}`, `detail${st.figureDetail}`,
    `drop${html.detailDrop ?? ''}`, cam.matrixWorld.elements.map((v) => q(v)).join(','), cam.projectionMatrix.elements.map((v) => q(v)).join(','),
  ].join('|');
}

function modelKey(): string {
  const f = latest.frame;
  return [
    useEngine.getState().presetId, f ? `${f.gen}:${q(f.t, 6)}:${q(f.clockS, 6)}:${f.running ? 'run' : 'paused'}` : 'noframe',
    latest.frame === live.frame ? 'shown=live' : 'shown!=live',
  ].join('|');
}

function layoutKey(): string {
  const tests = useTests.getState(), dock = document.querySelector<HTMLElement>('#dock'), room = cel.rig.targetRoom;
  return [
    `${innerWidth}x${innerHeight}`, tests.open ? `tests:${tests.pane}:${tests.sheetSize}` : 'tests:off', tests.open ? (dock?.dataset.state ?? '') : '',
    tests.open && dock ? rectKey(readRect(dock)) : 'nodock',
    `cards:${cardsKey()}`, `claims:${chromeClaims.boxes.map(boxKey).join(';')}`, `names:${namesKey()}`, `room:${room.x},${room.y},${room.w},${room.h}`,
  ].join('|');
}

export function pageKeys(): Keys {
  return { renderKey: renderKey(), modelKey: modelKey(), layoutKey: layoutKey(), actualView: useShell.getState().view as Keys['actualView'], actualPreset: useEngine.getState().presetId ?? '', ...(clock.frozen ? { frozen: true } : {}) };
}

export function pageFacts(): Facts {
  const c = canvasOf(), st = useSettings.getState();
  return {
    build: String(import.meta.env.VITE_BUILD ?? 'dev'), canvasW: c?.width ?? 0, canvasH: c?.height ?? 0,
    cssW: c ? readMetric(c, 'clientWidth') : 0, cssH: c ? readMetric(c, 'clientHeight') : 0,
    dpr: window.devicePixelRatio, lite: !!st.lite, blur: !!st.blur, look: document.documentElement.dataset.look ?? '',
    view: useShell.getState().view, preset: useEngine.getState().presetId ?? '',
  };
}
