// Code PR #1842: a wiki build can end `page_too_large` (one page needed more than its share of the build budget). Since 2026-12-03 Cloud keeps no list of Code's end words or sentences: the word and Code's sentence (which
// names the share in dollars) are shown as Code sent them, whatever they say, and a word nobody knows yet reads as the generic "The wiki build stopped." beside Code's own sentence, never a refusal.
import { describe, expect, it } from "vitest";
import { WIKI_SETUP_CODE_WORDS, WIKI_SETUP_END_WORDS, WIKI_SETUP_WORDS, WikiSetupBuildSchema } from "../../packages/contracts/src/app-wiki-setup.js";
import { buildAnswer } from "../../packages/cloud-server/src/wiki-setup-routes.js";

const tooLarge = (share: string) => `One page needed more than its share (${share}) of the build budget. Nothing was charged past it. The pages it finished are kept. Continue tries that page once more; if it is still too large, it is skipped and the build goes on.`;
const view = (extra: Record<string, unknown> = {}) => ({
  status: "stopped", limits: { pages: 300, budgetCents: 2_500, wallClockMin: 180, pageReserveCents: 300 }, payer: "project", startedAt: "2026-12-03T10:00:00.000Z", canContinue: true, canManage: true, aiKey: "connected", agents: { on: true },
  summary: { pagesPlanned: 40, pagesWritten: 12, pagesKeptFromEarlier: 0, claimsKept: 70, claimsDropped: 2, spentCents: 900 }, wiki: { pages: 12, refreshPages: 1 }, ...extra,
});

describe("page_too_large", () => {
  it("is an end word the page knows, with Code's sentence as the default wording", () => {
    expect(WIKI_SETUP_END_WORDS).toContain("page_too_large");
    expect(WIKI_SETUP_CODE_WORDS.page_too_large).toBe("One page needed more than its share of the build budget. Nothing was charged past it. The pages it finished are kept.");
  });

  it("the server rebuilder passes the word with whatever sentence Code sends, as sent, and the app's schema reads the answer", () => {
    for (const message of [tooLarge("$3"), tooLarge("$2.50"), WIKI_SETUP_CODE_WORDS.page_too_large, tooLarge("$3").replace("Nothing was charged past it.", "Nothing was charged."), "Anything else, in a newer Code's words."]) {
      const answer = buildAnswer(view({ stop: "page_too_large", message }));
      expect(answer, message).toMatchObject({ status: "stopped", stop: "page_too_large", message, canContinue: true });
      expect(WikiSetupBuildSchema.parse(answer)).toMatchObject({ stop: "page_too_large", message });
      expect(JSON.stringify(answer)).not.toContain("spentCents");
    }
    // The sentence is shown with whatever word came with it: no word-to-sentence template is checked.
    expect(buildAnswer(view({ stop: "budget_used", message: tooLarge("$3") }))).toMatchObject({ stop: "budget_used", message: tooLarge("$3") });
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
  it("on a stopped build: the word is passed by shape and Code's own sentence is shown verbatim, with Code's own can-Continue", () => {
    const answer = buildAnswer(view({ stop: "page_skipped_twice", message: "Some sentence only a newer Code knows." }));
    expect(answer).toMatchObject({ status: "stopped", stop: "page_skipped_twice", message: "Some sentence only a newer Code knows.", canContinue: true });
    expect(WikiSetupBuildSchema.parse(answer)).toMatchObject({ message: "Some sentence only a newer Code knows.", canContinue: true });
    // Code's own can-Continue wins.
    expect(buildAnswer(view({ stop: "future_word", message: "Newer words.", canContinue: false }))).toMatchObject({ message: "Newer words.", canContinue: false });
    expect(buildAnswer(view({ stop: "future_word", needsLimit: true, canContinue: false }))).toMatchObject({ needsLimit: true });
  });

  it("a stopped build with an unknown end word and no readable sentence reads Cloud's generic honest line", () => {
    expect(WIKI_SETUP_WORDS.buildStopped).toBe("The wiki build stopped.");
    for (const message of [undefined, "", "   ", 5, null, "\u0007\u200b"]) {
      const answer = buildAnswer(view({ stop: "future_word", ...(message === undefined ? {} : { message }) }));
      expect(answer, String(message)).toMatchObject({ status: "stopped", stop: "future_word", message: WIKI_SETUP_WORDS.buildStopped });
      expect(WikiSetupBuildSchema.parse(answer)).toMatchObject({ message: "The wiki build stopped." });
    }
  });

  it("on a build that is not stopped: Code's sentence is shown, none is made up; an end word that is not a plain word is left out, never a refusal", () => {
    const running = buildAnswer(view({ status: "running", stop: "future_word", message: "Unknown." }));
    expect(running).toMatchObject({ status: "running", stop: "future_word", message: "Unknown." });
    const quiet = buildAnswer(view({ status: "running" }));
    expect(quiet).not.toHaveProperty("message");
    for (const stop of ["Future Word", "x".repeat(41), "<b>stop</b>", "", 3, null, {}]) {
      const answer = buildAnswer(view({ stop, message: "Code says so." }));
      expect(answer, JSON.stringify(stop)).not.toHaveProperty("stop");
      expect(answer, JSON.stringify(stop)).toMatchObject({ message: "Code says so." });
    }
    // The rest of the answer stays strict: who pays and the limits are still checked.
    expect(() => buildAnswer(view({ stop: "future_word", payer: "person" }))).toThrow();
    expect(() => buildAnswer(view({ stop: "future_word", limits: { pages: 301 } }))).toThrow();
  });

  it("Code's text is plain text: HTML stays inert text, control characters go, a long sentence is cut, and nothing is refused", () => {
    const html = '<img src=x onerror="alert(1)"><script>steal()</script> The build stopped.';
    const answer = buildAnswer(view({ stop: "future_word", message: html })) as { message: string };
    // The server never builds markup; the text is returned as a string for the page to draw as text.
    expect(answer.message).toBe(html);
    expect(typeof answer.message).toBe("string");
    expect(WikiSetupBuildSchema.parse(answer).message).toBe(html);
    const control = buildAnswer(view({ stop: "future_word", message: "Line one\nLine two\u0000\u0007 \u202ehidden\u200b end" })) as { message: string };
    expect(control.message).toBe("Line one Line two hidden end");
    const long = buildAnswer(view({ stop: "future_word", message: "w".repeat(5_000) })) as { message: string };
    expect([...long.message]).toHaveLength(400);
    expect(long.message.endsWith("\u2026")).toBe(true);
    expect(WikiSetupBuildSchema.parse(long).message).toBe(long.message);
  });
});
