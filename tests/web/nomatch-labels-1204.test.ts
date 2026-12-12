// G1204-114: each count has one set of words, said in the singular and the plural.
import { expect, it } from "vitest";
import { homeCountWords, inboxCountWords } from "../../packages/ui/src/shell/count-words.js";

it("G1204-114: each count has one set of words, said in the singular and the plural", () => {
 expect(homeCountWords(1)).toBe("1 thing needs you");
 expect(homeCountWords(4)).toBe("4 things need you");
 expect(inboxCountWords(1)).toBe("1 unread update");
 expect(inboxCountWords(6)).toBe("6 unread updates");
});
