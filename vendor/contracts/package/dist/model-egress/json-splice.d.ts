export interface JsonMember {
    /** The decoded key. */
    readonly key: string;
    /** Where the value starts and ends (end exclusive), in the text. */
    readonly start: number;
    readonly end: number;
}
export interface JsonObjectSpan {
    readonly members: readonly JsonMember[];
    /** The index of the object's closing brace. */
    readonly close: number;
}
/**
 * The members of the JSON object whose `{` is at `from`, in order (a duplicate key appears once per occurrence), and the index of its closing brace. Undefined when the text there is not a well-formed object. The caller has
 * already checked that the whole body is valid JSON (`JSON.parse`), so this scanner only has to be exact about spans.
 */
export declare function scanJsonObject(text: string, from: number): JsonObjectSpan | undefined;
export interface JsonEdit {
    readonly start: number;
    readonly end: number;
    readonly text: string;
}
/** The text with every edit applied, from the last position to the first so no edit moves another. Edits must not overlap. */
export declare function applyJsonEdits(text: string, edits: readonly JsonEdit[]): string;
/** The edit that appends `"key":value` as the last member of an object (a comma first when it has members). `valueText` is JSON text. */
export declare const appendMember: (object: JsonObjectSpan, key: string, valueText: string) => JsonEdit;
