/** A served reason as a proper sentence: capital first letter and a full stop (Code's fixed reasons are lower case phrases). */
export function reasonSentence(reason: string): string {
 const text = reason.trim();
 if (text === "") return text;
 const capital = text.charAt(0).toUpperCase() + text.slice(1);
 return /[.!?]$/u.test(capital) ? capital : capital + ".";
}

/** A failure as a person reads it: plain words, whether trying the step again can help, and the raw text kept for a small "Technical detail" line (only when the words changed it). */
export interface PlainFailure { words: string; retry: boolean; technical?: string }

/** Rovara Code's error codes, in the words a person uses. */
const CODE_WORDS: Readonly<Record<string, string>> = {
 RUNTIME_UNAVAILABLE: "Something Rovara needs didn't answer.",
 CONFIG_INVALID: "A setting for this task isn't valid.",
 FORBIDDEN: "Rovara wasn't allowed to do that.",
 TASK_NOT_FOUND: "Rovara couldn't find this task.",
};
const CODED = /^([A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+):\s*(.*)$/su;
const MODEL_CALL = /\bthe model call failed\b/iu;

/**
 * Maps a served failure text ("RUNTIME_UNAVAILABLE: the model call failed: unknown attempt 1; retry the step") to plain words. A failed model call reads "An AI call failed."; a
 * known code reads its own words; any other "CODE: message" drops the code and keeps the message. A text with no code and no known phrase is returned as the sentence it is.
 */
export function plainFailure(raw: string): PlainFailure {
 const text = raw.trim();
 if (MODEL_CALL.test(text)) return { words: "An AI call failed.", retry: true, technical: text };
 const coded = CODED.exec(text);
 if (coded === null) return { words: reasonSentence(text), retry: false };
 const known = CODE_WORDS[coded[1]!], message = coded[2]!.trim();
 return { words: known ?? (message === "" ? "Something went wrong." : reasonSentence(message)), retry: coded[1] === "RUNTIME_UNAVAILABLE", technical: text };
}
