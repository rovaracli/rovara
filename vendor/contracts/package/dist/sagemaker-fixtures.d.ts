import { z } from "zod";
/** The limits the front holds a document to (the same numbers). */
export declare const SAGEMAKER_FIXTURE_LIMITS: {
    readonly rules: 1000;
    readonly queue: 1000;
    /** The whole document, and the bytes of all its answers together. */
    readonly documentBytes: number;
    /** SageMaker's own response limit: one answer is at most 6 MiB. */
    readonly replyBytes: number;
    readonly delayMs: 60000;
    readonly partSize: 1048576;
    readonly regexLength: 1000;
    /** The recorder keeps a request's text in the rule (`bodyEquals`) up to this size; a larger or binary body is matched by its hash. */
    readonly requestTextBytes: 65536;
};
export declare const SAGEMAKER_OPERATIONS: readonly ["invoke", "stream", "async"];
export declare const SAGEMAKER_FIXTURE_SOURCES: readonly ["recorded", "handwritten"];
/** The errors a fixture may answer with, and the HTTP status each has. */
export declare const SAGEMAKER_ERROR_STATUS: {
    readonly ModelError: 424;
    readonly ValidationError: 400;
    readonly ModelNotReadyException: 429;
    readonly InternalFailure: 500;
    readonly ServiceUnavailable: 503;
};
export declare const SAGEMAKER_ERROR_CODES: readonly ["ModelError", "ValidationError", "ModelNotReadyException", "InternalFailure", "ServiceUnavailable"];
export declare const SAGEMAKER_STREAM_ERROR_CODES: readonly ["StreamBroken", "ModelInvocationTimeExceeded"];
/** The conditions of one rule; every condition present must hold. */
export declare const SageMakerMatchSchema: z.ZodObject<{
    operation: z.ZodOptional<z.ZodEnum<{
        invoke: "invoke";
        stream: "stream";
        async: "async";
    }>>;
    contentType: z.ZodOptional<z.ZodString>;
    accept: z.ZodOptional<z.ZodString>;
    bodySha256: z.ZodOptional<z.ZodString>;
    bodyEquals: z.ZodOptional<z.ZodString>;
    bodyContains: z.ZodOptional<z.ZodString>;
    jsonPath: z.ZodOptional<z.ZodString>;
    equals: z.ZodOptional<z.ZodUnknown>;
    matches: z.ZodOptional<z.ZodString>;
    exists: z.ZodOptional<z.ZodBoolean>;
    targetVariant: z.ZodOptional<z.ZodString>;
    customAttributes: z.ZodOptional<z.ZodString>;
    targetModel: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type SageMakerMatch = z.infer<typeof SageMakerMatchSchema>;
export declare const SageMakerErrorSpecSchema: z.ZodObject<{
    code: z.ZodOptional<z.ZodEnum<{
        ModelError: "ModelError";
        ValidationError: "ValidationError";
        ModelNotReadyException: "ModelNotReadyException";
        InternalFailure: "InternalFailure";
        ServiceUnavailable: "ServiceUnavailable";
    }>>;
    message: z.ZodOptional<z.ZodString>;
    originalStatusCode: z.ZodOptional<z.ZodNumber>;
    originalMessage: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export declare const SageMakerStreamErrorSchema: z.ZodObject<{
    errorCode: z.ZodOptional<z.ZodEnum<{
        StreamBroken: "StreamBroken";
        ModelInvocationTimeExceeded: "ModelInvocationTimeExceeded";
    }>>;
    message: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
/** The bytes a base64 text holds (0 for text that is not base64: the schema refuses it separately). */
export declare const base64DecodedBytes: (text: string) => number;
/** One answer: a body (text, bytes, JSON or streamed parts) or an error, with the reply's headers and delays. */
export declare const SageMakerResponseSchema: z.ZodObject<{
    body: z.ZodOptional<z.ZodString>;
    bodyBase64: z.ZodOptional<z.ZodString>;
    json: z.ZodOptional<z.ZodUnknown>;
    parts: z.ZodOptional<z.ZodArray<z.ZodString>>;
    partSize: z.ZodOptional<z.ZodNumber>;
    partDelayMs: z.ZodOptional<z.ZodNumber>;
    streamError: z.ZodOptional<z.ZodObject<{
        errorCode: z.ZodOptional<z.ZodEnum<{
            StreamBroken: "StreamBroken";
            ModelInvocationTimeExceeded: "ModelInvocationTimeExceeded";
        }>>;
        message: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    contentType: z.ZodOptional<z.ZodString>;
    customAttributes: z.ZodOptional<z.ZodString>;
    variant: z.ZodOptional<z.ZodString>;
    delayMs: z.ZodOptional<z.ZodNumber>;
    error: z.ZodOptional<z.ZodObject<{
        code: z.ZodOptional<z.ZodEnum<{
            ModelError: "ModelError";
            ValidationError: "ValidationError";
            ModelNotReadyException: "ModelNotReadyException";
            InternalFailure: "InternalFailure";
            ServiceUnavailable: "ServiceUnavailable";
        }>>;
        message: z.ZodOptional<z.ZodString>;
        originalStatusCode: z.ZodOptional<z.ZodNumber>;
        originalMessage: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type SageMakerResponse = z.infer<typeof SageMakerResponseSchema>;
/** The bytes an answer's body holds (0 for an error answer). Never throws: a value that cannot be written as JSON counts as nothing. */
export declare function sageMakerResponseBytes(response: Pick<SageMakerResponse, "body" | "bodyBase64" | "json" | "parts">): number;
export declare const SageMakerRuleSchema: z.ZodObject<{
    match: z.ZodObject<{
        operation: z.ZodOptional<z.ZodEnum<{
            invoke: "invoke";
            stream: "stream";
            async: "async";
        }>>;
        contentType: z.ZodOptional<z.ZodString>;
        accept: z.ZodOptional<z.ZodString>;
        bodySha256: z.ZodOptional<z.ZodString>;
        bodyEquals: z.ZodOptional<z.ZodString>;
        bodyContains: z.ZodOptional<z.ZodString>;
        jsonPath: z.ZodOptional<z.ZodString>;
        equals: z.ZodOptional<z.ZodUnknown>;
        matches: z.ZodOptional<z.ZodString>;
        exists: z.ZodOptional<z.ZodBoolean>;
        targetVariant: z.ZodOptional<z.ZodString>;
        customAttributes: z.ZodOptional<z.ZodString>;
        targetModel: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    response: z.ZodObject<{
        body: z.ZodOptional<z.ZodString>;
        bodyBase64: z.ZodOptional<z.ZodString>;
        json: z.ZodOptional<z.ZodUnknown>;
        parts: z.ZodOptional<z.ZodArray<z.ZodString>>;
        partSize: z.ZodOptional<z.ZodNumber>;
        partDelayMs: z.ZodOptional<z.ZodNumber>;
        streamError: z.ZodOptional<z.ZodObject<{
            errorCode: z.ZodOptional<z.ZodEnum<{
                StreamBroken: "StreamBroken";
                ModelInvocationTimeExceeded: "ModelInvocationTimeExceeded";
            }>>;
            message: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        contentType: z.ZodOptional<z.ZodString>;
        customAttributes: z.ZodOptional<z.ZodString>;
        variant: z.ZodOptional<z.ZodString>;
        delayMs: z.ZodOptional<z.ZodNumber>;
        error: z.ZodOptional<z.ZodObject<{
            code: z.ZodOptional<z.ZodEnum<{
                ModelError: "ModelError";
                ValidationError: "ValidationError";
                ModelNotReadyException: "ModelNotReadyException";
                InternalFailure: "InternalFailure";
                ServiceUnavailable: "ServiceUnavailable";
            }>>;
            message: z.ZodOptional<z.ZodString>;
            originalStatusCode: z.ZodOptional<z.ZodNumber>;
            originalMessage: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>;
    times: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
export type SageMakerRule = z.infer<typeof SageMakerRuleSchema>;
/**
 * The document of an endpoint answered from fixtures. `source` says what the evidence calls the answers (`recorded` in the customer's own environment, or `handwritten`, the default). The front reads a `mode`
 * of `canned` (the default) from the same document; the other modes have no fixtures.
 */
export declare const SageMakerFixtureDocumentSchema: z.ZodObject<{
    mode: z.ZodOptional<z.ZodLiteral<"canned">>;
    source: z.ZodOptional<z.ZodEnum<{
        recorded: "recorded";
        handwritten: "handwritten";
    }>>;
    recordedOn: z.ZodOptional<z.ZodString>;
    asyncDelayMs: z.ZodOptional<z.ZodNumber>;
    rules: z.ZodOptional<z.ZodArray<z.ZodObject<{
        match: z.ZodObject<{
            operation: z.ZodOptional<z.ZodEnum<{
                invoke: "invoke";
                stream: "stream";
                async: "async";
            }>>;
            contentType: z.ZodOptional<z.ZodString>;
            accept: z.ZodOptional<z.ZodString>;
            bodySha256: z.ZodOptional<z.ZodString>;
            bodyEquals: z.ZodOptional<z.ZodString>;
            bodyContains: z.ZodOptional<z.ZodString>;
            jsonPath: z.ZodOptional<z.ZodString>;
            equals: z.ZodOptional<z.ZodUnknown>;
            matches: z.ZodOptional<z.ZodString>;
            exists: z.ZodOptional<z.ZodBoolean>;
            targetVariant: z.ZodOptional<z.ZodString>;
            customAttributes: z.ZodOptional<z.ZodString>;
            targetModel: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>;
        response: z.ZodObject<{
            body: z.ZodOptional<z.ZodString>;
            bodyBase64: z.ZodOptional<z.ZodString>;
            json: z.ZodOptional<z.ZodUnknown>;
            parts: z.ZodOptional<z.ZodArray<z.ZodString>>;
            partSize: z.ZodOptional<z.ZodNumber>;
            partDelayMs: z.ZodOptional<z.ZodNumber>;
            streamError: z.ZodOptional<z.ZodObject<{
                errorCode: z.ZodOptional<z.ZodEnum<{
                    StreamBroken: "StreamBroken";
                    ModelInvocationTimeExceeded: "ModelInvocationTimeExceeded";
                }>>;
                message: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
            contentType: z.ZodOptional<z.ZodString>;
            customAttributes: z.ZodOptional<z.ZodString>;
            variant: z.ZodOptional<z.ZodString>;
            delayMs: z.ZodOptional<z.ZodNumber>;
            error: z.ZodOptional<z.ZodObject<{
                code: z.ZodOptional<z.ZodEnum<{
                    ModelError: "ModelError";
                    ValidationError: "ValidationError";
                    ModelNotReadyException: "ModelNotReadyException";
                    InternalFailure: "InternalFailure";
                    ServiceUnavailable: "ServiceUnavailable";
                }>>;
                message: z.ZodOptional<z.ZodString>;
                originalStatusCode: z.ZodOptional<z.ZodNumber>;
                originalMessage: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
        }, z.core.$strict>;
        times: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>>;
    queue: z.ZodOptional<z.ZodArray<z.ZodObject<{
        body: z.ZodOptional<z.ZodString>;
        bodyBase64: z.ZodOptional<z.ZodString>;
        json: z.ZodOptional<z.ZodUnknown>;
        parts: z.ZodOptional<z.ZodArray<z.ZodString>>;
        partSize: z.ZodOptional<z.ZodNumber>;
        partDelayMs: z.ZodOptional<z.ZodNumber>;
        streamError: z.ZodOptional<z.ZodObject<{
            errorCode: z.ZodOptional<z.ZodEnum<{
                StreamBroken: "StreamBroken";
                ModelInvocationTimeExceeded: "ModelInvocationTimeExceeded";
            }>>;
            message: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        contentType: z.ZodOptional<z.ZodString>;
        customAttributes: z.ZodOptional<z.ZodString>;
        variant: z.ZodOptional<z.ZodString>;
        delayMs: z.ZodOptional<z.ZodNumber>;
        error: z.ZodOptional<z.ZodObject<{
            code: z.ZodOptional<z.ZodEnum<{
                ModelError: "ModelError";
                ValidationError: "ValidationError";
                ModelNotReadyException: "ModelNotReadyException";
                InternalFailure: "InternalFailure";
                ServiceUnavailable: "ServiceUnavailable";
            }>>;
            message: z.ZodOptional<z.ZodString>;
            originalStatusCode: z.ZodOptional<z.ZodNumber>;
            originalMessage: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>>>;
    default: z.ZodOptional<z.ZodObject<{
        body: z.ZodOptional<z.ZodString>;
        bodyBase64: z.ZodOptional<z.ZodString>;
        json: z.ZodOptional<z.ZodUnknown>;
        parts: z.ZodOptional<z.ZodArray<z.ZodString>>;
        partSize: z.ZodOptional<z.ZodNumber>;
        partDelayMs: z.ZodOptional<z.ZodNumber>;
        streamError: z.ZodOptional<z.ZodObject<{
            errorCode: z.ZodOptional<z.ZodEnum<{
                StreamBroken: "StreamBroken";
                ModelInvocationTimeExceeded: "ModelInvocationTimeExceeded";
            }>>;
            message: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        contentType: z.ZodOptional<z.ZodString>;
        customAttributes: z.ZodOptional<z.ZodString>;
        variant: z.ZodOptional<z.ZodString>;
        delayMs: z.ZodOptional<z.ZodNumber>;
        error: z.ZodOptional<z.ZodObject<{
            code: z.ZodOptional<z.ZodEnum<{
                ModelError: "ModelError";
                ValidationError: "ValidationError";
                ModelNotReadyException: "ModelNotReadyException";
                InternalFailure: "InternalFailure";
                ServiceUnavailable: "ServiceUnavailable";
            }>>;
            message: z.ZodOptional<z.ZodString>;
            originalStatusCode: z.ZodOptional<z.ZodNumber>;
            originalMessage: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type SageMakerFixtureDocument = z.infer<typeof SageMakerFixtureDocumentSchema>;
/** The bytes of every answer in a document together (the front's 8 MiB limit). */
export declare function sageMakerDocumentAnswerBytes(document: Pick<SageMakerFixtureDocument, "rules" | "queue" | "default">): number;
/** Whether the document answers a request that matches nothing with a made-up answer (it has a default). The evidence counts those calls. */
export declare const sageMakerDocumentMakesUpAnswers: (document: Pick<SageMakerFixtureDocument, "default">) => boolean;
/** The digest a document is pinned by in the approved plan: the SHA-256 of its canonical JSON. */
export declare function sageMakerFixtureDigest(document: SageMakerFixtureDocument): string;
/** Text with a control character other than tab, carriage return and line feed is not text: it is how UTF-16 and other encodings of text look when read as UTF-8. */
export declare function looksBinary(text: string): boolean;
/**
 * What a scan reads of bytes that are not plain UTF-8 text: the bytes as lossy UTF-8, as UTF-16 (either byte order), and with the NUL bytes taken out (how UTF-16 of ASCII text looks as single-byte text). An encoding that
 * only changes how text is stored must not hide it from the scan.
 */
export declare function binaryScanTexts(raw: Uint8Array): string[];
/** The request texts and answer texts of a document, each with the path that names it, for a scan. A base64 body is decoded so personal data cannot hide in it, and a body that is not plain text (not UTF-8, or holding control characters such as the NULs of UTF-16) is listed once for each way it can be read, with `binary` set. Every string field of a rule's match is listed, and streamed parts both one by one and joined. */
export declare function sageMakerDocumentTexts(document: SageMakerFixtureDocument): Array<{
    path: string;
    text: string;
    binary: boolean;
}>;
/** The bytes of a base64 text (as `base64DecodedBytes` counted them); empty for text that is not base64. */
export declare function base64ToBytes(text: string): Uint8Array;
