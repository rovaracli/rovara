// serverWords: a refusal's sentence is shown as the server sent it (any wording), as plain text, capped; a 500/504 or a client-made failure reads the page's own words.
import { describe, expect, it } from "vitest";
import { ApiError } from "../../packages/ui/src/api/errors.js";
import { SERVER_WORDS_MAX, serverWords } from "../../packages/ui/src/api/server-words.js";

const FALLBACK = "The page's own words.";

describe("serverWords", () => {
  it("shows an unknown sentence verbatim for a 4xx and for Cloud's own 501/502/503", () => {
    for (const status of [400, 402, 403, 404, 409, 429, 501, 502, 503]) expect(serverWords(new ApiError(status, "SOME_NEW_CODE", "A sentence only a newer Code knows."), FALLBACK), String(status)).toBe("A sentence only a newer Code knows.");
  });
  it("keeps markup as inert text, strips control, format and bidi characters, and cuts an overlong sentence at the cap by characters", () => {
    expect(serverWords(new ApiError(403, "FORBIDDEN", "<img src=x onerror=alert(1)>"), FALLBACK)).toBe("<img src=x onerror=alert(1)>");
    expect(serverWords(new ApiError(403, "FORBIDDEN", "a‮b⁦c\u0007d​e f"), FALLBACK)).toBe("a b c d e f");
    const cut = serverWords(new ApiError(400, "CONFIG_INVALID", "日".repeat(5_000)), FALLBACK);
    expect([...cut]).toHaveLength(SERVER_WORDS_MAX);
    expect(cut.endsWith("…")).toBe(true);
  });
  it("reads the fallback for a 500 or 504, a client-made failure, a non-ApiError and a blank sentence", () => {
    for (const error of [new ApiError(500, "X", "a cause"), new ApiError(504, "X", "a cause"), new ApiError(502, "INVALID_RESPONSE", "a cause"), new ApiError(0, "NETWORK_ERROR", "a cause"), new Error("a cause"), new ApiError(403, "FORBIDDEN", " ​ ")]) {
      expect(serverWords(error, FALLBACK)).toBe(FALLBACK);
    }
  });
});
