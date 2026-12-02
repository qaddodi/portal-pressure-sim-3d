// Follow the live edge (WS3b): while the Chart's window ends at the newest moment and the model runs, the window runs with it and the page asks for frames for itself only
// (`clock.hold('chart', DOM)`); otherwise nothing is held. The rule is moves.ts followNow.
import { useEffect, useState } from 'react';
import { clock, DOM, type Hold } from '../../clock/frame.ts';
import { latest, useEngine } from '../../engine/index.ts';
import { chartRecord } from '../record/index.ts';
import { followNow } from './moves.ts';
import { useBig } from './store.ts';

const CHECK_MS = 150;

/** true while the window is following the live edge; `plotW` is the plot's width in px, `paused` a hand on the chart */
export function useFollowLive(plotW: number, paused: boolean): boolean {
  const [following, setFollowing] = useState(false);
  const running = useEngine((s) => { void s.frames; return !!latest.frame?.running; });
  useEffect(() => {
    let hold: Hold | null = null, off: (() => void) | null = null;
    const read = () => {
      const st = useBig.getState(), head = chartRecord.head();
      return followNow({ win: st.win, preset: st.preset, head, running, paused, plotW, view: { head, span: chartRecord.span(), pin: null } });
    };
    const release = () => { if (!hold) return; off?.(); hold.release(); hold = null; off = null; setFollowing(false); };
    const step = () => { const r = read(); if (!r.hold) { release(); return; } if (r.win) useBig.getState().set({ win: r.win }); };
    const grab = () => { hold = clock.hold('chart', { ...DOM, steady: true }); off = clock.on('tween', step, 5); setFollowing(true); };
    const check = () => { const r = read(); if (r.hold && !hold) grab(); else if (!r.hold) release(); };
    const id = clock.every(check, CHECK_MS, 'chart-follow');
    check();
    return () => { clock.cancel(id); release(); };
  }, [running, plotW, paused]);
  return following;
}
