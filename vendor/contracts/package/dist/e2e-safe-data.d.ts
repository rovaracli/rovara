export type E2EJsonBounds = Readonly<{
    maxBytes: number;
    maxDepth: number;
    maxNodes?: number;
}>;
/** Copy untrusted metadata using own data descriptors only; never invoke accessors or toJSON. */
export declare function copyBoundedE2EJsonData(value: unknown, bounds: E2EJsonBounds): unknown;
/** Copy a bounded dense array as independently capped ordinary JSON records. */
export declare function copyBoundedE2EJsonArrayItems(value: unknown, maxItems: number, itemBounds: E2EJsonBounds): unknown[];
/** Copy source bytes without reading caller properties or invoking iterators/species/constructors. */
export declare function copyBoundedE2ESourceBytes(value: unknown, maxBytes: number): Uint8Array;
/** Copies the separately bounded immutable tree-membership list without generic JSON envelope limits. */
export declare function copyBoundedE2ETreePaths(value: unknown): string[];
