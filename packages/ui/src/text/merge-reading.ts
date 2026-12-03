/** The words Rovara Code gives a pull request it has not finished reading from GitHub (Code's `notTrackedYet`: its current sentence, and the older one Cloud's copy still holds). */
const STILL_READING = /\b(?:still loading|haven't finished reading|have not finished reading) this pull request\b/iu;
/** True when a merge message only says Rovara has not finished reading the pull request: the page waits and asks again by itself, it never asks the person to. */
export const isStillReading = (message: string | undefined): boolean => message !== undefined && STILL_READING.test(message);

/** How often the page asks again while the pull request is being read, and when it says the wait is longer than usual. */
export const READING_POLL_MS = 5_000, READING_SLOW_MS = 120_000;
export const READING_WORDS = "Rovara is reading this pull request from GitHub. This updates by itself.";
export const READING_SLOW_WORDS = "This is taking longer than usual. Rovara keeps checking.";
