import { z } from "zod";
import { type ProductJudgeFamily } from "./product-families.js";
/** The most suites one report offers, the most distinct question files one suite names (the broker reads each on confirm), and the per-question bounds a report may ask for. */
export declare const EVAL_DISCOVERY_SUITES_MAX = 4;
export declare const EVAL_DISCOVERY_FILES_MAX = 100;
export declare const EVAL_DISCOVERY_CALLS_PER_QUESTION_MAX = 20;
export declare const EVAL_DISCOVERY_COST_PER_QUESTION_MAX_MICROS = 1000000;
/** The largest report (UTF-8 bytes of its canonical JSON) the broker keeps: well under a hosted store's item limit with its row fields. */
export declare const EVAL_DISCOVERY_REPORT_MAX_BYTES: number;
/** A pinned image: `name@sha256:<64 hex>` or `sha256:<64 hex>`. A tag is refused. */
export declare const EVAL_PINNED_IMAGE: RegExp;
/** The `sha256:<hex>` digest of a pinned image reference, or undefined. */
export declare function evalImageDigestOf(image: unknown): string | undefined;
/**
 * DEC 253q: the catalog rows the eval's product route serves (`eval-gateway-access.ts`: the Gemini API row, and the Vertex AI row since L4-EVV; RF-5 adds the Bedrock row, which does not go through that file), with the vendor family each serves. The product model and a model judge both go
 * through it. The row names which API shape the project's client speaks; the setup draft may name `vertex`, a person confirms it, and the row is part of the judge pin and the spend inputs, so an approval names it.
 */
export declare const EVAL_PRODUCT_ROW = "gemini";
export declare const EVAL_VERTEX_ROW = "vertex";
/**
 * RF-5 (route A): the Bedrock row. The call goes worker, then the Cloud gateway's product route, then the company's OWN AWS role (the gateway signs; nothing in the worker or the sandbox holds a key). A Bedrock row serves
 * models of every vendor, so it names no vendor family: its pin family is the API shape's own word, and `modelBelongsToRow` accepts any model name some vendor family owns.
 */
export declare const EVAL_BEDROCK_ROW = "bedrock";
/** PRODUCT-AI S3: the OpenRouter row (the OpenAI wire on the project's own OpenRouter key). It serves models of every vendor, so, like Bedrock, its pin family is its own word. The OpenAI and Anthropic rows are named in the product family table. */
export declare const EVAL_OPENROUTER_ROW = "openrouter";
/** AI-STORES V3-4: the project's own OpenAI-compatible address. The admin names its models (the gateway refuses any other), so a model name is not tied to a vendor family: the row accepts any plain model name (the `name` check of the suite still applies). */
export declare const EVAL_ENDPOINT_ROW = "endpoint";
export declare const EVAL_PRODUCT_ROWS: Readonly<Record<string, ProductJudgeFamily>>;
/**
 * RF-5, money: a Bedrock call is billed by AWS to the company's own account and counted by the gateway's per-call hold under the company cap. It is not on the eval's own cost line (that line reads 0 for Bedrock calls; the stage still
 * counts the calls). These are the words a person is told wherever that line is shown for a Bedrock eval. The owner's question on this line is open (DEFERRED RF-5-BEDROCK-COST-LINE); the words do not claim more than that.
 */
export declare const EVAL_BEDROCK_COST_WORDS = "Bedrock calls are billed to your own AWS account and counted by the company's gateway cap.";
/**
 * PRODUCT-AI S3, money: a call on the OpenAI, OpenRouter or Anthropic row is billed by the provider to the project's own key and counted per call by the gateway under the app-test AI limit (spend-first, outside the stage's own cost line, which reads 0 for it,
 * as Bedrock's does). The words a person is told wherever an eval's approval sentence is shown for such a row; Bedrock keeps its own (RF-5). Every other row has none.
 */
