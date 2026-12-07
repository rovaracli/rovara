import type { RatingBand, RatingJob } from "./model-ratings.js";
/** The date the stop-gap rows were written. */
export declare const STOP_GAP_AS_OF = "2026-12-06";
type Bands = Readonly<Partial<Record<RatingJob, RatingBand>>>;
export interface StopGapRow {
    order: number;
    jobs: Bands;
}
export declare const STOP_GAP_ROWS: Readonly<Record<string, StopGapRow>>;
export {};
