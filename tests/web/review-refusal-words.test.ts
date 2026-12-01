// The refusal words a card keeps are bounded: the latest few only, the newest kept when one key is set again, and a cleared key goes.
import { expect, it } from "vitest";
import { REFUSALS_KEPT, keptRefusals, refusalKey, setRefusal } from "../../packages/ui/src/screens/session/refusal-words.js";

it("keeps only the latest few refusals, however many pages were refused", () => {
 for (let index = 0; index < REFUSALS_KEPT + 15; index += 1) setRefusal(refusalKey("ses_" + String(index), 1, "d"), "words " + String(index));
 const kept = keptRefusals();
 expect(kept).toHaveLength(REFUSALS_KEPT);
 expect(kept.at(-1)).toEqual([refusalKey("ses_" + String(REFUSALS_KEPT + 14), 1, "d"), "words " + String(REFUSALS_KEPT + 14)]);
 expect(kept[0]![1]).toBe("words 15");
});

it("a refusal set again is the newest, so it outlives older ones; a cleared one is gone", () => {
 const first = refusalKey("ses_again", 1, "d");
 setRefusal(first, "first");
 for (let index = 0; index < REFUSALS_KEPT - 1; index += 1) setRefusal(refusalKey("ses_fill" + String(index), 1, "d"), "fill");
 setRefusal(first, "again");
 setRefusal(refusalKey("ses_one_more", 1, "d"), "more");
 expect(keptRefusals().find(([key]) => key === first)?.[1], "set again, so not the oldest").toBe("again");
 setRefusal(first, undefined);
 expect(keptRefusals().some(([key]) => key === first)).toBe(false);
});
