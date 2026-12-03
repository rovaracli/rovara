/** How many characters a task title shows in a list row before it is cut (the row's own ellipsis stays as a safety for a narrow screen). */
export const TITLE_ROW_MAX = 80;
/** How many characters the page header and the browser tab show of a task title before it is cut at a word. */
export const TITLE_HEADER_MAX = 100, TITLE_TAB_MAX = 60;

/**
 * A title cut for a list row at the end of a whole word, with an ellipsis: "Add the retry logic to the payment webhook handler" cut at 30 reads "Add the retry logic to the…".
 * A title that fits comes back as it was. A first word longer than the limit is cut inside that word (there is nowhere else to cut). The full title belongs on the row's hover (`title`).
 */
export function cutAtWord(title: string, max: number = TITLE_ROW_MAX): string {
 const letters = Array.from(title.trim());
 if (letters.length <= max) return title.trim();
 const room = letters.slice(0, max - 1).join(""), next = letters[max - 1]!;
 // The cut falls between words when the next character is a space; otherwise it falls inside a word, so go back to the last space.
 const boundary = /\s/u.test(next) ? room.length : room.search(/\s\S*$/u);
 const kept = (boundary > 0 ? room.slice(0, boundary) : room).replace(/[\s,;:.\-–]+$/u, "");
 return kept + "…";
}
