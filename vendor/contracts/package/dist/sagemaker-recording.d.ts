import { z } from "zod";
import { type PiiKind, type PiiScanner } from "./pii-scan.js";
export declare const SAGEMAKER_RECORDING_FORMAT = "rovara-sagemaker-recording";
export declare const SAGEMAKER_RECORDER_NAME = "rovara record sagemaker";
/** The most a recording file weighs; the fixture document inside is held to 8 MiB, and the envelope is small. */
export declare const SAGEMAKER_RECORDING_MAX_BYTES: number;
/** The most request and answer pairs one recording holds (the fixture document's own rule limit). */
export declare const SAGEMAKER_RECORDING_MAX_PAIRS = 500;
export declare const SAGEMAKER_RECORDING_POLICIES: readonly ["refuse", "redact"];
export declare const SageMakerRecordingFileSchema: z.ZodObject<{
    format: z.ZodLiteral<"rovara-sagemaker-recording">;
    version: z.ZodLiteral<1>;
    endpointName: z.ZodString;
    recordedAt: z.ZodString;
    recorder: z.ZodObject<{
        name: z.ZodLiteral<"rovara record sagemaker">;
        version: z.ZodString;
    }, z.core.$strict>;
    scan: z.ZodObject<{
        scanners: z.ZodArray<z.ZodString>;
        policy: z.ZodEnum<{
            refuse: "refuse";
            redact: "redact";
        }>;
        requests: z.ZodNumber;
        answers: z.ZodNumber;
        redactions: z.ZodNumber;
        open: z.ZodLiteral<0>;
    }, z.core.$strict>;
    pairs: z.ZodNumber;
    fixtures: z.ZodObject<{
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
}, z.core.$strict>;
export type SageMakerRecordingFile = z.infer<typeof SageMakerRecordingFileSchema>;
/** Where one finding is, and what kind: the path names the field (`rules[3].response.body`), never what was found. */
export interface SageMakerRecordingFinding {
    kind: PiiKind;
    path: string;
}
export type SageMakerRescan = {
    ok: true;
    file: SageMakerRecordingFile;
    digest: string; /** Bodies that are not text, so the scan read them only as bytes: a person looks at those. */
    binaryBodies: number;
} | {
    ok: false;
    reason: "invalid" | "findings";
    findings: SageMakerRecordingFinding[];
};
/**
 * The re-scan on upload: the file is parsed against the contract, then every request text and every answer text in its fixture document is scanned with Rovara's scanner. Any finding refuses the file, with the kind and the
 * path of each (never the text). A non-text body cannot be read as text, so it is counted and shown to the person who confirms samples; it is not by itself a refusal. Never throws on a bad file.
 */
export declare function rescanSageMakerRecording(input: unknown, scanner: PiiScanner): Promise<SageMakerRescan>;
/** The pairs a person looks at to confirm a recording: the first `count` rules, as one line for the request and one for the answer, each cut short. Text only; a body that is not text says so. */
export declare function sageMakerRecordingSamples(file: SageMakerRecordingFile, count?: number): Array<{
    index: number;
    request: string;
    answer: string;
}>;
/** The fixed words of a refusal, for the recorder and for the upload. */
export declare const SAGEMAKER_RECORDING_REFUSAL_WORDS: {
    readonly invalid: "This is not a Rovara SageMaker recording file, or it does not match the format.";
    readonly findings: "The file holds data that looks personal, so it was not accepted. Record again from synthetic inputs, or let the recorder redact the answers.";
};
