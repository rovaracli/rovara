import { type ModelCatalog } from "./model-catalog.js";
export declare const MODEL_CATALOG_MAX_BYTES: number;
/** SHA-256 (hex) over a fixed domain prefix and the canonical JSON of the catalog (keys in alphabetical order, no whitespace): the same row set always gives the same digest. */
export declare function modelCatalogDigest(catalog: ModelCatalog): string;
export type ParsedModelCatalog = {
    ok: true;
    catalog: ModelCatalog;
    digest: string;
    signed: false;
} | {
    ok: false;
    reason: string;
};
/** The strict parse of a catalog file's bytes: size cap, JSON, then the schema. Fixed words on failure; never throws. `signed` is false until the key ceremony above exists. */
export declare function parseModelCatalogBytes(bytes: Uint8Array): ParsedModelCatalog;
