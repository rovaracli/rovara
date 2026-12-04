/**
 * A copy of `value` with every object's keys in alphabetical order, at every level; undefined members are dropped.
 * Only plain JSON is accepted: an object whose prototype is not Object.prototype or null (a Date, a Map, a class
 * instance) throws, because its keys do not say what it holds and two different ones would read as the same.
 */
export declare function sortKeys(value: unknown): unknown;
/** JSON text that does not depend on key order: keys in alphabetical order at every level, no whitespace. */
export declare function canonicalJson(value: unknown): string;
/**
 * Whether two values hold the same JSON content whatever the order of their keys. A value read back from DynamoDB
 * does not keep a map's attribute order, so comparing it with a fresh value by plain JSON text is wrong.
 */
export declare function sameJsonContent(left: unknown, right: unknown): boolean;
