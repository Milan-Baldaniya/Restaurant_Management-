import { COPY, type HowStep } from '@/site/copy/hinglish';

// The five stops of the order tracker are the approved chapter words (copy-spine.md): Scan, Order, Kitchen, Serve, Bill. Their keys are also the
// ids of the chapter wrappers and the hash of the tracker's links (#scan ... #bill).

export type ChapterKey = HowStep['key'];

export const CHAPTERS: readonly HowStep[] = COPY.how.steps;

/** The tracker's accessible name: the approved S4 lead (D4.36). */
export const TRACKER_LABEL = COPY.how.lead;
