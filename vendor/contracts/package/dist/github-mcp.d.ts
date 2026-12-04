import { z } from "zod";
export declare const McpToolNameSchema: z.ZodString;
export declare const ToolApprovalSchema: z.ZodObject<{
    name: z.ZodString;
    access: z.ZodEnum<{
        read: "read";
        write: "write";
    }>;
    allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
    argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
    description: z.ZodOptional<z.ZodString>;
    examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
}, z.core.$strict>;
export declare const ToolApprovalListSchema: z.ZodArray<z.ZodObject<{
    name: z.ZodString;
    access: z.ZodEnum<{
        read: "read";
        write: "write";
    }>;
    allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
    argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
    description: z.ZodOptional<z.ZodString>;
    examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
}, z.core.$strict>>;
export declare const GitHubMcpPolicySchema: z.ZodObject<{
    tools: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        access: z.ZodEnum<{
            read: "read";
            write: "write";
        }>;
        allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
        argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
        description: z.ZodOptional<z.ZodString>;
        examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export declare const GitHubMcpToolSchema: z.ZodObject<{
    name: z.ZodString;
    repository: z.ZodString;
    description: z.ZodString;
    inputSchema: z.ZodRecord<z.ZodString, z.ZodUnknown>;
    schemaHash: z.ZodString;
    access: z.ZodEnum<{
        read: "read";
        write: "write";
    }>;
}, z.core.$strict>;
export declare const GitHubMcpCatalogSchema: z.ZodObject<{
    tools: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        repository: z.ZodString;
        description: z.ZodString;
        inputSchema: z.ZodRecord<z.ZodString, z.ZodUnknown>;
        schemaHash: z.ZodString;
        access: z.ZodEnum<{
            read: "read";
            write: "write";
        }>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export declare const GitHubMcpRequestSchema: z.ZodObject<{
    requestId: z.ZodUUID;
    repository: z.ZodString;
    tool: z.ZodString;
    schemaHash: z.ZodString;
    arguments: z.ZodRecord<z.ZodString, z.ZodUnknown>;
}, z.core.$strict>;
export declare const GitHubMcpResultSchema: z.ZodObject<{
    requestId: z.ZodUUID;
    status: z.ZodEnum<{
        SUCCEEDED: "SUCCEEDED";
        FAILED: "FAILED";
        UNKNOWN: "UNKNOWN";
        IN_PROGRESS: "IN_PROGRESS";
    }>;
    text: z.ZodString;
    truncated: z.ZodBoolean;
    replayed: z.ZodBoolean;
}, z.core.$strict>;
export type ToolApproval = z.infer<typeof ToolApprovalSchema>;
export type GitHubMcpPolicy = z.infer<typeof GitHubMcpPolicySchema>;
export type GitHubMcpTool = z.infer<typeof GitHubMcpToolSchema>;
export type GitHubMcpRequest = z.infer<typeof GitHubMcpRequestSchema>;
export type GitHubMcpResult = z.infer<typeof GitHubMcpResultSchema>;
