// The words of the page's own headings (outline: headings.tsx). The figure's heading names the view that is up, as the view switch shows it.
import { VIEWS, type ViewId } from '../shell/views.ts';

export const APP_TITLE = 'Portal Pressure Simulator';

/** "Figure: Anatomy" (the view switch's own word for the view). */
export const figureHeading = (view: ViewId): string => `Figure: ${VIEWS.find((v) => v.id === view)?.label ?? ''}`.replace(/: $/, '');
