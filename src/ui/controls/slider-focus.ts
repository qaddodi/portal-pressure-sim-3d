// Where focus goes when a slider's − and + open and fold (review 16 Dec, INT-02). The range is inert while − and + are up and the step buttons are inert once folded, so a focus call made BEFORE the
// commit that changes that lands on nothing, and the focus falls to the page: then Esc went to the card or sheet under the slider, and in a talk it
// ended the talk. A pure rule, so a node test holds it.

/** Why − and + folded: Esc, the timer (nothing touched for STEPPER_IDLE_MS), or a tap of the value. */
export type FoldBy = 'esc' | 'idle' | 'tap';
/** Where focus is wanted once the commit has landed: into the steps (they just opened) or onto the range (they just folded); null leaves it where it is. */
export type Want = 'steps' | 'range' | null;

/** After a fold: Esc, or focus that was on − or +, goes back to the range (else it would fall to the page); a tap or the timer leaves focus where the person put it. A row that lets go of focus for
 *  the deck's arrows (`blurOnLetGo`, a slide's What if) takes none. */
export const foldWants = (by: FoldBy, focusInSteps: boolean, blurOnLetGo: boolean): Want => ((by === 'esc' || focusInSteps) && !blurOnLetGo ? 'range' : null);

/** Whether the commit a wish was made for has landed: the steps are up for 'steps', folded for 'range'. Focus before that lands on an inert node and does nothing. */
export const commitLanded = (want: Want, stepsUp: boolean): boolean => want !== null && (want === 'steps') === stepsUp;
