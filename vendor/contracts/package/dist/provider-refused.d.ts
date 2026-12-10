/** The gateway's fixed `error.message` on its 502 `provider_error` for a request the provider refused as invalid. Matched whole by model-runtime, never kept. */
export declare const PROVIDER_REFUSED_MESSAGE = "The AI provider refused this request.";
/** The stable token the worker's model-call note carries for it (letters only, so it passes the failure-signal allow-list). The note's class is `request-rejected`, its status 502. */
export declare const PROVIDER_REFUSED_SIGNAL = "ProviderRefused";
/** Code's own fixed sentence after "<Label> request failed; " (the worker reads it whole). */
export declare const PROVIDER_REFUSED_DETAIL = "the AI provider refused the request";
/** What a person reads for it; the worker's next action ("retry the step") follows it. */
export declare const PROVIDER_REFUSED_WORDS = "The AI provider refused the request (Rovara is fixing this).";
