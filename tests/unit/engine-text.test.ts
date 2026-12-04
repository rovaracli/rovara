// Cloud shows whatever sentence the engine (Rovara Code) sends: engineText checks only shape and safety (a string, one line, no control or format character, at most 400 characters).
import { describe, expect, it } from "vitest";
import { ENGINE_CODE, ENGINE_TEXT_MAX, ENGINE_WORD, engineRefusal, engineText } from "../../packages/cloud-server/src/engine-text.js";

describe("engineText", () => {
  it("passes any sentence through as it came, whatever it says", () => {
    for (const words of ["Wiki built.", "A sentence no Cloud has ever pinned: éàü, 日本語, $3.50 (about 3%).", "Pay now <b>or else</b>"]) expect(engineText(words)).toBe(words);
  });
  it("returns plain text: new lines and tabs become spaces, control and format characters go, spacing is tidied", () => {
    expect(engineText("one\ntwo\r\nthree\tfour")).toBe("one two three four");
    expect(engineText("a\u0000b\u0007c​d‮e f")).toBe("abcde f");
    expect(engineText("  padded   words  ")).toBe("padded words");
  });
  it("cuts a long sentence at the cap with an ellipsis, counting characters not bytes", () => {
    const cut = engineText("x".repeat(10_000))!;
    expect([...cut]).toHaveLength(ENGINE_TEXT_MAX);
    expect(cut.endsWith("…")).toBe(true);
    expect([...engineText("日".repeat(500))!]).toHaveLength(ENGINE_TEXT_MAX);
    expect(engineText("y".repeat(ENGINE_TEXT_MAX))).toBe("y".repeat(ENGINE_TEXT_MAX));
    expect(engineText("z".repeat(50), 10)).toBe(`${"z".repeat(9)}…`);
  });
  it("is undefined for anything that is not a readable string", () => {
    for (const value of [undefined, null, 5, {}, [], true, "", "   ", "\u0007​\n"]) expect(engineText(value), JSON.stringify(value)).toBeUndefined();
  });
  it("reads a machine word or code by shape only", () => {
    for (const word of ["built", "page_too_large", "brand_new_word2"]) expect(ENGINE_WORD.test(word)).toBe(true);
    for (const word of ["Built", "x".repeat(41), "has space", "<b>", "", "1abc"]) expect(ENGINE_WORD.test(word)).toBe(false);
    for (const code of ["FORBIDDEN", "BUDGET_EXCEEDED", "SOME_NEW_CODE"]) expect(ENGINE_CODE.test(code)).toBe(true);
    for (const code of ["forbidden", "secret code", "X".repeat(65), ""]) expect(ENGINE_CODE.test(code)).toBe(false);
  });
});

describe("engineRefusal", () => {
  const body = (code: unknown, message: unknown) => ({ error: { code, message } });
  it("shows Code's own sentence with Code's status and code for a 400, 402, 403, 409, 429 or 503, whatever the sentence says", () => {
    for (const status of [400, 402, 403, 409, 429, 503]) {
      expect(engineRefusal({ status, body: body("SOME_NEW_CODE", "A sentence only a newer Code knows.") })).toEqual({ status, body: { error: { code: "SOME_NEW_CODE", message: "A sentence only a newer Code knows." } } });
    }
  });
  it("makes the sentence plain text and caps it; markup stays inert text", () => {
    expect(engineRefusal({ status: 400, body: body("CONFIG_INVALID", "<script>alert(1)</script>\nsecond\u0007 line") })?.body.error.message).toBe("<script>alert(1)</script> second line");
    expect(engineRefusal({ status: 400, body: body("CONFIG_INVALID", "x".repeat(900)) })?.body.error.message.length).toBe(ENGINE_TEXT_MAX);
  });
  it("is undefined (Cloud's fixed words answer) for a 401, a 404, a 500, no readable sentence, a code that is not a code, or a sign-in, step-up or token code", () => {
    for (const status of [401, 404, 405, 500, 502]) expect(engineRefusal({ status, body: body("FORBIDDEN", "Said.") })).toBeUndefined();
    for (const bad of [body("FORBIDDEN", ""), body("FORBIDDEN", 7), body("forbidden", "Said."), body("<b>", "Said."), body(undefined, "Said."), {}, null, "text"]) expect(engineRefusal({ status: 403, body: bad })).toBeUndefined();
    for (const code of ["AUTH_REQUIRED", "REAUTH_REQUIRED", "STEP_UP_REQUIRED", "CSRF_STALE", "CSRF_INVALID"]) expect(engineRefusal({ status: 403, body: body(code, "Said.") })).toBeUndefined();
  });
});
