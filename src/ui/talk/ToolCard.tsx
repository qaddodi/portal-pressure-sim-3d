// The chart of a slide's data card, as the card layer mounts it. The charts themselves (every chart family's card, model and data: ToolCardBody.tsx) are a part of the
// app only a talk opens, so they are their own chunk and a normal load never downloads them (until 19 Nov 2026 they were in the boot entry). A talk waits for the
// chunk before it opens (ui/shell/talk.ts), and the page reads it in once it is idle (boot/warm.ts), so a slide's card never shows before its chart can draw:
// this component only renders nothing in the moment a chunk that failed to load is asked for again.
import { useEffect, useState, type ComponentType, type ReactNode } from 'react';
import { loadToolCard, toolCardBody, type ToolCardProps } from './tool-card-load.ts';
import { toolBoxKind } from './tool-box.ts';
import { ToolRoom, useToolRoom } from './tool-room.ts';

export function ToolCard(props: ToolCardProps): ReactNode {
  const [B, setB] = useState<ComponentType<ToolCardProps> | null>(toolCardBody);
  useEffect(() => { let on = true; if (!B) void loadToolCard().then(() => { const b = toolCardBody(); if (on && b) setB(() => b); }); return () => { on = false; }; }, [B]);
  // the original box (presenter-tools.js `.pz-tool[data-kind]`): its lifted rules size and fit each chart by the kind on it (the profile's height, the scope's row), so a chart is never mounted bare
  const kind = toolBoxKind(props.slide);
  // the room the card leaves this box (presenter-zoom.js toolRoom): measured from the card, handed to the picture
  const [box, room] = useToolRoom();
  // (the chart code has not arrived: the box stands, empty, and marked, so the card waits for the picture and never lands as its header alone: card-want.ts openCharts)
  if (!B) return kind ? <div ref={box} className="pz-tool" data-kind={kind} data-pending-tool="" /> : null;
  return B ? (kind ? <div ref={box} className="pz-tool" data-kind={kind}><ToolRoom.Provider value={room}><B {...props} /></ToolRoom.Provider></div> : <B {...props} />) : null;
}
