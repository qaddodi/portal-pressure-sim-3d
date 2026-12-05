// The bridge between React Three Fiber and the one clock. The Canvas is created with frameloop="never"; this component, mounted inside
// it, draws a frame (R3F's advance(): useFrame subscribers, then the render) in the clock's render phase and nowhere else, and only on a FIGURE frame
// (clock.figureFrame: something that changes the 3D asked for it; a frame asked only by a card, a menu or a chart leaves the canvas's last picture up, as a figure that rests does). It asks
// for a frame when the canvas is resized or its context comes back. While the context is lost (scene/context-loss.ts) the render phase draws nothing; the other phases go on, so the figure is where it should be when it returns.
import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { clock, RENDER_ORDER } from './frame.ts';
import { glLost } from '../scene/gl-loss.ts';

export function ClockBridge() {
  const advance = useThree((s) => s.advance);
  const size = useThree((s) => s.size);
  const gl = useThree((s) => s.gl);
  useEffect(() => clock.on('render', (f) => { if (clock.figureFrame && !glLost()) advance(f.time / 1000); }, RENDER_ORDER.figure, { name: 'r3f', gated: true }), [advance]);
  useEffect(() => { clock.invalidate('resize'); }, [size.width, size.height]);
  useEffect(() => {
    const el = gl.domElement;
    const again = () => clock.invalidate('context-restored');
    el.addEventListener('webglcontextrestored', again);
    return () => el.removeEventListener('webglcontextrestored', again);
  }, [gl]);
  return null;
}
