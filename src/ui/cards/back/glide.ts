// The cards' segmented controls (Cards / Readings, the four groups) take the one gliding chosen piece Treat's tabs wear (treat/seg-glide.copied.ts): a change of choice slides the raised
// half from the old button to the new one, never a crossfade in place (owner, 1 Dec 2026 5:53 PM: the card UI "clunky"). Each control runs its own glide, rooted on itself, so Treat's
// own (startSegGlideOn, one at a time) is never stopped by it.
import { useEffect, useState } from 'react';
import { startSegGlide } from '../../treat/seg-glide.copied.ts';

/** A ref for a Tabs strip: while it is in the page, its chosen piece glides. */
export function useSegGlide(): (el: HTMLDivElement | null) => void {
  const [el, setEl] = useState<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!el) return undefined;
    const g = startSegGlide(el) as { stop(): void } | null;
    return () => g?.stop();
  }, [el]);
  return setEl;
}
