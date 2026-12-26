// The app shell. Layers, bottom to top: the stage (3D, one canvas), tags, cards, chrome. Each layer is owned by its own folder:
//   scene/Stage.tsx (scene thread) · scene/labels (deck thread) · ui/cards + wallet (cards thread) · ui/shell + settings (cards thread)
// The shell mounts the pieces in this order and adds nothing of its own, so each thread edits only its folder.
import { Stage } from './scene/Stage.tsx';
import { LabelLayer } from './scene/labels/LabelLayer.tsx';
import { CircuitCaptions } from './scene/circuit/CircuitCaptions.tsx';
import { LobuleCaptions } from './scene/lobule/LobuleCaptions.tsx';
import { SinusoidCaptions } from './scene/sinusoid/SinusoidCaptions.tsx';
import { Shell } from './ui/shell/Shell.tsx';
import { useEngine } from './engine/index.ts';
import { BuildPill } from './ui/shell/BuildPill.tsx';
import { AppBoundary, CrashCard } from './ui/shell/AppBoundary.tsx';
import { CardBoundary } from './ui/cards/CardBoundary.tsx';
import { useShell } from './ui/shell/store.ts';
import { ErrorNote } from './ui/shell/ErrorNote.tsx';
import { ContextNote } from './scene/ContextNote.tsx';

export function App() {
  const status = useEngine((s) => s.status);
  const view = useShell((s) => s.view);
  return (
    <>
      {/* two safety nets (P0-1): the figure's own (the shell keeps working), and the overlays' (a caption that throws is dropped, the figure and the controls stay); main.tsx puts the root one around the whole app */}
      <AppBoundary layer="figure"><Stage /></AppBoundary>
      {/* each label layer has a net of its own: one that throws is dropped alone (4 Dec: the Sinusoid's captions threw on mount,
          and the one shared net took the Anatomy's, the Circuit's and the Lobule's names with it) */}
      <CardBoundary resetKey={view}><LabelLayer /></CardBoundary>
      <CardBoundary resetKey={view}><CircuitCaptions /></CardBoundary>
      <CardBoundary resetKey={view}><LobuleCaptions /></CardBoundary>
      <CardBoundary resetKey={view}><SinusoidCaptions /></CardBoundary>
      <ContextNote />
      <ErrorNote />
      <Shell />
      {import.meta.env.VITE_CHANNEL === 'preview' && <BuildPill />}
      {status === 'crashed' && <EngineStopped />}
    </>
  );
}

/** The simulation's worker died or stopped answering after the app was up (engine/client.ts sets status 'crashed'): the figure would otherwise stay as it was, frozen. The card says so, with Reload (state kept). */
export function EngineStopped() {
  const crash = useEngine((s) => s.crash);
  return <CrashCard layer="engine" message={crash ?? 'The simulation stopped.'} />;
}
