// The registry entry of the paper card (tool kind 'study'). The specimen is a made-up paper, so the gallery shows a look and never a claim.
import type { ChartKind } from '../registry.ts';
import { studyFrame } from './frame.ts';
import type { Study } from '../../../decks/study.ts';

const SPECIMEN: Study = {
  authors: 'Specimen', year: 2000, journal: 'Journal of Examples', who: 'A made-up group of 100 people, to show the card.', counted: 'A made-up count, over a made-up year.',
  found: 'A made-up finding, with one number in it: 42.', limit: 'A made-up limit, so the card shows where one goes.', where: 'Nowhere in particular.',
};

export const studyEntry: ChartKind = {
  kind: 'study', what: 'A paper: year, journal, who was studied, what was counted, what was found, the limit and where', slides: 0, status: 'done',
  specimens: [{ id: 'paper', label: 'A made-up paper (specimen words)', build: (c) => studyFrame(SPECIMEN, c) }],
};
