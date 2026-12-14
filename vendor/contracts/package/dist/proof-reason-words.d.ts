import type { ProofRequirement, ProofSummary } from "./proof-record.js";
/**
 * The reason as a person can act on it. A reason this table does not know is returned as it is (never dropped, never guessed), so a rule added later still reads its own sentence until it is added here. The "being reviewed" sentence
 * (`TEST_REQUIREMENT_WORDS.review_not_asked`) is left as it is: the task page compares it to say "checking", and words it its own way.
 */
export declare function actionableReasonOf(reason: string | undefined): string | undefined;
/**
 * The reviewer's own reason, for the "Why" fold behind a failed review: one line, redacted again, and only where the independent review ran and a question failed. It is a model's words, so the page marks it as the AI reviewer's and never
 * lets it stand in for the fixed reason beside it. Undefined where there is none (a review that passed, did not run, or a requirement the review never judged).
 */
export declare function reviewerWordsOf(requirement: Pick<ProofRequirement, "testReview">): string | undefined;
/**
 * The proof as the task view serves it: every reason said as the table above, and the reviewer's own words kept apart for the "Why" fold (`reviewerWords`). Counts, states, evidence and checks are copied as they are. A record whose reasons
 * all read the same is returned as it is (same object).
 */
export declare function actionableProof(proof: ProofSummary): ProofSummary;