export declare const evalOwnKeyCostWords: (row: unknown) => string | undefined;
/** L4-T3: the words a person knows each row by. A row this install cannot run has no label (the card then says nothing about a provider). */
export declare const evalProductRowLabel: (row: unknown) => string | undefined;
/** The rows a setup draft may name for its eval's provider. Absent is `gemini`. */
export declare const EVAL_DRAFT_PROVIDERS: readonly ["gemini", "vertex", "bedrock", "openai", "openrouter", "anthropic", "endpoint"];
export type EvalDraftProvider = (typeof EVAL_DRAFT_PROVIDERS)[number];
/**
 * The project and location a sandbox client of a `vertex` eval row is told (`GOOGLE_CLOUD_PROJECT`, `GOOGLE_CLOUD_LOCATION`). They are Rovara's, never the customer's: the worker does not know the connected ones, and the
 * model gateway maps exactly this pair, and only under an eval stage's scope, to the connected project and location (it builds the upstream path from its own key store). Both pass the gateway's path parsers and are not real Google names.
 * The same two words are in the Cloud model gateway (`EVAL_VERTEX_PLACEHOLDER`, product-vertex.ts); a mismatch fails closed (the gateway answers 400 and the eval reads Not run).
 */
export declare const EVAL_VERTEX_PLACEHOLDER: Readonly<{
    projectId: "rovara-eval-project";
    location: "rovara-eval1";
}>;
/** The route every eval model call takes: the gateway's product route, on the customer's own connected key (DEC 240b, 253k). */
export declare const EVAL_PRODUCT_ROUTE = "gateway";
/** DEC 253q: the eval's judge as the setup run names it: a rule (exact match and the like: no model) or a model and its exact version, each with the file that holds its scoring rule or prompt. */
export declare const EvalJudgeSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"rule">;
    scoringPath: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"model">;
    model: z.ZodString;
    version: z.ZodString;
    scoringPath: z.ZodString;
}, z.core.$strict>], "kind">;
export type EvalJudge = z.infer<typeof EvalJudgeSchema>;
/**
 * DEC 253q (design note, section 1): the judge pin, computed by the BROKER at confirm. It covers the provider (always the customer's connected key), the catalog row and its vendor family, the
 * judge's kind, model and version, and the scoring file's path and content hash (`evalQuestionHash` of the bytes the broker read at the setup commit). Any change to one is a new pin, so the spend
 * inputs change and the old approval no longer matches. Throws for a judge, row or hash it would not accept.
 */
