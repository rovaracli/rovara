export const QUEUE_LIMITS = {
    /** Largest message body, as compact JSON, in UTF-8 bytes. */
    maxBodyBytes: 256 * 1_024,
    /** Most messages one `receive` returns. */
    maxReceive: 10,
    /** Longest visibility timeout, in seconds. A delay is limited by the queue's `capabilities.maxDelaySeconds`. */
    maxSeconds: 12 * 60 * 60,
    /** An adapter keeps duplicate-suppression ids for at least this long. */
    dedupeWindowSeconds: 5 * 60,
};
// ---- The transactional outbox ----
/**
 * The index an outbox needs from its document store: a sparse index of the messages not yet relayed. A pending message's
 * `outboxState` is `PENDING#<company>`, so one company's relay reads only its own messages (a hot single partition would not scale).
 */
export const OUTBOX_PENDING_INDEX = { name: "outbox-pending", partitionAttribute: "outboxState", sortAttribute: "outboxStagedAt", sortType: "string" };
