// A look asked for a picture is in force on the page when `html.dataset.look` (set by applyLook inside the look glide's applier) names it.
// 'system' is a choice, never a resolved look: nothing to wait for.
export const lookInForce = (look: string, root: { dataset: Record<string, string | undefined> }): boolean => look === 'system' || root.dataset.look === look;
