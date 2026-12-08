// The vessel cross-section on a vessel card, under its Thrombus slider: the slide instrument's own LumenCard (one drawing, charts/lumen), fed the patient's stenosis and thrombus for this vessel,
// so the clot grows as the slider moves. Its height is reserved by CSS from the first frame (action.css .ac-fig), so the card never changes size.
import { LumenCard } from '../charts/lumen/LumenCard.tsx';
import { CARD_FIG_CAP, CARD_FIG_CAP_PHONE } from '../charts/lumen/model.ts';
import { useUi } from '../ui-store.ts';
import { currentParams, useParamsTick } from './params.ts';

export function LumenFigure({ vessel }: { vessel: string }) {
  useParamsTick((s) => s.tick);
  const phone = useUi((s) => s.device.startsWith('phone'));
  return <LumenCard params={currentParams()} vessel={vessel} noName cap={phone ? CARD_FIG_CAP_PHONE : CARD_FIG_CAP} />;
}
