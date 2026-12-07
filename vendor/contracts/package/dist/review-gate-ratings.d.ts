export type GateRatingValue = "full" | "notes only";
export type GateJob = "plan_check" | "code_review" | "security_review";
export declare const GATE_RATINGS_STATUS: "not yet measured";
export declare const GATE_RATINGS_AS_OF = "2026-12-06";
/** [plan check, code review, security review]. */
type Row = readonly [GateRatingValue, GateRatingValue, GateRatingValue];
export declare const GATE_RATING_ROWS: Record<string, Row>;
export {};
