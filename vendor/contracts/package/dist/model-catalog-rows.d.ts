import { type ModelCatalog } from "./model-catalog.js";
/** The built-in catalog, parsed under the strict schema on every call (a fresh object each time; nothing here is shared state). A bad row in this file throws here, and a test parses it. */
export declare function builtinModelCatalog(): ModelCatalog;
