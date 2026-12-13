import { z } from "zod";
/** At most this many bytes of one documentation page are read; a longer page is cut off before it is hashed or shown to the model. */
export declare const OUTSIDE_DOCS_MAX_BYTES: number;
export declare const OUTSIDE_DOCS_MAX_PAGES = 4;
export declare const OUTSIDE_OPERATIONS_MAX = 16;
export declare const OUTSIDE_SERVICES_MAX = 8;
/** What a drafted answer may weigh: one body, and the whole draft (far under the store's own 4 MiB). */
export declare const DRAFT_BODY_MAX_BYTES: number;
export declare const DRAFT_TOTAL_MAX_BYTES: number;
export declare const DRAFT_ANSWERS_PER_OPERATION_MAX = 4;
/** One outside operation the project's code or tests use: the service's API host, the HTTP call, and where it was seen. Values (keys, ids, bodies) are never kept. */
export declare const OutsideOperationSchema: z.ZodObject<{
    host: z.ZodString;
    name: z.ZodString;
    method: z.ZodEnum<{
        GET: "GET";
        POST: "POST";
        PUT: "PUT";
        PATCH: "PATCH";
        DELETE: "DELETE";
    }>;
    path: z.ZodString;
    seen: z.ZodArray<z.ZodObject<{
        file: z.ZodString;
        line: z.ZodNumber;
        inTest: z.ZodBoolean;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type OutsideOperation = z.infer<typeof OutsideOperationSchema>;
/** The key of an operation in a draft: the method and the path template. */
export declare const outsideOperationKey: (operation: Pick<OutsideOperation, "method" | "path">) => string;
export interface OutsideDocsSource {
    /** What a person calls the service. */
    name: string;
    /** The API host the code calls; it is the fixture set's target and family (`http:<host>`). */
    host: string;
    /** The only places a draft may read: exact host, and a path that starts with one of the prefixes. The provider's official documentation or its published OpenAPI repository, nothing else. */
    fetch: ReadonlyArray<{
        host: string;
        pathPrefixes: readonly string[];
    }>;
}
/** The services whose public documentation Rovara may read to draft a fake. A service not listed is detected and shown, but nothing is fetched for it and nothing is drafted. */
export declare const OUTSIDE_DOCS_SOURCES: readonly OutsideDocsSource[];
export declare const outsideDocsSourceOf: (host: string) => OutsideDocsSource | undefined;
/**
 * Whether a documentation address may be read for a service: a plain https address on the default port with no user information, no query and no fragment, on a host the service's entry lists, under one of its path
 * prefixes, and with no `..` segment. Anything else is refused whatever the model or a page asked for.
 */
export declare function outsideDocsUrlAllowed(source: OutsideDocsSource, address: string): boolean;
/** The reasons a draft is not made or not offered, in fixed words (no repository text, no page text). */
export declare const FIXTURE_DRAFT_REFUSALS: readonly ["no_docs_source", "docs_address_refused", "docs_unreadable", "docs_too_large", "model_unavailable", "answer_invalid", "operation_not_used", "no_operations", "secret_in_draft", "too_large"];
export type FixtureDraftRefusal = (typeof FIXTURE_DRAFT_REFUSALS)[number];
export declare const FIXTURE_DRAFT_REFUSAL_WORDS: Readonly<Record<FixtureDraftRefusal, string>>;
/**
 * The words a card and the evidence use for a set drafted from public documentation. Fixed; the service name is the table's, never a page's.
 *
 * Owner decision 12-13: a check answered by an APPROVED, digest-pinned fake of this kind is ADDED evidence, never a lesser one. A pass is shown as supporting evidence and never lowers a verdict or holds a pull request;
 * when the check also failed on the original code and passes on the change (the ordinary proof rule) it counts toward Proven, labelled with `docsFakeLabel`. It is never hidden and never counted as a test against the real service
 * (its trust class stays "Made by Rovara" in the evidence of every dependency).
 */
export declare const DOCS_FAKE_APPROVAL_WORDS = "Drafted by Rovara from the service's public API documentation. Nothing uses it until a person approves it; a request it has no answer for fails.";
/** The same words for a set drafted from the project's own OpenAPI file. */
export declare const OPENAPI_FAKE_APPROVAL_WORDS = "Drafted by Rovara from the project's own OpenAPI file. Nothing uses it until a person approves it; a request it has no answer for fails.";
export declare const docsFakeServiceSchema: z.ZodString;
export type DocsFakeFrom = "docs" | "openapi";
/** A file name that says it is an OpenAPI description (`openapi.yaml`, `swagger.json`, `billing.openapi.yml`). */
export declare const OPENAPI_FILE_NAME: RegExp;
/** Where a drafted set's recorded source page came from: an OpenAPI file in a repository (the project's own spec, cited by its blob address), else public API documentation. */
export declare function docsFakeFromOf(sourceUrl: string): DocsFakeFrom;
/** The worker's mark for one service a fake answered. */
export declare const docsFakeMarkOf: (service: string, from: DocsFakeFrom) => string;
/** "from its public API docs" or "from its OpenAPI file". */
export declare function docsFakeFromWords(from: DocsFakeFrom): string;
/** "against a Rovara-made fake of Stripe (from its public API docs)", or "(from its OpenAPI file)". */
export declare const docsFakeLabel: (mark: string) => string;
/** "Rovara also tested this against a fake of Stripe built from its public API docs: passed". */
export declare const docsFakeAlsoTestedLine: (mark: string, passed?: boolean) => string;
/** For a count line: "also tested against a Rovara-made fake of Stripe built from its public API docs". */
export declare const docsFakeSupportWords: (marks: readonly string[]) => string;
/** The service of an approved docs fake that answered a result, or undefined. Only a result that says a Rovara-made fake answered it AND names the service counts; a mark alone keeps every old reading. */
export declare const docsFakeOf: (result: {
    madeByRovara?: true | undefined;
    docsFake?: string | undefined;
}) => string | undefined;
/** The fields a result carries forward when a fake answered it: `madeByRovara` always, and the service when it is an approved docs fake. */
export declare const madeFieldsOf: (result: {
    madeByRovara?: true | undefined;
    docsFake?: string | undefined;
}) => {
    madeByRovara?: true;
    docsFake?: string;
};
