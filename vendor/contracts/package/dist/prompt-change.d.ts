/**
 * TE-F4 static change contract (M2 / 0.5.19). No prompt, schema, endpoint or diagnostic text leaves the detector.
 * Q1 ruling: safe bounded repository paths are metadata and may appear ONLY in path/oldPath. Consumers must
 * render even these paths with their inert-text renderer. Unsafe paths are refused, with a SHA-256 reference.
 * Model names use F0a's narrower MODEL_NAME_PATTERN, never MODEL_ECHO_PATTERN. Numeric echoes must be finite;
 * other setting echoes come only from SETTING_ENUM_WORDS. No unknown source keys are copied into an object.
 */
import { z } from "zod";
export declare const PROMPT_CHANGE_SCHEMA_VERSION = 2;
export declare const PROMPT_CHANGE_KINDS: readonly ["prompt_file", "prompt_text", "system_prompt", "model_name", "model_setting", "tool_schema", "model_endpoint", "provider", "retrieval", "context_assembly", "output_parsing"];
export declare const PROMPT_CHANGE_VERBS: readonly ["added", "removed", "modified", "renamed"];
export declare const PROMPT_CHANGE_BASES: readonly ["path_rule", "sdk_call", "key_name", "model_table", "catalog_host"];
export declare const MODEL_SETTING_KEYS: readonly ["temperature", "top_p", "top_k", "max_tokens", "stop_sequences", "seed", "frequency_penalty", "presence_penalty", "response_format", "reasoning_effort", "thinking_budget", "tool_choice"];
export declare const SETTING_ENUM_WORDS: readonly ["auto", "none", "required", "any", "text", "json_object", "json_schema", "minimal", "low", "medium", "high", "max", "enabled", "disabled"];
export declare const PROMPT_CHANGE_INCOMPLETE_REASONS: readonly ["too_many_files", "file_too_large", "total_too_large", "binary_file", "unreadable_diff", "diff_truncated", "hunks_only", "nonliteral_prompt", "unclassified_ai"];
export type PromptChangeKind = (typeof PROMPT_CHANGE_KINDS)[number];
export type ModelSettingKey = (typeof MODEL_SETTING_KEYS)[number];
export type PromptChangeIncompleteReason = (typeof PROMPT_CHANGE_INCOMPLETE_REASONS)[number];
export declare const PROMPT_CHANGE_INCOMPLETE_SENTENCES: Record<PromptChangeIncompleteReason, string>;
export declare const PROMPT_CHANGE_LIMITS: {
    readonly files: 2000;
    readonly fileBytes: number;
    readonly totalBytes: number;
    readonly pathChars: 512;
    readonly pathBytes: 4096;
    readonly items: 500;
    readonly nesting: 64;
};
/** Deliberately narrow ordinary paths: letters/numbers, spaces, underscore, dot, slash and hyphen. */
export declare function isSafePromptChangePath(path: string): boolean;
export declare const PromptChangeItemSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"provider" | "model_endpoint" | "prompt_file" | "prompt_text" | "system_prompt" | "tool_schema" | "retrieval" | "context_assembly" | "output_parsing">;
    id: z.ZodString;
    verb: z.ZodEnum<{
        added: "added";
        removed: "removed";
        modified: "modified";
        renamed: "renamed";
    }>;
    basis: z.ZodEnum<{
        path_rule: "path_rule";
        sdk_call: "sdk_call";
        key_name: "key_name";
        model_table: "model_table";
        catalog_host: "catalog_host";
    }>;
    path: z.ZodString;
    oldPath: z.ZodOptional<z.ZodString>;
    pathFingerprint: z.ZodOptional<z.ZodString>;
    oldPathFingerprint: z.ZodOptional<z.ZodString>;
    family: z.ZodNullable<z.ZodEnum<{
        bedrock: "bedrock";
        cohere: "cohere";
        gemini: "gemini";
        openai_compatible: "openai_compatible";
        anthropic_messages: "anthropic_messages";
        vertex: "vertex";
    }>>;
    line: z.ZodNullable<z.ZodNumber>;
    fingerprintBefore: z.ZodNullable<z.ZodString>;
    fingerprintAfter: z.ZodNullable<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"provider" | "model_endpoint" | "prompt_file" | "prompt_text" | "system_prompt" | "tool_schema" | "retrieval" | "context_assembly" | "output_parsing">;
    id: z.ZodString;
    verb: z.ZodEnum<{
        added: "added";
        removed: "removed";
        modified: "modified";
        renamed: "renamed";
    }>;
    basis: z.ZodEnum<{
        path_rule: "path_rule";
        sdk_call: "sdk_call";
        key_name: "key_name";
        model_table: "model_table";
        catalog_host: "catalog_host";
    }>;
    path: z.ZodString;
    oldPath: z.ZodOptional<z.ZodString>;
    pathFingerprint: z.ZodOptional<z.ZodString>;
    oldPathFingerprint: z.ZodOptional<z.ZodString>;
    family: z.ZodNullable<z.ZodEnum<{
        bedrock: "bedrock";
        cohere: "cohere";
        gemini: "gemini";
        openai_compatible: "openai_compatible";
        anthropic_messages: "anthropic_messages";
        vertex: "vertex";
    }>>;
    line: z.ZodNullable<z.ZodNumber>;
    fingerprintBefore: z.ZodNullable<z.ZodString>;
    fingerprintAfter: z.ZodNullable<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"provider" | "model_endpoint" | "prompt_file" | "prompt_text" | "system_prompt" | "tool_schema" | "retrieval" | "context_assembly" | "output_parsing">;
    id: z.ZodString;
    verb: z.ZodEnum<{
        added: "added";
        removed: "removed";
        modified: "modified";
        renamed: "renamed";
    }>;
    basis: z.ZodEnum<{
        path_rule: "path_rule";
        sdk_call: "sdk_call";
        key_name: "key_name";
        model_table: "model_table";
        catalog_host: "catalog_host";
    }>;
    path: z.ZodString;
    oldPath: z.ZodOptional<z.ZodString>;
    pathFingerprint: z.ZodOptional<z.ZodString>;
    oldPathFingerprint: z.ZodOptional<z.ZodString>;
    family: z.ZodNullable<z.ZodEnum<{
        bedrock: "bedrock";
        cohere: "cohere";
        gemini: "gemini";
        openai_compatible: "openai_compatible";
        anthropic_messages: "anthropic_messages";
        vertex: "vertex";
    }>>;
    line: z.ZodNullable<z.ZodNumber>;
    fingerprintBefore: z.ZodNullable<z.ZodString>;
    fingerprintAfter: z.ZodNullable<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"provider" | "model_endpoint" | "prompt_file" | "prompt_text" | "system_prompt" | "tool_schema" | "retrieval" | "context_assembly" | "output_parsing">;
    id: z.ZodString;
    verb: z.ZodEnum<{
        added: "added";
        removed: "removed";
        modified: "modified";
        renamed: "renamed";
    }>;
    basis: z.ZodEnum<{
        path_rule: "path_rule";
        sdk_call: "sdk_call";
        key_name: "key_name";
        model_table: "model_table";
        catalog_host: "catalog_host";
    }>;
    path: z.ZodString;
    oldPath: z.ZodOptional<z.ZodString>;
    pathFingerprint: z.ZodOptional<z.ZodString>;
    oldPathFingerprint: z.ZodOptional<z.ZodString>;
    family: z.ZodNullable<z.ZodEnum<{
        bedrock: "bedrock";
        cohere: "cohere";
        gemini: "gemini";
        openai_compatible: "openai_compatible";
        anthropic_messages: "anthropic_messages";
        vertex: "vertex";
    }>>;
    line: z.ZodNullable<z.ZodNumber>;
    fingerprintBefore: z.ZodNullable<z.ZodString>;
    fingerprintAfter: z.ZodNullable<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"provider" | "model_endpoint" | "prompt_file" | "prompt_text" | "system_prompt" | "tool_schema" | "retrieval" | "context_assembly" | "output_parsing">;
    id: z.ZodString;
    verb: z.ZodEnum<{
        added: "added";
        removed: "removed";
        modified: "modified";
        renamed: "renamed";
    }>;
    basis: z.ZodEnum<{
        path_rule: "path_rule";
        sdk_call: "sdk_call";
        key_name: "key_name";
        model_table: "model_table";
        catalog_host: "catalog_host";
    }>;
    path: z.ZodString;
    oldPath: z.ZodOptional<z.ZodString>;
    pathFingerprint: z.ZodOptional<z.ZodString>;
    oldPathFingerprint: z.ZodOptional<z.ZodString>;
    family: z.ZodNullable<z.ZodEnum<{
        bedrock: "bedrock";
        cohere: "cohere";
        gemini: "gemini";
        openai_compatible: "openai_compatible";
        anthropic_messages: "anthropic_messages";
        vertex: "vertex";
    }>>;
    line: z.ZodNullable<z.ZodNumber>;
    fingerprintBefore: z.ZodNullable<z.ZodString>;
    fingerprintAfter: z.ZodNullable<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"provider" | "model_endpoint" | "prompt_file" | "prompt_text" | "system_prompt" | "tool_schema" | "retrieval" | "context_assembly" | "output_parsing">;
    id: z.ZodString;
    verb: z.ZodEnum<{
        added: "added";
        removed: "removed";
        modified: "modified";
        renamed: "renamed";
    }>;
    basis: z.ZodEnum<{
        path_rule: "path_rule";
        sdk_call: "sdk_call";
        key_name: "key_name";
        model_table: "model_table";
        catalog_host: "catalog_host";
    }>;
    path: z.ZodString;
    oldPath: z.ZodOptional<z.ZodString>;
    pathFingerprint: z.ZodOptional<z.ZodString>;
    oldPathFingerprint: z.ZodOptional<z.ZodString>;
    family: z.ZodNullable<z.ZodEnum<{
        bedrock: "bedrock";
        cohere: "cohere";
        gemini: "gemini";
        openai_compatible: "openai_compatible";
        anthropic_messages: "anthropic_messages";
        vertex: "vertex";
    }>>;
    line: z.ZodNullable<z.ZodNumber>;
    fingerprintBefore: z.ZodNullable<z.ZodString>;
    fingerprintAfter: z.ZodNullable<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"provider" | "model_endpoint" | "prompt_file" | "prompt_text" | "system_prompt" | "tool_schema" | "retrieval" | "context_assembly" | "output_parsing">;
    id: z.ZodString;
    verb: z.ZodEnum<{
        added: "added";
        removed: "removed";
        modified: "modified";
        renamed: "renamed";
    }>;
    basis: z.ZodEnum<{
        path_rule: "path_rule";
        sdk_call: "sdk_call";
        key_name: "key_name";
        model_table: "model_table";
        catalog_host: "catalog_host";
    }>;
    path: z.ZodString;
    oldPath: z.ZodOptional<z.ZodString>;
    pathFingerprint: z.ZodOptional<z.ZodString>;
    oldPathFingerprint: z.ZodOptional<z.ZodString>;
    family: z.ZodNullable<z.ZodEnum<{
        bedrock: "bedrock";
        cohere: "cohere";
        gemini: "gemini";
        openai_compatible: "openai_compatible";
        anthropic_messages: "anthropic_messages";
        vertex: "vertex";
    }>>;
    line: z.ZodNullable<z.ZodNumber>;
    fingerprintBefore: z.ZodNullable<z.ZodString>;
    fingerprintAfter: z.ZodNullable<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"provider" | "model_endpoint" | "prompt_file" | "prompt_text" | "system_prompt" | "tool_schema" | "retrieval" | "context_assembly" | "output_parsing">;
    id: z.ZodString;
    verb: z.ZodEnum<{
        added: "added";
        removed: "removed";
        modified: "modified";
        renamed: "renamed";
    }>;
    basis: z.ZodEnum<{
        path_rule: "path_rule";
        sdk_call: "sdk_call";
        key_name: "key_name";
        model_table: "model_table";
        catalog_host: "catalog_host";
    }>;
    path: z.ZodString;
    oldPath: z.ZodOptional<z.ZodString>;
    pathFingerprint: z.ZodOptional<z.ZodString>;
    oldPathFingerprint: z.ZodOptional<z.ZodString>;
    family: z.ZodNullable<z.ZodEnum<{
        bedrock: "bedrock";
        cohere: "cohere";
        gemini: "gemini";
        openai_compatible: "openai_compatible";
        anthropic_messages: "anthropic_messages";
        vertex: "vertex";
    }>>;
    line: z.ZodNullable<z.ZodNumber>;
    fingerprintBefore: z.ZodNullable<z.ZodString>;
    fingerprintAfter: z.ZodNullable<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"provider" | "model_endpoint" | "prompt_file" | "prompt_text" | "system_prompt" | "tool_schema" | "retrieval" | "context_assembly" | "output_parsing">;
    id: z.ZodString;
    verb: z.ZodEnum<{
        added: "added";
        removed: "removed";
        modified: "modified";
        renamed: "renamed";
    }>;
    basis: z.ZodEnum<{
        path_rule: "path_rule";
        sdk_call: "sdk_call";
        key_name: "key_name";
        model_table: "model_table";
        catalog_host: "catalog_host";
    }>;
    path: z.ZodString;
    oldPath: z.ZodOptional<z.ZodString>;
    pathFingerprint: z.ZodOptional<z.ZodString>;
    oldPathFingerprint: z.ZodOptional<z.ZodString>;
    family: z.ZodNullable<z.ZodEnum<{
        bedrock: "bedrock";
        cohere: "cohere";
        gemini: "gemini";
        openai_compatible: "openai_compatible";
        anthropic_messages: "anthropic_messages";
        vertex: "vertex";
    }>>;
    line: z.ZodNullable<z.ZodNumber>;
    fingerprintBefore: z.ZodNullable<z.ZodString>;
    fingerprintAfter: z.ZodNullable<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"model_name">;
    before: z.ZodOptional<z.ZodString>;
    after: z.ZodOptional<z.ZodString>;
    id: z.ZodString;
    verb: z.ZodEnum<{
        added: "added";
        removed: "removed";
        modified: "modified";
        renamed: "renamed";
    }>;
    basis: z.ZodEnum<{
        path_rule: "path_rule";
        sdk_call: "sdk_call";
        key_name: "key_name";
        model_table: "model_table";
        catalog_host: "catalog_host";
    }>;
    path: z.ZodString;
    oldPath: z.ZodOptional<z.ZodString>;
    pathFingerprint: z.ZodOptional<z.ZodString>;
    oldPathFingerprint: z.ZodOptional<z.ZodString>;
    family: z.ZodNullable<z.ZodEnum<{
        bedrock: "bedrock";
        cohere: "cohere";
        gemini: "gemini";
        openai_compatible: "openai_compatible";
        anthropic_messages: "anthropic_messages";
        vertex: "vertex";
    }>>;
    line: z.ZodNullable<z.ZodNumber>;
    fingerprintBefore: z.ZodNullable<z.ZodString>;
    fingerprintAfter: z.ZodNullable<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"model_setting">;
    settingKey: z.ZodEnum<{
        seed: "seed";
        max_tokens: "max_tokens";
        temperature: "temperature";
        top_p: "top_p";
        top_k: "top_k";
        stop_sequences: "stop_sequences";
        frequency_penalty: "frequency_penalty";
        presence_penalty: "presence_penalty";
        response_format: "response_format";
        reasoning_effort: "reasoning_effort";
        thinking_budget: "thinking_budget";
        tool_choice: "tool_choice";
    }>;
    before: z.ZodOptional<z.ZodUnion<readonly [z.ZodNumber, z.ZodEnum<{
        any: "any";
        minimal: "minimal";
        low: "low";
        medium: "medium";
        high: "high";
        none: "none";
        text: "text";
        required: "required";
        auto: "auto";
        max: "max";
        enabled: "enabled";
        disabled: "disabled";
        json_object: "json_object";
        json_schema: "json_schema";
    }>]>>;
    after: z.ZodOptional<z.ZodUnion<readonly [z.ZodNumber, z.ZodEnum<{
        any: "any";
        minimal: "minimal";
        low: "low";
        medium: "medium";
        high: "high";
        none: "none";
        text: "text";
        required: "required";
        auto: "auto";
        max: "max";
        enabled: "enabled";
        disabled: "disabled";
        json_object: "json_object";
        json_schema: "json_schema";
    }>]>>;
    id: z.ZodString;
    verb: z.ZodEnum<{
        added: "added";
        removed: "removed";
        modified: "modified";
        renamed: "renamed";
    }>;
    basis: z.ZodEnum<{
        path_rule: "path_rule";
        sdk_call: "sdk_call";
        key_name: "key_name";
        model_table: "model_table";
        catalog_host: "catalog_host";
    }>;
    path: z.ZodString;
    oldPath: z.ZodOptional<z.ZodString>;
    pathFingerprint: z.ZodOptional<z.ZodString>;
    oldPathFingerprint: z.ZodOptional<z.ZodString>;
    family: z.ZodNullable<z.ZodEnum<{
        bedrock: "bedrock";
        cohere: "cohere";
        gemini: "gemini";
        openai_compatible: "openai_compatible";
        anthropic_messages: "anthropic_messages";
        vertex: "vertex";
    }>>;
    line: z.ZodNullable<z.ZodNumber>;
    fingerprintBefore: z.ZodNullable<z.ZodString>;
    fingerprintAfter: z.ZodNullable<z.ZodString>;
}, z.core.$strict>], "kind">;
export type PromptChangeItem = z.infer<typeof PromptChangeItemSchema>;
export declare const PromptChangeReportSchema: z.ZodPipe<z.ZodObject<{
    schemaVersion: z.ZodUnion<readonly [z.ZodLiteral<1>, z.ZodLiteral<2>]>;
    status: z.ZodEnum<{
        changes: "changes";
        incomplete: "incomplete";
        none_found: "none_found";
    }>;
    coverage: z.ZodEnum<{
        partial: "partial";
        complete: "complete";
        hunks_only: "hunks_only";
    }>;
    incompleteReasons: z.ZodArray<z.ZodEnum<{
        too_many_files: "too_many_files";
        file_too_large: "file_too_large";
        total_too_large: "total_too_large";
        binary_file: "binary_file";
        unreadable_diff: "unreadable_diff";
        diff_truncated: "diff_truncated";
        hunks_only: "hunks_only";
        nonliteral_prompt: "nonliteral_prompt";
        unclassified_ai: "unclassified_ai";
    }>>;
    counts: z.ZodObject<{
        prompt_file: z.ZodNumber;
        prompt_text: z.ZodNumber;
        system_prompt: z.ZodNumber;
        model_name: z.ZodNumber;
        model_setting: z.ZodNumber;
        tool_schema: z.ZodNumber;
        model_endpoint: z.ZodNumber;
        provider: z.ZodOptional<z.ZodNumber>;
        retrieval: z.ZodOptional<z.ZodNumber>;
        context_assembly: z.ZodOptional<z.ZodNumber>;
        output_parsing: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>;
    items: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"provider" | "model_endpoint" | "prompt_file" | "prompt_text" | "system_prompt" | "tool_schema" | "retrieval" | "context_assembly" | "output_parsing">;
        id: z.ZodString;
        verb: z.ZodEnum<{
            added: "added";
            removed: "removed";
            modified: "modified";
            renamed: "renamed";
        }>;
        basis: z.ZodEnum<{
            path_rule: "path_rule";
            sdk_call: "sdk_call";
            key_name: "key_name";
            model_table: "model_table";
            catalog_host: "catalog_host";
        }>;
        path: z.ZodString;
        oldPath: z.ZodOptional<z.ZodString>;
        pathFingerprint: z.ZodOptional<z.ZodString>;
        oldPathFingerprint: z.ZodOptional<z.ZodString>;
        family: z.ZodNullable<z.ZodEnum<{
            bedrock: "bedrock";
            cohere: "cohere";
            gemini: "gemini";
            openai_compatible: "openai_compatible";
            anthropic_messages: "anthropic_messages";
            vertex: "vertex";
        }>>;
        line: z.ZodNullable<z.ZodNumber>;
        fingerprintBefore: z.ZodNullable<z.ZodString>;
        fingerprintAfter: z.ZodNullable<z.ZodString>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"provider" | "model_endpoint" | "prompt_file" | "prompt_text" | "system_prompt" | "tool_schema" | "retrieval" | "context_assembly" | "output_parsing">;
        id: z.ZodString;
        verb: z.ZodEnum<{
            added: "added";
            removed: "removed";
            modified: "modified";
            renamed: "renamed";
        }>;
        basis: z.ZodEnum<{
            path_rule: "path_rule";
            sdk_call: "sdk_call";
            key_name: "key_name";
            model_table: "model_table";
            catalog_host: "catalog_host";
        }>;
        path: z.ZodString;
        oldPath: z.ZodOptional<z.ZodString>;
        pathFingerprint: z.ZodOptional<z.ZodString>;
        oldPathFingerprint: z.ZodOptional<z.ZodString>;
        family: z.ZodNullable<z.ZodEnum<{
            bedrock: "bedrock";
            cohere: "cohere";
            gemini: "gemini";
            openai_compatible: "openai_compatible";
            anthropic_messages: "anthropic_messages";
            vertex: "vertex";
        }>>;
        line: z.ZodNullable<z.ZodNumber>;
        fingerprintBefore: z.ZodNullable<z.ZodString>;
        fingerprintAfter: z.ZodNullable<z.ZodString>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"provider" | "model_endpoint" | "prompt_file" | "prompt_text" | "system_prompt" | "tool_schema" | "retrieval" | "context_assembly" | "output_parsing">;
        id: z.ZodString;
        verb: z.ZodEnum<{
            added: "added";
            removed: "removed";
            modified: "modified";
            renamed: "renamed";
        }>;
        basis: z.ZodEnum<{
            path_rule: "path_rule";
            sdk_call: "sdk_call";
            key_name: "key_name";
            model_table: "model_table";
            catalog_host: "catalog_host";
        }>;
        path: z.ZodString;
        oldPath: z.ZodOptional<z.ZodString>;
        pathFingerprint: z.ZodOptional<z.ZodString>;
        oldPathFingerprint: z.ZodOptional<z.ZodString>;
        family: z.ZodNullable<z.ZodEnum<{
            bedrock: "bedrock";
            cohere: "cohere";
            gemini: "gemini";
            openai_compatible: "openai_compatible";
            anthropic_messages: "anthropic_messages";
            vertex: "vertex";
        }>>;
        line: z.ZodNullable<z.ZodNumber>;
        fingerprintBefore: z.ZodNullable<z.ZodString>;
        fingerprintAfter: z.ZodNullable<z.ZodString>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"provider" | "model_endpoint" | "prompt_file" | "prompt_text" | "system_prompt" | "tool_schema" | "retrieval" | "context_assembly" | "output_parsing">;
        id: z.ZodString;
        verb: z.ZodEnum<{
            added: "added";
            removed: "removed";
            modified: "modified";
            renamed: "renamed";
        }>;
        basis: z.ZodEnum<{
            path_rule: "path_rule";
            sdk_call: "sdk_call";
            key_name: "key_name";
            model_table: "model_table";
            catalog_host: "catalog_host";
        }>;
        path: z.ZodString;
        oldPath: z.ZodOptional<z.ZodString>;
        pathFingerprint: z.ZodOptional<z.ZodString>;
        oldPathFingerprint: z.ZodOptional<z.ZodString>;
        family: z.ZodNullable<z.ZodEnum<{
            bedrock: "bedrock";
            cohere: "cohere";
            gemini: "gemini";
            openai_compatible: "openai_compatible";
            anthropic_messages: "anthropic_messages";
            vertex: "vertex";
        }>>;
        line: z.ZodNullable<z.ZodNumber>;
        fingerprintBefore: z.ZodNullable<z.ZodString>;
        fingerprintAfter: z.ZodNullable<z.ZodString>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"provider" | "model_endpoint" | "prompt_file" | "prompt_text" | "system_prompt" | "tool_schema" | "retrieval" | "context_assembly" | "output_parsing">;
        id: z.ZodString;
        verb: z.ZodEnum<{
            added: "added";
            removed: "removed";
            modified: "modified";
            renamed: "renamed";
        }>;
        basis: z.ZodEnum<{
            path_rule: "path_rule";
            sdk_call: "sdk_call";
            key_name: "key_name";
            model_table: "model_table";
            catalog_host: "catalog_host";
        }>;
        path: z.ZodString;
        oldPath: z.ZodOptional<z.ZodString>;
        pathFingerprint: z.ZodOptional<z.ZodString>;
        oldPathFingerprint: z.ZodOptional<z.ZodString>;
        family: z.ZodNullable<z.ZodEnum<{
            bedrock: "bedrock";
            cohere: "cohere";
            gemini: "gemini";
            openai_compatible: "openai_compatible";
            anthropic_messages: "anthropic_messages";
            vertex: "vertex";
        }>>;
        line: z.ZodNullable<z.ZodNumber>;
        fingerprintBefore: z.ZodNullable<z.ZodString>;
        fingerprintAfter: z.ZodNullable<z.ZodString>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"provider" | "model_endpoint" | "prompt_file" | "prompt_text" | "system_prompt" | "tool_schema" | "retrieval" | "context_assembly" | "output_parsing">;
        id: z.ZodString;
        verb: z.ZodEnum<{
            added: "added";
            removed: "removed";
            modified: "modified";
            renamed: "renamed";
        }>;
        basis: z.ZodEnum<{
            path_rule: "path_rule";
            sdk_call: "sdk_call";
            key_name: "key_name";
            model_table: "model_table";
            catalog_host: "catalog_host";
        }>;
        path: z.ZodString;
        oldPath: z.ZodOptional<z.ZodString>;
        pathFingerprint: z.ZodOptional<z.ZodString>;
        oldPathFingerprint: z.ZodOptional<z.ZodString>;
        family: z.ZodNullable<z.ZodEnum<{
            bedrock: "bedrock";
            cohere: "cohere";
            gemini: "gemini";
            openai_compatible: "openai_compatible";
            anthropic_messages: "anthropic_messages";
            vertex: "vertex";
        }>>;
        line: z.ZodNullable<z.ZodNumber>;
        fingerprintBefore: z.ZodNullable<z.ZodString>;
        fingerprintAfter: z.ZodNullable<z.ZodString>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"provider" | "model_endpoint" | "prompt_file" | "prompt_text" | "system_prompt" | "tool_schema" | "retrieval" | "context_assembly" | "output_parsing">;
        id: z.ZodString;
        verb: z.ZodEnum<{
            added: "added";
            removed: "removed";
            modified: "modified";
            renamed: "renamed";
        }>;
        basis: z.ZodEnum<{
            path_rule: "path_rule";
            sdk_call: "sdk_call";
            key_name: "key_name";
            model_table: "model_table";
            catalog_host: "catalog_host";
        }>;
        path: z.ZodString;
        oldPath: z.ZodOptional<z.ZodString>;
        pathFingerprint: z.ZodOptional<z.ZodString>;
        oldPathFingerprint: z.ZodOptional<z.ZodString>;
        family: z.ZodNullable<z.ZodEnum<{
            bedrock: "bedrock";
            cohere: "cohere";
            gemini: "gemini";
            openai_compatible: "openai_compatible";
            anthropic_messages: "anthropic_messages";
            vertex: "vertex";
        }>>;
        line: z.ZodNullable<z.ZodNumber>;
        fingerprintBefore: z.ZodNullable<z.ZodString>;
        fingerprintAfter: z.ZodNullable<z.ZodString>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"provider" | "model_endpoint" | "prompt_file" | "prompt_text" | "system_prompt" | "tool_schema" | "retrieval" | "context_assembly" | "output_parsing">;
        id: z.ZodString;
        verb: z.ZodEnum<{
            added: "added";
            removed: "removed";
            modified: "modified";
            renamed: "renamed";
        }>;
        basis: z.ZodEnum<{
            path_rule: "path_rule";
            sdk_call: "sdk_call";
            key_name: "key_name";
            model_table: "model_table";
            catalog_host: "catalog_host";
        }>;
        path: z.ZodString;
        oldPath: z.ZodOptional<z.ZodString>;
        pathFingerprint: z.ZodOptional<z.ZodString>;
        oldPathFingerprint: z.ZodOptional<z.ZodString>;
        family: z.ZodNullable<z.ZodEnum<{
            bedrock: "bedrock";
            cohere: "cohere";
            gemini: "gemini";
            openai_compatible: "openai_compatible";
            anthropic_messages: "anthropic_messages";
            vertex: "vertex";
        }>>;
        line: z.ZodNullable<z.ZodNumber>;
        fingerprintBefore: z.ZodNullable<z.ZodString>;
        fingerprintAfter: z.ZodNullable<z.ZodString>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"provider" | "model_endpoint" | "prompt_file" | "prompt_text" | "system_prompt" | "tool_schema" | "retrieval" | "context_assembly" | "output_parsing">;
        id: z.ZodString;
        verb: z.ZodEnum<{
            added: "added";
            removed: "removed";
            modified: "modified";
            renamed: "renamed";
        }>;
        basis: z.ZodEnum<{
            path_rule: "path_rule";
            sdk_call: "sdk_call";
            key_name: "key_name";
            model_table: "model_table";
            catalog_host: "catalog_host";
        }>;
        path: z.ZodString;
        oldPath: z.ZodOptional<z.ZodString>;
        pathFingerprint: z.ZodOptional<z.ZodString>;
        oldPathFingerprint: z.ZodOptional<z.ZodString>;
        family: z.ZodNullable<z.ZodEnum<{
            bedrock: "bedrock";
            cohere: "cohere";
            gemini: "gemini";
            openai_compatible: "openai_compatible";
            anthropic_messages: "anthropic_messages";
            vertex: "vertex";
        }>>;
        line: z.ZodNullable<z.ZodNumber>;
        fingerprintBefore: z.ZodNullable<z.ZodString>;
        fingerprintAfter: z.ZodNullable<z.ZodString>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"model_name">;
        before: z.ZodOptional<z.ZodString>;
        after: z.ZodOptional<z.ZodString>;
        id: z.ZodString;
        verb: z.ZodEnum<{
            added: "added";
            removed: "removed";
            modified: "modified";
            renamed: "renamed";
        }>;
        basis: z.ZodEnum<{
            path_rule: "path_rule";
            sdk_call: "sdk_call";
            key_name: "key_name";
            model_table: "model_table";
            catalog_host: "catalog_host";
        }>;
        path: z.ZodString;
        oldPath: z.ZodOptional<z.ZodString>;
        pathFingerprint: z.ZodOptional<z.ZodString>;
        oldPathFingerprint: z.ZodOptional<z.ZodString>;
        family: z.ZodNullable<z.ZodEnum<{
            bedrock: "bedrock";
            cohere: "cohere";
            gemini: "gemini";
            openai_compatible: "openai_compatible";
            anthropic_messages: "anthropic_messages";
            vertex: "vertex";
        }>>;
        line: z.ZodNullable<z.ZodNumber>;
        fingerprintBefore: z.ZodNullable<z.ZodString>;
        fingerprintAfter: z.ZodNullable<z.ZodString>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"model_setting">;
        settingKey: z.ZodEnum<{
            seed: "seed";
            max_tokens: "max_tokens";
            temperature: "temperature";
            top_p: "top_p";
            top_k: "top_k";
            stop_sequences: "stop_sequences";
            frequency_penalty: "frequency_penalty";
            presence_penalty: "presence_penalty";
            response_format: "response_format";
            reasoning_effort: "reasoning_effort";
            thinking_budget: "thinking_budget";
            tool_choice: "tool_choice";
        }>;
        before: z.ZodOptional<z.ZodUnion<readonly [z.ZodNumber, z.ZodEnum<{
            any: "any";
            minimal: "minimal";
            low: "low";
            medium: "medium";
            high: "high";
            none: "none";
            text: "text";
            required: "required";
            auto: "auto";
            max: "max";
            enabled: "enabled";
            disabled: "disabled";
            json_object: "json_object";
            json_schema: "json_schema";
        }>]>>;
        after: z.ZodOptional<z.ZodUnion<readonly [z.ZodNumber, z.ZodEnum<{
            any: "any";
            minimal: "minimal";
            low: "low";
            medium: "medium";
            high: "high";
            none: "none";
            text: "text";
            required: "required";
            auto: "auto";
            max: "max";
            enabled: "enabled";
            disabled: "disabled";
            json_object: "json_object";
            json_schema: "json_schema";
        }>]>>;
        id: z.ZodString;
        verb: z.ZodEnum<{
            added: "added";
            removed: "removed";
            modified: "modified";
            renamed: "renamed";
        }>;
        basis: z.ZodEnum<{
            path_rule: "path_rule";
            sdk_call: "sdk_call";
            key_name: "key_name";
            model_table: "model_table";
            catalog_host: "catalog_host";
        }>;
        path: z.ZodString;
        oldPath: z.ZodOptional<z.ZodString>;
        pathFingerprint: z.ZodOptional<z.ZodString>;
        oldPathFingerprint: z.ZodOptional<z.ZodString>;
        family: z.ZodNullable<z.ZodEnum<{
            bedrock: "bedrock";
            cohere: "cohere";
            gemini: "gemini";
            openai_compatible: "openai_compatible";
            anthropic_messages: "anthropic_messages";
            vertex: "vertex";
        }>>;
        line: z.ZodNullable<z.ZodNumber>;
        fingerprintBefore: z.ZodNullable<z.ZodString>;
        fingerprintAfter: z.ZodNullable<z.ZodString>;
    }, z.core.$strict>], "kind">>;
    itemsTruncated: z.ZodBoolean;
    reportDigest: z.ZodString;
}, z.core.$strict>, z.ZodTransform<{
    counts: {
        provider: number;
        retrieval: number;
        context_assembly: number;
        output_parsing: number;
        prompt_file: number;
        prompt_text: number;
        system_prompt: number;
        model_name: number;
        model_setting: number;
        tool_schema: number;
        model_endpoint: number;
    };
    schemaVersion: 1 | 2;
    status: "changes" | "incomplete" | "none_found";
    coverage: "partial" | "complete" | "hunks_only";
    incompleteReasons: ("too_many_files" | "file_too_large" | "total_too_large" | "binary_file" | "unreadable_diff" | "diff_truncated" | "hunks_only" | "nonliteral_prompt" | "unclassified_ai")[];
    items: ({
        kind: "provider" | "model_endpoint" | "prompt_file" | "prompt_text" | "system_prompt" | "tool_schema" | "retrieval" | "context_assembly" | "output_parsing";
        id: string;
        verb: "added" | "removed" | "modified" | "renamed";
        basis: "path_rule" | "sdk_call" | "key_name" | "model_table" | "catalog_host";
        path: string;
        family: "bedrock" | "cohere" | "gemini" | "openai_compatible" | "anthropic_messages" | "vertex" | null;
        line: number | null;
        fingerprintBefore: string | null;
        fingerprintAfter: string | null;
        oldPath?: string | undefined;
        pathFingerprint?: string | undefined;
        oldPathFingerprint?: string | undefined;
    } | {
        kind: "model_name";
        id: string;
        verb: "added" | "removed" | "modified" | "renamed";
        basis: "path_rule" | "sdk_call" | "key_name" | "model_table" | "catalog_host";
        path: string;
        family: "bedrock" | "cohere" | "gemini" | "openai_compatible" | "anthropic_messages" | "vertex" | null;
        line: number | null;
        fingerprintBefore: string | null;
        fingerprintAfter: string | null;
        before?: string | undefined;
        after?: string | undefined;
        oldPath?: string | undefined;
        pathFingerprint?: string | undefined;
        oldPathFingerprint?: string | undefined;
    } | {
        kind: "model_setting";
        settingKey: "seed" | "max_tokens" | "temperature" | "top_p" | "top_k" | "stop_sequences" | "frequency_penalty" | "presence_penalty" | "response_format" | "reasoning_effort" | "thinking_budget" | "tool_choice";
        id: string;
        verb: "added" | "removed" | "modified" | "renamed";
        basis: "path_rule" | "sdk_call" | "key_name" | "model_table" | "catalog_host";
        path: string;
        family: "bedrock" | "cohere" | "gemini" | "openai_compatible" | "anthropic_messages" | "vertex" | null;
        line: number | null;
        fingerprintBefore: string | null;
        fingerprintAfter: string | null;
        before?: number | "any" | "minimal" | "low" | "medium" | "high" | "none" | "text" | "required" | "auto" | "max" | "enabled" | "disabled" | "json_object" | "json_schema" | undefined;
        after?: number | "any" | "minimal" | "low" | "medium" | "high" | "none" | "text" | "required" | "auto" | "max" | "enabled" | "disabled" | "json_object" | "json_schema" | undefined;
        oldPath?: string | undefined;
        pathFingerprint?: string | undefined;
        oldPathFingerprint?: string | undefined;
    })[];
    itemsTruncated: boolean;
    reportDigest: string;
}, {
    schemaVersion: 1 | 2;
    status: "changes" | "incomplete" | "none_found";
    coverage: "partial" | "complete" | "hunks_only";
    incompleteReasons: ("too_many_files" | "file_too_large" | "total_too_large" | "binary_file" | "unreadable_diff" | "diff_truncated" | "hunks_only" | "nonliteral_prompt" | "unclassified_ai")[];
    counts: {
        prompt_file: number;
        prompt_text: number;
        system_prompt: number;
        model_name: number;
        model_setting: number;
        tool_schema: number;
        model_endpoint: number;
        provider?: number | undefined;
        retrieval?: number | undefined;
        context_assembly?: number | undefined;
        output_parsing?: number | undefined;
    };
    items: ({
        kind: "provider" | "model_endpoint" | "prompt_file" | "prompt_text" | "system_prompt" | "tool_schema" | "retrieval" | "context_assembly" | "output_parsing";
        id: string;
        verb: "added" | "removed" | "modified" | "renamed";
        basis: "path_rule" | "sdk_call" | "key_name" | "model_table" | "catalog_host";
        path: string;
        family: "bedrock" | "cohere" | "gemini" | "openai_compatible" | "anthropic_messages" | "vertex" | null;
        line: number | null;
        fingerprintBefore: string | null;
        fingerprintAfter: string | null;
        oldPath?: string | undefined;
        pathFingerprint?: string | undefined;
        oldPathFingerprint?: string | undefined;
    } | {
        kind: "model_name";
        id: string;
        verb: "added" | "removed" | "modified" | "renamed";
        basis: "path_rule" | "sdk_call" | "key_name" | "model_table" | "catalog_host";
        path: string;
        family: "bedrock" | "cohere" | "gemini" | "openai_compatible" | "anthropic_messages" | "vertex" | null;
        line: number | null;
        fingerprintBefore: string | null;
        fingerprintAfter: string | null;
        before?: string | undefined;
        after?: string | undefined;
        oldPath?: string | undefined;
        pathFingerprint?: string | undefined;
        oldPathFingerprint?: string | undefined;
    } | {
        kind: "model_setting";
        settingKey: "seed" | "max_tokens" | "temperature" | "top_p" | "top_k" | "stop_sequences" | "frequency_penalty" | "presence_penalty" | "response_format" | "reasoning_effort" | "thinking_budget" | "tool_choice";
        id: string;
        verb: "added" | "removed" | "modified" | "renamed";
        basis: "path_rule" | "sdk_call" | "key_name" | "model_table" | "catalog_host";
        path: string;
        family: "bedrock" | "cohere" | "gemini" | "openai_compatible" | "anthropic_messages" | "vertex" | null;
        line: number | null;
        fingerprintBefore: string | null;
        fingerprintAfter: string | null;
        before?: number | "any" | "minimal" | "low" | "medium" | "high" | "none" | "text" | "required" | "auto" | "max" | "enabled" | "disabled" | "json_object" | "json_schema" | undefined;
        after?: number | "any" | "minimal" | "low" | "medium" | "high" | "none" | "text" | "required" | "auto" | "max" | "enabled" | "disabled" | "json_object" | "json_schema" | undefined;
        oldPath?: string | undefined;
        pathFingerprint?: string | undefined;
        oldPathFingerprint?: string | undefined;
    })[];
    itemsTruncated: boolean;
    reportDigest: string;
}>>;
export type PromptChangeReport = z.infer<typeof PromptChangeReportSchema>;
export interface PromptChangeDecision {
    needed: boolean;
    reason: "incomplete" | "changes" | "none_found";
}
export declare function promptChangesNeedEval(report: PromptChangeReport): PromptChangeDecision;
export declare function promptChangesNeedSideBySide(report: PromptChangeReport): PromptChangeDecision;