export declare function evalJudgePinOf(input: {
    catalogRowId: string;
    judge: EvalJudge;
    scoringHash: string;
}): string;
export declare const EvalDiscoveryQuestionSchema: z.ZodObject<{
    id: z.ZodString;
    category: z.ZodEnum<{
        refusal: "refusal";
        ordinary: "ordinary";
        safety: "safety";
    }>;
    path: z.ZodString;
}, z.core.$strict>;
export declare const EvalDiscoverySuiteSchema: z.ZodObject<{
    selection: z.ZodString;
    repository: z.ZodOptional<z.ZodString>;
    questions: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        category: z.ZodEnum<{
            refusal: "refusal";
            ordinary: "ordinary";
            safety: "safety";
        }>;
        path: z.ZodString;
    }, z.core.$strict>>;
    command: z.ZodObject<{
        executable: z.ZodString;
        args: z.ZodArray<z.ZodString>;
        cwd: z.ZodString;
    }, z.core.$strict>;
    report: z.ZodObject<{
        cwd: z.ZodString;
        argument: z.ZodString;
    }, z.core.$strict>;
    output: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"junit">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"promptfoo">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"measures">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"rows">;
        format: z.ZodEnum<{
            json: "json";
            csv: "csv";
            jsonl: "jsonl";
        }>;
        language: z.ZodEnum<{
            node: "node";
            python: "python";
        }>;
        idField: z.ZodString;
        pass: z.ZodUnion<readonly [z.ZodObject<{
            field: z.ZodString;
            equals: z.ZodUnion<readonly [z.ZodBoolean, z.ZodString, z.ZodNumber]>;
        }, z.core.$strict>, z.ZodObject<{
            field: z.ZodString;
            atLeast: z.ZodNumber;
        }, z.core.$strict>]>;
        rowsKey: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"custom">;
        language: z.ZodEnum<{
            node: "node";
            python: "python";
        }>;
        summary: z.ZodString;
        source: z.ZodString;
    }, z.core.$strict>], "kind">>;
    wrapperDryRun: z.ZodOptional<z.ZodEnum<{
        failed: "failed";
        passed: "passed";
    }>>;
    commandFingerprint: z.ZodString;
    judge: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"rule">;
        scoringPath: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"model">;
        model: z.ZodString;
        version: z.ZodString;
        scoringPath: z.ZodString;
    }, z.core.$strict>], "kind">;
    subsetSupported: z.ZodBoolean;
    catalogRowId: z.ZodString;
    model: z.ZodString;
    modelVersion: z.ZodString;
    image: z.ZodString;
    route: z.ZodString;
    maxCallsPerQuestion: z.ZodNumber;
    maxCostMicrosPerQuestion: z.ZodNumber;
}, z.core.$strict>;
export type EvalDiscoverySuite = z.infer<typeof EvalDiscoverySuiteSchema>;
export declare const SetupEvalDiscoveryReportSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    suites: z.ZodArray<z.ZodObject<{
        selection: z.ZodString;
        repository: z.ZodOptional<z.ZodString>;
        questions: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            category: z.ZodEnum<{
                refusal: "refusal";
                ordinary: "ordinary";
                safety: "safety";
            }>;
            path: z.ZodString;
        }, z.core.$strict>>;
        command: z.ZodObject<{
            executable: z.ZodString;
            args: z.ZodArray<z.ZodString>;
            cwd: z.ZodString;
        }, z.core.$strict>;
        report: z.ZodObject<{
            cwd: z.ZodString;
            argument: z.ZodString;
        }, z.core.$strict>;
        output: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"junit">;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"promptfoo">;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"measures">;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"rows">;
            format: z.ZodEnum<{
                json: "json";
                csv: "csv";
                jsonl: "jsonl";
            }>;
            language: z.ZodEnum<{
                node: "node";
                python: "python";
            }>;
            idField: z.ZodString;
            pass: z.ZodUnion<readonly [z.ZodObject<{
                field: z.ZodString;
                equals: z.ZodUnion<readonly [z.ZodBoolean, z.ZodString, z.ZodNumber]>;
            }, z.core.$strict>, z.ZodObject<{
                field: z.ZodString;
                atLeast: z.ZodNumber;
            }, z.core.$strict>]>;
            rowsKey: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"custom">;
            language: z.ZodEnum<{
                node: "node";
                python: "python";
            }>;
            summary: z.ZodString;
            source: z.ZodString;
        }, z.core.$strict>], "kind">>;
        wrapperDryRun: z.ZodOptional<z.ZodEnum<{
            failed: "failed";
            passed: "passed";
        }>>;
        commandFingerprint: z.ZodString;
        judge: z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"rule">;
            scoringPath: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"model">;
            model: z.ZodString;
            version: z.ZodString;
            scoringPath: z.ZodString;
        }, z.core.$strict>], "kind">;
        subsetSupported: z.ZodBoolean;
        catalogRowId: z.ZodString;
        model: z.ZodString;
        modelVersion: z.ZodString;
        image: z.ZodString;
        route: z.ZodString;
        maxCallsPerQuestion: z.ZodNumber;
        maxCostMicrosPerQuestion: z.ZodNumber;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type SetupEvalDiscoveryReport = z.infer<typeof SetupEvalDiscoveryReportSchema>;
/** The person's confirm: which run's report (its id and the digest they saw), which suite, and which of its question files. Nothing else is taken from the request. */
export declare const EvalDiscoveryConfirmBodySchema: z.ZodObject<{
    taskId: z.ZodString;
    reportDigest: z.ZodString;
    selection: z.ZodString;
    paths: z.ZodArray<z.ZodString>;
    approve: z.ZodOptional<z.ZodLiteral<true>>;
    seen: z.ZodOptional<z.ZodObject<{
        perCheckHighMicros: z.ZodNumber;
        monthlyCapMicros: z.ZodNumber;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type EvalDiscoveryConfirmBody = z.infer<typeof EvalDiscoveryConfirmBodySchema>;
