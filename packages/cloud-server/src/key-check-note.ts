// When a key is saved, the store tests it with the provider first (the gateway client's provider-key-check: one free read-only call). The test answers only "ok", "refused" or
// "unavailable", and "unavailable" covers both a provider Rovara could not reach (a network problem from Rovara's Lambda, nothing to do with the key) and a provider that
// answered with an error (a rate limit, an outage). The person, and beta's proof of the Lambda's egress, need to know which. This notes, for the one save in progress, what the
// call actually did (no connection, or an HTTP status), and says it in words. It never holds the key or a response body.
import { AsyncLocalStorage } from "node:async_hooks";
import { providerKeyCheck, type ProviderKeyCheck } from "@preplabsai/rovara-gateway-client/provider-key-check";

export interface KeyCheckNote { provider?: string; kind?: "network" | "status"; status?: number }
const scope = new AsyncLocalStorage<KeyCheckNote>();

/** Runs one store call with a note the provider key test fills in. Never throws: the outcome or the error, and the note. */
export async function runNoted<T>(run: () => Promise<T>): Promise<{ value: T; note: KeyCheckNote } | { error: unknown; note: KeyCheckNote }> {
  const note: KeyCheckNote = {};
  try { return { value: await scope.run(note, run), note }; } catch (error) { return { error, note }; }
}

/** The provider key test, noting what its one call did for the save in progress. `fetch` is a test seam. */
export function observedKeyCheck(options: { fetch?: typeof fetch } = {}): ProviderKeyCheck {
  const base = options.fetch ?? fetch;
  return (provider, key) => providerKeyCheck({
    fetch: (async (input: string | URL | Request, init?: RequestInit) => {
      const note = scope.getStore();
      if (note !== undefined) note.provider = provider;
      try {
        const answer = await base(input, init);
        if (note !== undefined) { note.kind = "status"; note.status = answer.status; }
        return answer;
      } catch (error) {
        if (note !== undefined) note.kind = "network";
        throw error;
      }
    }),
  })(provider, key);
}

const NAMES: Readonly<Record<string, string>> = { anthropic: "Anthropic", openai: "OpenAI", openrouter: "OpenRouter", gemini: "Google AI Studio" };
/**
 * The words for a key test that said "unavailable": Rovara could not reach the provider (the key may be fine), or the provider answered with an error. Undefined when the note says
 * nothing (no call was made, or it was not a provider test): the caller keeps its own words. Fixed sentences: nothing of a response is repeated.
 */
export function keyCheckUnavailableWords(note: KeyCheckNote): { message: string; reason: "provider_unreachable" | "provider_error" } | undefined {
  const name = note.provider === undefined ? undefined : NAMES[note.provider];
  if (name === undefined) return undefined;
  if (note.kind === "network") return { reason: "provider_unreachable", message: `Rovara couldn't reach ${name} to test this key, so nothing was saved. This is a connection problem from Rovara to ${name}, not a problem with your key. Try again in a moment.` };
  if (note.kind === "status" && note.status !== undefined) return { reason: "provider_error", message: `${name} answered the key test with an error (HTTP ${String(note.status)}), so nothing was saved. Try again in a moment.` };
  return undefined;
}

/**
 * The words for a key the provider rejected (its test answered "refused"): which provider, and the HTTP status it answered with (so a 401 is told from a 403), in fixed sentences.
 * Undefined when the note says nothing: the caller keeps its generic refusal.
 */
export function keyRefusedWords(note: KeyCheckNote): { message: string; reason: "key_refused" } | undefined {
  const name = note.provider === undefined ? undefined : NAMES[note.provider];
  if (name === undefined || note.kind !== "status" || note.status === undefined) return undefined;
  return { reason: "key_refused", message: `${name} refused this key (HTTP ${String(note.status)}), so nothing was saved. Check that you copied the whole key, and that it has not been revoked or expired, then try again.` };
}
