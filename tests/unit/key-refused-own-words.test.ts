// KEY-REFUSED-1201: the page said "The provider refused this key." for five different store codes. Each now says its own reason, on the project's page and on Coding AI.
import { describe, expect, it } from "vitest";
import { ANSWER_OF as PROJECT } from "../../packages/cloud-server/src/product-ai-routes.js";
import { ANSWER_OF as CODING } from "../../packages/cloud-server/src/learning-ai-routes.js";

describe.each([["the project's page", PROJECT], ["Coding AI", CODING]] as const)("%s", (_name, answers) => {
  it("answers too_open, refused, aws_too_open, aws_refused and role_in_use in five different sentences", () => {
    const sentences = (["too_open", "refused", "aws_too_open", "aws_refused", "role_in_use"] as const).map((code) => ((answers[code].body as { error?: { message?: string } }).error?.message ?? ""));
    expect(new Set(sentences).size).toBe(5);
    expect(sentences[1]).toBe("The provider refused this key.");
  });
});
