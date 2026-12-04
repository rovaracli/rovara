import { type OpenApiFake } from "./openapi-fake.js";
import type { EvalStandInPoolRoute } from "./eval-standin-engine.js";
import { type StandInOperationSeam, type StandInShape, type StandInWriterSet } from "./standin-writer.js";
/** The name of one outside operation: `o` and 24 hex characters (fits the writer's id shape). */
export declare const standInOperationId: (method: string, host: string, template: string) => string;
/** The shape of a JSON value: names and kinds only (the value is dropped). Undefined for what a shape cannot hold (an empty list, a too-deep value). */
export declare function standInShapeOfValue(value: unknown, depth?: number): StandInShape | undefined;
/** The operations of a host's built OpenAPI description that the writer can write answers for (a method it takes, an answer with a shape), at most the writer's limit, in a fixed order. */
export declare function standInOperationsOf(host: string, fake: OpenApiFake): StandInOperationSeam[];
/** The writer's stored answers as pools for this host's operations: only an operation the host's description lists and the set has answers for. */
export declare function standInPoolRoutes(host: string, fake: OpenApiFake | undefined, set: StandInWriterSet | undefined): EvalStandInPoolRoute[];
