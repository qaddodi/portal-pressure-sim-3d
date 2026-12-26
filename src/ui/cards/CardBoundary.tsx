import { Component, type ReactNode } from 'react';
import { noteFault } from '../../boot/crash-net.ts';
import { retryFailedChunks } from '../../boot/lazy-retry.ts';

/** A card, a lecture control or a sheet that fails to render goes alone and tries again on `resetKey` (the Back crash, 20 Nov); the figure and talk stay.
 *  `name` says which part it was; `onFail` shuts what it left open. */
export class CardBoundary extends Component<{ children: ReactNode; resetKey?: string; name?: string; onFail?: (e: unknown) => void }, { failed: string | null }> {
  state = { failed: null as string | null };
  static getDerivedStateFromError(e: unknown) { return { failed: e instanceof Error ? e.message : String(e) }; }
  componentDidCatch(e: unknown) {
    const { name = 'card', onFail } = this.props;
    noteFault(`react:${name}`, e); console.error(`[parts] ${name} failed to render; the rest of the app goes on without it`, e);
    onFail?.(e);
  }
  componentDidUpdate(prev: { resetKey?: string }) { if (this.state.failed && prev.resetKey !== this.props.resetKey) { retryFailedChunks(); this.setState({ failed: null }); } }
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
