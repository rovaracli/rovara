export declare const REPLY_PROVENANCES: readonly ["before_task", "independent", "task_made"];
export type ReplyProvenance = (typeof REPLY_PROVENANCES)[number];
/** What a served call is classed as in the ledger and the evidence. */
export declare const REPLY_RESULT_CLASSES: readonly ["before_task", "independent", "task_made", "failure_pack", "unmatched", "not_served"];
export type ReplyResultClass = (typeof REPLY_RESULT_CLASSES)[number];
/** The sub-origin of a `before_task` reply (kept as a field: the plan's O71 and DECISIONS 161 list the first four). `repo_file_at_base`: the reply is in a repo file of the task's BASE COMMIT and nothing more is known of who wrote it (the honest default of Part B's loader: a repo file cannot say whether the customer or an earlier task wrote it). */
export declare const BEFORE_TASK_ORIGINS: readonly ["customer_written", "setup_agent_from_fakes", "real_recording_capped", "prompt_and_expected_shape", "repo_file_at_base"];
export type BeforeTaskOrigin = (typeof BEFORE_TASK_ORIGINS)[number];
/** Whether a value is exactly one of the three provenances (a string with an exact spelling; nothing inherited, nothing coerced). */
export declare function isReplyProvenance(value: unknown): value is ReplyProvenance;
/** Whether a value is exactly one of the result classes. */
export declare function isReplyResultClass(value: unknown): value is ReplyResultClass;
/**
 * THE ONE RULE for whether a reply of this provenance or class counts toward "proven with scripted AI replies" (DECISIONS 161 as amended by 192a). The Proof table, TE-A3's `scriptedRepliesCountTowardProof` and the
 * helper's ledger all follow it:
 *   `before_task`  counts.
 *   `task_made`    counts ONLY when `realModel` is exactly "confirmed": the same test also passed on the real model in the final check. A caller with no real-model result (the helper's ledger, a per-call answer) passes
 *                  none, so for it a `task_made` reply never counts.
 *   `independent`  never counts (192a parks the independent reply agent), whatever the real model says.
 * `failure_pack`, `unmatched`, `not_served` and any unknown, missing or mis-spelled value are false: fail closed. The failure pack never proves a change, whatever else is true of the call.
 */
export declare function replyCountsTowardProof(value: unknown, realModel?: unknown): boolean;
/** The fixed words the evidence and the PR use (code, never data). Nothing scripted is ever called "Real" (DECISIONS 161); recorded real calls have their own label in TE-F8. */
export declare const REPLY_PROVENANCE_LABELS: Readonly<Record<ReplyResultClass, string>>;
/** The label of a class; anything unknown gets the `task_made` words. */
export declare function replyLabelOf(value: unknown): string;
