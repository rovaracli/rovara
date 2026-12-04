/** Deployment/runtime timing shared below infra and broker; no provider dependency. */
export declare const CORE_DISPATCH_VISIBILITY_SECONDS = 120;
/** The hosted dispatcher's complete worker POST, including response headers. */
export declare const WORKER_POST_TIMEOUT_MS = 10000;
/** The entire hosted claimant expires before it can be reclaimed. */
export declare const CORE_DISPATCHER_TIMEOUT_SECONDS = 60;
export declare const CORE_DISPATCH_CLAIM_STALE_MS: number;
/** The broker hosts the durable outbox relay: Lambda bounds its entire enqueue
 * (queue discovery, SDK retries and send) by this invocation lifetime. */
export declare const CORE_BROKER_TIMEOUT_SECONDS = 30;
/** A hosted relay invocation has expired before its successor takes ownership.
 * The POST-sized margin also keeps relay recovery inside dispatch freshness. */
export declare const OUTBOX_RELAY_OWNERSHIP_MS: number;
