// One-plan C.1: the words a person must never see (the engine may use them; renderers may not). One deliberate wording pin: a screen test fails when its rendered text contains any of them.
// Matched as whole words, case-sensitive where the word is a proper name or code; `Quick` and `Full` only as the old path names ("Quick task", "Full path", standing alone in a choice).
export const BANNED_WORDS: readonly (string | RegExp)[] = [
 /\bsessions?\b/iu, /\bcandidate\b/iu, /\bdigest\b/iu, /\bschemaVersion\b/u, /\brevision\b/iu, /\binstall lines\b/iu, /\binstall script\b/iu, /\bdev container\b/iu, /\breadiness\b/iu, /\brecipe\b/iu,
 /\bmeta repo\b/iu, /\boperator records?\b/iu, /Rovara Code\b/u, /\bcore engine\b/iu, /Rovara's task engine/u, /execute-api/u, /Understand step/u, /Behind the scenes/u, /Switched AI model/u, /\btool call\b/iu,
 /\bmemory search\b/iu, /RUNTIME_UNAVAILABLE/u, /TASK-READ-FAILED/u, /\borg_[0-9a-z]{6,}/u, /\[U\+[0-9A-F]{4}\]/u, /\bQuick\b/u, /\bFull\b(?! text)/u, /\bclaude-[a-z0-9-]+\b/u, /coming in a later update/iu, /coming later/iu,
];
/** The banned words found in a page's text (empty when it is clean). */
export function bannedWordsIn(text: string): string[] {
 return BANNED_WORDS.flatMap(word => { const match = typeof word === "string" ? (text.includes(word) ? word : undefined) : word.exec(text)?.[0];return match === undefined ? [] : [match]; });
}
