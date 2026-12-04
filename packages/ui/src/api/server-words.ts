// A refusal's words as the server sent them (Code's own sentence, or Cloud's own where Code said nothing readable): plain text, one line, cut at the cap. No list of sentences is checked, so a new wording of Code's is
// shown, not replaced. The fallback is for an error with no server words at all (a lost connection, an unreadable answer: no server status; or a blank message). The caller draws the result as text, never markup.
import { ApiError } from "./errors.js";

export const SERVER_WORDS_MAX = 400;

export function serverWords(error: unknown, fallback: string, max: number = SERVER_WORDS_MAX): string {
  if (!(error instanceof ApiError) || error.status < 400 || error.code === "INVALID_RESPONSE") return fallback;
  const words = error.message.replace(/[\p{Cc}\p{Cf}]+/gu, " ").replace(/ {2,}/gu, " ").trim();
  return words === "" ? fallback : words.length > max ? `${words.slice(0, max - 1).trimEnd()}…` : words;
}
