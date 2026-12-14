// G1204-114: each count has one set of words, said in the singular and the plural. (12-13: the Inbox and its unread words are gone; the one badge says what needs the person, and how many are new.)
import { expect, it } from "vitest";
import { homeCountWords, todayBadgeWords } from "../../packages/ui/src/shell/count-words.js";

it("G1204-114: each count has one set of words, said in the singular and the plural", () => {
 expect(homeCountWords(1)).toBe("1 thing needs you");
 expect(homeCountWords(4)).toBe("4 things need you");
 expect(todayBadgeWords(1, 0)).toBe("1 thing needs you");
 expect(todayBadgeWords(3, 1)).toBe("3 things need you, 1 new");
 expect(todayBadgeWords(120, 2)).toBe("99+ things need you, 2 new");
});
