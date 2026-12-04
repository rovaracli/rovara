// A refusal's words as the server sent them (Code's own sentence, or Cloud's own where Code said nothing readable): plain text, one line, cut at the cap. No list of sentences is checked, so a new wording of Code's is
// shown, not replaced. The fallback is for an error with no server words at all (a lost connection, an unreadable answer: no server status; or a blank message). The caller draws the result as text, never markup.
import { ApiError } from "./errors.js";

export const SERVER_WORDS_MAX = 400;

/** Server statuses whose sentence is Cloud's own or Code's refusal: every 4xx, and Cloud's own 501/502/503. Any other 5xx (a 500 or 504 from a fault or a proxy) reads the fallback, never its text. */
const shownStatus = (status: number): boolean => (status >= 400 && status < 500) || status === 501 || status === 502 || status === 503;

export function serverWords(error: unknown, fallback: string, max: number = SERVER_WORDS_MAX): string {
  if (!(error instanceof ApiError) || !shownStatus(error.status) || error.code === "INVALID_RESPONSE") return fallback;
  const words = error.message.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]+/gu, " ").replace(/ {2,}/gu, " ").trim();
  const characters = [...words];
  return words === "" ? fallback : characters.length > max ? `${characters.slice(0, max - 1).join("").trimEnd()}…` : words;
}
