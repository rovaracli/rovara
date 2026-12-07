export const GATE_RATINGS_STATUS = "not yet measured";
export const GATE_RATINGS_AS_OF = "2026-12-06";
const FULL = ["full", "full", "full"];
const NOTES = ["notes only", "notes only", "notes only"];
const NOT_SECURITY = ["full", "full", "notes only"];
export const GATE_RATING_ROWS = {
    "claude-fable-5-2": FULL, "claude-fable-5-1": FULL, "claude-fable-5": FULL,
    "claude-opus-5-5": FULL, "claude-opus-5": FULL, "claude-opus-4-8": FULL, "claude-opus-4-7": FULL, "claude-opus-4-6": FULL,
    "claude-sonnet-5-5": FULL, "claude-sonnet-5": FULL, "claude-sonnet-4-6": NOT_SECURITY,
    "claude-haiku-5-5": NOTES,
    "gpt-6-2-astra": FULL, "gpt-6-2-sol": FULL, "gpt-6-1-sol": FULL, "gpt-6-astra": FULL, "gpt-6-sol": FULL,
    "gpt-5-6-sol": FULL, "gpt-5-6-terra": NOT_SECURITY, "gpt-5-5": FULL, "gpt-5-4": FULL,
    // The OpenAI models the pilot runs on today (gpt-5 and its point releases) must keep blocking until the measured ratings replace this list: an absent row would silently turn their review into notes.
    "gpt-5": FULL, "gpt-5-pro": FULL, "gpt-5-1": FULL, "gpt-5-2": FULL,
    "gpt-6-1-terra": NOTES,
    "glm-5": NOTES, "glm-4-7": NOTES, "kimi-k3": NOTES,
};
