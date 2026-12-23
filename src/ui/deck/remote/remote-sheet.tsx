// The phone's bottom sheet (the slide list, the talk timer): the scrim closes it, and so does Done.
import type { ReactNode } from 'react';
import { Button, Control } from '../../surface/Button.tsx';
import { Fade } from '../../fade.tsx';

export function Sheet({ open, label, title, close, top, tall, children }: {
  open: boolean; label: string; title: string; close(): void; children: ReactNode;
  /** stays over the list as it scrolls */
  top?: ReactNode; tall?: boolean;
}) {
  return (
    <Fade on={open} as="div" className="rm-over">
      <Control className="rm-scrim" aria-label={`Close ${label.toLowerCase()}`} onClick={close} />
      <nav className="rm-sheet" data-open={open ? '' : undefined} data-tall={tall ? '' : undefined} aria-label={label}>
        <header><h2>{title}</h2><Button kind="text" onClick={close}>Done</Button></header>
        {top}
        <div className="rm-list">{children}</div>
      </nav>
    </Fade>
  );
}
