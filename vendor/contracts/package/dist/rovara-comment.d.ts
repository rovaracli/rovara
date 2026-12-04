export type RovaraComment = {
    kind: "stop";
}
/** `/rovara approve` or `/rovara approve owner/name` (#358: one per-PR loop's blocked reviews, from the issue). */
 | {
    kind: "approve";
    repo?: string; /** The first hex characters of the version being approved (`/rovara approve 3f2a9c`): the version the person read. */
    digest?: string;
} | {
    kind: "changes";
    text: string;
}
/** `/rovara file 2,4`: file a Review loop's findings as issues (#359). */
 | {
    kind: "file";
    numbers: number[];
}
/** `/rovara lesson 3 wrong`: say a lesson listed in the pull request's "Lessons used" did not apply (or did). */
 | {
    kind: "lesson";
    number: number;
    verdict: "wrong" | "right" | "retire";
} | {
    kind: "invalid";
    reason: string;
}
/** A `/rovara <keyword>` the grammar here does not own; the caller (the loop) reads it. `rest` is the rest of the first line, `tail` every line after it. */
 | {
    kind: "other";
    keyword: string;
    rest: string;
    tail: string;
    text: string;
} | {
    kind: "reply";
    text: string;
};
export declare function parseRovaraComment(body: string): RovaraComment;
