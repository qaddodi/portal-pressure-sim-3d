// What Enter will do, in words, before it is pressed (docs/approved/search.md): "Place a 10 mm TIPS", "Stop carvedilol", "Move 3 months ahead".
// The number is the one the order will use (palette-orders.ts sized), so the words never promise a size the order clamps away.
import { DRUGS } from '../../engine/hales/portal/scenario.js';
import { rangeOf, sized } from '../treat/palette-orders.ts';
import type { Command } from './match.ts';

type Stent = { on?: boolean; d?: number };
type P = { tips?: Stent; dips?: Stent; drugs?: Record<string, boolean>; diuretics?: boolean; anticoag?: boolean; balloonGas?: boolean; balloonEso?: boolean } | null;
export interface Said { say: string; sub: string }

const lower = (t: string): string => (/^[A-Z][a-z]/.test(t) ? t[0]!.toLowerCase() + t.slice(1) : t);
const an = (n: number): string => (/^(8|11|18)/.test(String(n)) ? 'an' : 'a');
const fmt = (n: number): string => String(+n.toFixed(1));
/** "+3 months": the days as a person says them. */
export function daysWords(d: number): string {
  const [n, u] = d % 365 === 0 ? [d / 365, 'year'] : d % 30 === 0 ? [d / 30, 'month'] : d % 7 === 0 ? [d / 7, 'week'] : [d, 'day'];
  return `${n} ${u}${n === 1 ? '' : 's'}`;
}
const UNIT: Readonly<Record<string, string>> = { '%': '%', mm: ' mm', 'g/dL': ' g/dL', weeks: ' weeks', L: ' L' };

/** The sentence for a command at the number typed (null: none typed), for the patient as it is now. */
export function said(c: Command, n: number | null, p: P, talk?: { short: string; slides: number; minutes: number }, inTalk = false): Said {
  const r = rangeOf(c.title);
  const v = r ? sized(c.title, n) : null;
  const lead = c.title === 'TIPS' || c.title === 'DIPS' ? `A ${c.title} is` : 'It goes from';
  const held = r && n != null && v !== n ? ` ${lead} ${fmt(r[0])} to ${fmt(r[1])}${UNIT[c.num ?? ''] ?? ''}, so ${fmt(n)} becomes ${fmt(v!)}.` : '';
  if (inTalk && c.group === 'Patient') return { say: `Show ${lower(c.title)}`, sub: 'Your slide is kept. Back returns to it.' };
  if (inTalk && c.time) return { say: `Show ${daysWords(n ?? 0)} later`, sub: 'Your slide is kept. Back returns to it.' };
  if (c.time) return { say: `Move ${daysWords(n ?? 0)} ahead`, sub: `${n} days on the disease clock. It goes into History, so Undo takes it back.` };
  if (c.slide) return { say: c.title, sub: talk ? `${talk.short}, slide ${c.slide.at} of ${talk.slides}` : '' };
  switch (c.group) {
    case 'Treat': {
      if (c.title === 'TIPS' || c.title === 'DIPS') {
        const s = c.title === 'TIPS' ? p?.tips : p?.dips;
        if (s?.on) return { say: `Make the ${c.title} ${v} mm`, sub: `Today: ${an(s.d ?? 8)} ${s.d ?? 8} mm ${c.title}.${held}` };
        return { say: `Place ${an(v!)} ${v} mm ${c.title}`, sub: `Today: no stent.${held || ` A ${c.title} is ${r![0]} to ${r![1]} mm.`}` };
      }
      const drug = Object.entries(DRUGS).find(([, d]) => (d as { label: string }).label === c.title)?.[0];
      const on = drug ? !!p?.drugs?.[drug] : c.title === 'Diuretics' ? !!p?.diuretics : c.title === 'Anticoagulation' ? !!p?.anticoag : null;
      if (on != null) return { say: `${on ? 'Stop' : 'Start'} ${lower(c.title)}`, sub: on ? 'Today: given.' : 'Today: not given.' };
      if (c.title === 'Gastric balloon' || c.title === 'Esophageal balloon') {
        const up = c.title === 'Gastric balloon' ? !!p?.balloonGas : !!p?.balloonEso;
        return { say: `${up ? 'Let down' : 'Inflate'} the ${lower(c.title)}`, sub: up ? 'Today: inflated.' : 'Today: not in place.' };
      }
      if (c.title === 'Paracentesis') return { say: `Drain ${fmt(v!)} L, with albumin`, sub: held.trim() || `Type the liters: paracentesis 4.` };
      if (c.title === '1 L crystalloid' || c.title === '1 unit PRBC') return { say: `Give ${c.title === '1 unit PRBC' ? '1 unit of PRBC' : c.title}`, sub: '' };
      return { say: c.title, sub: c.hint };
    }
    case 'Change': {
      if (!r) return { say: c.title, sub: c.hint };
      const u = UNIT[c.num ?? ''] ?? '';
      if (c.title.startsWith('Narrow ')) return { say: `${c.title} by ${fmt(v!)}${u}`, sub: held.trim() };
      if (c.title.startsWith('Clot ')) return { say: `${c.title}, ${fmt(v!)}${u} of it`, sub: held.trim() };
      return { say: `Set ${lower(c.title)} to ${fmt(v!)}${u}`, sub: held.trim() };
    }
    case 'Go to': return c.title === 'Ascites' ? { say: 'Open the Ascites pane', sub: 'In the Tests card' } : { say: `Show the ${lower(c.title)}`, sub: 'On the figure, with its card' };
    case 'Patient': return { say: `Switch to ${lower(c.title)}`, sub: 'A new patient: the timeline starts again.' };
    case 'Present': return { say: `Start "${c.title}"`, sub: talk ? `${talk.minutes} min, ${talk.slides} slides` : '' };
    case 'History': return { say: `Open "${c.title}"`, sub: 'A history, played on the figure' };
    case 'Tests': return { say: `Open ${c.title}`, sub: 'In the Tests card' };
    case 'Time': return { say: c.title.startsWith('+') ? `Move ${c.title.slice(1)} ahead` : c.title, sub: '' };
    default: return { say: c.title, sub: c.hint };
  }
}
