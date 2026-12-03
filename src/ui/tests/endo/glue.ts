// The Glue press of the gastric view (GastricView.tsx): the model closes the fundal varix and the figure casts the glue.
// Its own file: the view asks the clock for page-only frames, and a file that does may not reach the scene (tests/figure-dirty.test.ts).
import { updateParams } from '../../action/params.ts';
import { appEnv } from '../../treat/env.ts';
import { sceneApi } from '../../../scene/api.ts';
import { procLabel } from '../../../scene/procedures/copied/procedure-names.js';
import { GASTRIC_WORDS as G } from './gastric.ts';

/** The glue goes in: the model closes the fundal varix (occluded.C2, the same change the EUS coils-and-glue play makes: proc-anim.js ENDO.eusglue.apply). */
export function glueNow(): void {
  if (updateParams({ occluded: { C2: true } }, { label: procLabel('glue') })) { appEnv.say(G.glueSaid); sceneApi.procedure.castGlue(); }
}
