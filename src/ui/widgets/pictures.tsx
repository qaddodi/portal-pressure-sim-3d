// Three gallery cards that are slide cards fed the patient on screen (owner, 1 Dec 2026, Fable recs 32, 33 and 35; docs/approved/widget-cards.md): the Pressure and flow plane with a trail from the
// moment Compare pinned, the SAAG plane with the patient's own tap, and Then and now. None puts a device on the figure or moves it.
import type { ReactNode } from 'react';
import { PlaneCard } from '../charts/plane/PlaneCard.tsx';
import { SaagCard } from '../charts/saag/SaagCard.tsx';
import { ThenNowCard } from '../charts/thennow/ThenNowCard.tsx';
import { tapOf, WORDS } from '../tests/abdomen/model.ts';
import { useLastChange, useNowName, type ChartFp, type Fp } from './live.ts';
import { LAST_NAME } from './last-change.ts';

/** The plane of portal flow against the PPG: the patient as the point, and, with a moment pinned, the trail from it (the plane's own stop, named as Compare names the moment). With none
 *  pinned, the patient before your last change is that stop for a few seconds (rec 83), eased in and out by the Pressure card's own fade (one source). One stop at most: the pin wins. */
export function PlanePicture({ fp, pinned, pinnedName }: { fp: Fp | null; pinned: ChartFp | null; pinnedName: string }): ReactNode {
  const last = useLastChange();
  const stops = pinned ? [{ f: pinned as Fp, name: pinnedName }] : last ? [{ f: last.fp, name: LAST_NAME }] : [];
  return <PlaneCard plane="flow-ppg" ring={fp} stops={stops} stopsFade={pinned ? null : last?.fade ?? null} reserve />;
}

/** The SAAG plane with this patient's tap: the SAAG and protein the belly card prints (tapOf, one source), a point only while there is fluid to sample, else the belly card's own words. */
export function SaagPicture({ fp }: { fp: Fp | null }): ReactNode {
  if (!fp || typeof fp.asc !== 'number' || typeof fp.aalb !== 'number' || typeof fp.tp !== 'number') return null;
  const t = tapOf(fp.asc, fp.aalb, fp.salb, fp.tp);
  const row = { id: 'now', name: 'This patient', f: t.tapped ? { saag: t.saag, tp: t.tp, asc: t.volume } : null };
  return <SaagCard rows={[row]} own="now" reserve say={t.tapped ? null : t.volume < 1 ? WORDS.none : WORDS.little} />;
}

/** The arrow table between the moment Compare pinned and now. */
export function ThenNowPicture({ fp, pinned, pinnedName }: { fp: Fp | null; pinned: ChartFp | null; pinnedName: string }): ReactNode {
  const nowName = useNowName();
  return <ThenNowCard then={pinned as Fp | null} now={fp} thenName={pinnedName} nowName={nowName} />;
}
