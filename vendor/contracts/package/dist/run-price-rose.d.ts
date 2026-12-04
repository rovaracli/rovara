/** The gateway's `error.reason` for a run refused because the model's rate is now above the rate the run was authorized at. */
export declare const RUN_PRICE_ROSE_REASON = "price_rose";
/** The plain words of that stop, for the step's error and its block reason. A STOP like the general price refusal: the step waits for the person's Retry, which authorizes the new price. */
export declare const RUN_PRICE_ROSE_MESSAGE = "The AI price for this model went up while the task was running. Start the step again to approve the new price.";
/** The stable token the model-call note carries for it (letters only, so it passes the failure-signal allow-list). */
export declare const RUN_PRICE_ROSE_SIGNAL = "RunPriceRose";
