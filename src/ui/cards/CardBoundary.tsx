import { Component, type ReactNode } from 'react';
import { noteFault } from '../../boot/crash-net.ts';

/** A card that fails to render must never blank the app (the Back crash, 20 Nov: one card threw and React emptied the whole root).
 *  The cards go; the figure, the controls and the talk stay, and the next slide's cards try again (`resetKey`). */
export class CardBoundary extends Component<{ children: ReactNode; resetKey?: string }, { failed: string | null }> {
  state = { failed: null as string | null };
  static getDerivedStateFromError(e: unknown) { return { failed: e instanceof Error ? e.message : String(e) }; }
  componentDidCatch(e: unknown) { noteFault('react:card', e); console.error('[cards] a card failed to render; the deck goes on without it', e); }
  componentDidUpdate(prev: { resetKey?: string }) { if (this.state.failed && prev.resetKey !== this.props.resetKey) this.setState({ failed: null }); }
  render() { return this.state.failed ? null : this.props.children; }
}

/** A card of the next slide, built out of sight (next-cards.ts), is fenced on its own.
 *  If it fails to render while it waits, only it is given up: `onFail` tells the layer, which stops building that card, and the slide's cards then come in as they always did, on their own render.
 *  Once it is the card on screen (`catches` off) the fence lets the error through to the card layer's boundary, exactly as before the cards were built ahead. */
export class PreFence extends Component<{ children: ReactNode; catches: boolean; onFail(): void }, { failed: boolean; error: unknown }> {
  state = { failed: false, error: null as unknown };
  static getDerivedStateFromError(error: unknown) { return { failed: true, error }; }
  componentDidCatch(e: unknown) {
    if (!this.props.catches) return;
    noteFault('react:pre-card', e);
    console.error('[cards] a card built ahead failed to render; it is built when its slide comes', e);
    this.props.onFail();
  }
  render() {
    if (!this.state.failed) return this.props.children;
    if (this.props.catches) return null;
    throw this.state.error;
  }
}
