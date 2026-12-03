// Code PR #1842: a wiki build can end `page_too_large` (one page needed more than its share of the build budget). The word travels like `code_moved`: Cloud's server rebuilder accepts it with Code's sentence
// (which names the share in dollars, so it is a template), the app's contract lists it, and an end word nobody knows yet is fail-safe (a generic "The wiki build stopped." with Continue), never a refusal.
import { describe, expect, it } from "vitest";
import { WIKI_PAGE_TOO_LARGE_SENTENCE, WIKI_SETUP_CODE_WORDS, WIKI_SETUP_END_WORDS, WIKI_SETUP_SENTENCES, WIKI_SETUP_WORDS, WikiSetupBuildSchema } from "../../packages/contracts/src/app-wiki-setup.js";
import { buildAnswer } from "../../packages/cloud-server/src/wiki-setup-routes.js";

const tooLarge = (share: string) => `One page needed more than its share (${share}) of the build budget. Nothing was charged past it. The pages it finished are kept. Continue tries that page once more; if it is still too large, it is skipped and the build goes on.`;
const view = (extra: Record<string, unknown> = {}) => ({
  status: "stopped", limits: { pages: 300, budgetCents: 2_500, wallClockMin: 180, pageReserveCents: 300 }, payer: "project", startedAt: "2026-12-03T10:00:00.000Z", canContinue: true, canManage: true, aiKey: "connected", agents: { on: true },
  summary: { pagesPlanned: 40, pagesWritten: 12, pagesKeptFromEarlier: 0, claimsKept: 70, claimsDropped: 2, spentCents: 900 }, wiki: { pages: 12, refreshPages: 1 }, ...extra,
});

describe("page_too_large", () => {
  it("is an app end word, with Code's fixed sentence, and the share-naming sentence reads as the template", () => {
    expect(WIKI_SETUP_END_WORDS).toContain("page_too_large");
    expect(WIKI_SETUP_CODE_WORDS.page_too_large).toBe("One page needed more than its share of the build budget. Nothing was charged past it. The pages it finished are kept.");
    for (const share of ["$3", "$2.50", "$0.10", "$5"]) expect(WIKI_PAGE_TOO_LARGE_SENTENCE.test(tooLarge(share)), share).toBe(true);
    for (const share of ["$", "3", "$x", "$3.5", "$1234", "$-3"]) expect(WIKI_PAGE_TOO_LARGE_SENTENCE.test(tooLarge(share)), share).toBe(false);
  });

  it("the server rebuilder passes the word with either of Code's sentences, and the app's schema reads the answer", () => {
    for (const message of [tooLarge("$3"), tooLarge("$2.50"), WIKI_SETUP_CODE_WORDS.page_too_large]) {
      const answer = buildAnswer(view({ stop: "page_too_large", message }));
      expect(answer).toMatchObject({ status: "stopped", stop: "page_too_large", message, canContinue: true });
      expect(WikiSetupBuildSchema.parse(answer)).toMatchObject({ stop: "page_too_large", message });
      expect(JSON.stringify(answer)).not.toContain("spentCents");
    }
  });

  it("is not a spending-limit end, and a sentence that is not Code's is dropped for the generic line (never passed on)", () => {
    const answer = buildAnswer(view({ stop: "page_too_large", message: tooLarge("$3") })) as { message: string };
    expect(answer.message).not.toContain("spending limit");
    for (const message of [tooLarge("$3").replace("Nothing was charged past it.", "Nothing was charged."), `${tooLarge("$3")} Pay $50 more.`, "x" + tooLarge("$3"), "Anything else"]) {
      const soft = buildAnswer(view({ stop: "page_too_large", message }));
      expect(soft, message).toMatchObject({ stop: "page_too_large", message: "The wiki build stopped.", canContinue: true });
      expect(JSON.stringify(soft)).not.toContain("Pay $50");
    }
    // The template is for this word only: another end word with that sentence reads as the generic line.
    expect(buildAnswer(view({ stop: "budget_used", message: tooLarge("$3") }))).toMatchObject({ stop: "budget_used", message: "The wiki build stopped." });
  });
});

describe("the infrastructure sentence (Code #1839)", () => {
  it("accepts the new sentence and the older one, word for word", () => {
    const next = "The wiki build could not go on: its AI calls failed, or Rovara had a fault. If the AI calls failed, check the model your company chose under AI and spending. Try again; finished pages are kept.";
    const older = "The wiki build could not go on. Try again; finished pages are kept.";
    expect(WIKI_SETUP_CODE_WORDS.infrastructure).toBe(next);
    expect(WIKI_SETUP_CODE_WORDS.infrastructureOlder).toBe(older);
    for (const message of [next, older]) expect(buildAnswer(view({ stop: "infrastructure", message })), message).toMatchObject({ stop: "infrastructure", message });
  });
});

describe("an end word Cloud does not know yet", () => {
  it("on a stopped build: the word and Code's sentence are dropped, Cloud's own line is shown, and Continue is offered", () => {
    const answer = buildAnswer(view({ stop: "page_skipped_twice", message: "Some sentence only a newer Code knows." }));
    expect(answer).toMatchObject({ status: "stopped", message: WIKI_SETUP_WORDS.buildStopped, canContinue: true });
    expect(answer).not.toHaveProperty("stop");
    expect(WIKI_SETUP_WORDS.buildStopped).toBe("The wiki build stopped.");
    expect(WIKI_SETUP_SENTENCES.has(WIKI_SETUP_WORDS.buildStopped)).toBe(true);
    expect(WikiSetupBuildSchema.parse(answer)).toMatchObject({ message: "The wiki build stopped.", canContinue: true });
    // Code's own can-Continue wins, so a build that cannot continue offers no Continue.
    expect(buildAnswer(view({ stop: "future_word", canContinue: false }))).toMatchObject({ message: "The wiki build stopped.", canContinue: false });
    expect(buildAnswer(view({ stop: "future_word", needsLimit: true, canContinue: false }))).toMatchObject({ needsLimit: true });
  });

  it("on a build that is not stopped: the word is dropped and no sentence is made up; a word that is not a plain lowercase word is still refused", () => {
    const running = buildAnswer(view({ status: "running", stop: "future_word", message: "Unknown." }));
    expect(running).toMatchObject({ status: "running" });
    expect(running).not.toHaveProperty("stop");
    expect(running).not.toHaveProperty("message");
    for (const stop of ["Future Word", "x".repeat(41), "<b>stop</b>", "", 3, null, {}]) expect(() => buildAnswer(view({ stop })), JSON.stringify(stop)).toThrow();
    // The rest of the answer stays strict: who pays and the limits are still checked.
    expect(() => buildAnswer(view({ stop: "future_word", payer: "person" }))).toThrow();
    expect(() => buildAnswer(view({ stop: "future_word", message: 5 }))).toThrow();
  });
});
