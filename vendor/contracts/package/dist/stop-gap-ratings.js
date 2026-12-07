/** The date the stop-gap rows were written. */
export const STOP_GAP_AS_OF = "2026-12-06";
const FULL = { plan_check: "full", code_review: "full", security_review: "full" };
const NOT_SECURITY = { plan_check: "full", code_review: "full", security_review: "light" };
const NOTES = { plan_check: "light", code_review: "light", security_review: "light" };
export const STOP_GAP_ROWS = Object.freeze({
    "claude-fable-5-2": { order: 0, jobs: FULL }, "claude-fable-5-1": { order: 0, jobs: FULL }, "claude-fable-5": { order: 0, jobs: FULL },
    "claude-opus-5-5": { order: 0, jobs: FULL }, "claude-opus-5": { order: 0, jobs: FULL }, "claude-opus-4-8": { order: 0, jobs: FULL }, "claude-opus-4-7": { order: 0, jobs: FULL }, "claude-opus-4-6": { order: 0, jobs: FULL },
    "claude-sonnet-5-5": { order: 1, jobs: FULL }, "claude-sonnet-5": { order: 1, jobs: FULL }, "claude-sonnet-4-6": { order: 1, jobs: NOT_SECURITY },
    "claude-haiku-5-5": { order: 2, jobs: NOTES }, "claude-haiku-4-5": { order: 2, jobs: NOTES },
    "gpt-6-2-astra": { order: 0, jobs: FULL }, "gpt-6-2-sol": { order: 0, jobs: FULL }, "gpt-6-1-sol": { order: 0, jobs: FULL }, "gpt-6-astra": { order: 0, jobs: FULL }, "gpt-6-sol": { order: 0, jobs: FULL },
    "gpt-5-6-sol": { order: 0, jobs: FULL }, "gpt-5-6-terra": { order: 1, jobs: NOT_SECURITY }, "gpt-5-5": { order: 0, jobs: FULL }, "gpt-5-4": { order: 0, jobs: FULL },
    // The OpenAI models the pilot runs on today (gpt-5 and its point releases) keep blocking until measured ratings replace these rows: an absent row would silently turn their review into notes.
    "gpt-5": { order: 0, jobs: FULL }, "gpt-5-pro": { order: 0, jobs: FULL }, "gpt-5-1": { order: 0, jobs: FULL }, "gpt-5-2": { order: 0, jobs: FULL },
    "gpt-6-1-terra": { order: 2, jobs: NOTES }, "gpt-6-luna": { order: 2, jobs: NOTES },
    "glm-5": { order: 2, jobs: NOTES }, "glm-4-7": { order: 2, jobs: NOTES }, "kimi-k3": { order: 2, jobs: NOTES }, "kimi-k3-1": { order: 2, jobs: NOTES },
});
