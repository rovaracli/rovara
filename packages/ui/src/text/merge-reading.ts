/** The words Rovara Code gives a pull request it has not finished reading from GitHub (Code's `notTrackedYet`: its current sentence, and the older one Cloud's copy still holds). */
const STILL_READING = /\b(?:still loading|haven't finished reading|have not finished reading) this pull request\b/iu;
/** True when a merge message only says Rovara has not finished reading the pull request: the page waits and asks again by itself, it never asks the person to. */
export const isStillReading = (message: string | undefined): boolean => message !== undefined && STILL_READING.test(message);

/** How often the page asks again while the pull request is being read, and when it says the wait is longer than usual. */
export const READING_POLL_MS = 5_000, READING_SLOW_MS = 120_000;
export const READING_WORDS = "Rovara is reading this pull request from GitHub. This updates by itself.";
export const READING_SLOW_WORDS = "This is taking longer than usual. Rovara keeps checking.";

/**
 * PR-SETTLING-1208: Code's two sentences for a pull request it is still settling by itself: a draft while it looks for CI (`draftSettling`), and a no-CI draft it will mark ready once its own checks and reviews pass (`draftNoCi`).
 * Both end by themselves, but only in Code: the page has to ask again, or it keeps showing the old sentence for ever (the tab that never said "ready" after the head was ready).
 */
const SETTLING = /\b(?:draft while Rovara checks whether this repository has CI|Rovara marks it ready once its own checks and reviews pass)\b/iu;
export const isStillSettling = (message: string | undefined): boolean => message !== undefined && SETTLING.test(message);
/** True while Code is reading or settling the pull request on its own, so the page asks again by itself. */
export const isWaitingOnRovara = (message: string | undefined): boolean => isStillReading(message) || isStillSettling(message);

/** After this long without an answer the page stops asking by itself and says so: a read never sits at "checking" for ever. */
export const READING_STALLED_MS = 10 * 60_000;
export const READING_STALLED_WORDS = "Rovara couldn't finish reading this pull request. It has stopped asking by itself. Read it again, or open the pull request on GitHub.";
/** A no-CI draft waits for Rovara's own checks and for reviews, which can take hours: that is not a read that failed, so it does not say one did. */
export const WAITING_STALLED_WORDS = "Rovara hasn't marked this pull request ready yet. It has stopped asking by itself. Read it again, or open the pull request on GitHub.";
const OWN_CHECKS = /\bRovara marks it ready once its own checks and reviews pass\b/iu;
export const stalledWordsOf = (message: string | undefined): string => message !== undefined && OWN_CHECKS.test(message) && !isStillReading(message) ? WAITING_STALLED_WORDS : READING_STALLED_WORDS;
export const SETTLING_WORDS = "Rovara is still checking this pull request. This updates by itself.";
