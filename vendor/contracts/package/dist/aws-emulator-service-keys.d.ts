import { z } from "zod";
import { type AwsEmulatorServiceRow } from "./generated/aws-emulator-services.js";
/** The most services one plan (one emulated dependency) names. */
export declare const AWS_PLAN_SERVICES_MAX = 64;
/** The table's row for a key (not a legacy key: use `normaliseAwsServiceKey` first). */
export declare function awsEmulatorServiceRow(key: string): AwsEmulatorServiceRow | undefined;
/** The key of a service id: the id itself when it is a key, the key it stands for when it is a legacy key, and undefined for anything else. */
export declare function normaliseAwsServiceKey(id: string): string | undefined;
/** `id` as a key when the table knows it, otherwise as it came: for comparing ids that may not be in the table (an unknown id then equals only itself). */
export declare function awsServiceKeyOrSelf(id: string): string;
/** A service id in a plan: a key, or a legacy key that is turned into its key on parse. Anything the table does not know is refused. */
export declare const AwsPlanServiceSchema: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
/** The services that use a SigV4 signing name: a request signed for it cannot be told apart by its credential scope alone when there is more than one. Nothing for a name the table does not know. */
export declare function awsServicesForSigningName(signingName: string): readonly string[];
/**
 * The key a name stands for in a request ledger or a log: a key or legacy key as `normaliseAwsServiceKey` reads it, else a signing name (`monitoring` for CloudWatch) that only one service uses. A signing name
 * several services share (`apigateway`) names none of them, so it comes back as it was, and so does anything the table does not know.
 */
export declare function normaliseAwsLedgerName(name: string): string;
/** Where a service name was read: boto3's client name, an `@aws-sdk/client-*` package suffix, the last part of a Java package or a Go module, or CloudFormation's `AWS::<name>::`. */
export type AwsSdkNameKind = "boto3" | "js" | "java" | "go" | "cfn" | "endpointVariable";
/** The key of the service an SDK, package or template spells `name` (`secretsmanager` for boto3, `secrets-manager` for the JS package, `SecretsManager` for CloudFormation), or undefined when no service of the table does. */
export declare function awsServiceKeyFromSdkName(kind: AwsSdkNameKind, name: string): string | undefined;
/** The key of the service a CloudFormation resource type (`AWS::SQS::Queue`) belongs to, or undefined (an `AWS::Serverless::` type is SAM's and not one service). */
export declare function awsServiceKeyFromCfnType(type: string): string | undefined;
/** The key of the service `AWS_ENDPOINT_URL_<suffix>` is for (`SECRETS_MANAGER`), or undefined. */
export declare function awsServiceKeyFromEndpointVariable(suffix: string): string | undefined;
/** The suffix of the variable that points one service at an address (`AWS_ENDPOINT_URL_<suffix>`), or undefined for a key the table does not know. Legacy spellings are read as their keys. */
export declare function awsEndpointVariableSuffix(id: string): string | undefined;
/** The percentage a fidelity score reads as, or undefined when the service has no scored behavioural unit of its own (`behavioralOwnScore`: units that name this service alone, so another service's gap does not lower it). */
export declare function awsFidelityPercent(service: string): number | undefined;
/**
 * The evidence line of one planned service: what emulated it and how far that matches AWS (`<key>: Emulated by AWS Emulator 1.0.1222, AWS fidelity score 83%`, or `AWS fidelity score: not scored`). Undefined for an id the
 * table does not know. Fixed words and table values only: nothing the repository wrote.
 */
export declare function awsEmulatorEvidenceLine(service: string): string | undefined;
/**
 * The evidence of a run's AWS usage per service: for each planned service its fidelity line, and for each service the run called operations of that the emulator does not support, one more line naming them (the
 * operation names a usage record keeps already passed `AwsOperationNameSchema`). Pure; the broker's `dependencyEvidenceOf` puts the lines in the pack, and a caller on the other side can call the same function.
 */
export declare function awsEmulatorEvidenceLines(plannedServices: readonly string[], unsupportedOperations?: ReadonlyArray<{
    service: string;
    operation: string;
    count: number;
}>): string[];
export type EmulatorEngineCheck = {
    ok: true;
} | {
    ok: false;
    reason: "engine_not_pinned" | "engine_mismatch";
    expected: string;
    actual?: string;
};
/**
 * Whether a catalog entry runs the engine the table was made from. An entry that is not the emulated one has no engine and passes. An emulated entry must carry `emulator.engineVersion`, and it must equal
 * the table's: a missing or different version is a refusal (the table's operations and scores would describe another engine). With `pinned: "optional"` a missing version passes (the field is optional in the catalog
 * for now, so a catalog made before it still parses and starts), and a different one is still refused.
 */
export declare function checkEmulatorEngine(entry: {
    backing: string;
    emulator?: {
        engineVersion?: string | undefined;
    } | undefined;
}, options?: {
    pinned?: "required" | "optional";
}): EmulatorEngineCheck;
