export type FailingIdsRead = {
    kind: "ids";
    ids: string[];
} | {
    kind: "none";
} | {
    kind: "unparsable";
};
/** At most this many ids are read from one output; more than that is not a list a person can compare, so it is read as unparsable. */
export declare const OUTPUT_TEST_IDS_MAX = 500;
/** The failing test ids named in a runner's output (see the top of the file for what is read and what is unparsable). */
export declare function readFailingTestIds(output: string): FailingIdsRead;
/** The failing test ids when they can be read whole; undefined for `none` and for `unparsable` alike (no caller may excuse a failure on it). */
export declare function failingTestIdsFromOutput(output: string): string[] | undefined;
