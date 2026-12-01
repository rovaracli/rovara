import { type Dynamo, type Key } from "./dynamo.js";
export interface BackfillInput {
    db: Dynamo;
    companyTable: string;
    productTable: string;
    issuer: string;
    companies: readonly string[];
}
interface Candidate {
    companyId: string;
    source: "anthropic_key";
    documents: Array<{
        key: Key;
        version: number;
    }>;
}
export interface BackfillPlan {
    issuer: string;
    companyTable: string;
    productTable: string;
    candidates: Candidate[];
}
/** Full read-only preview. A failed read/parse aborts before the caller can apply any of the plan. */
export declare function planAgentOwnKeyBackfill(input: BackfillInput): Promise<BackfillPlan>;
/** Apply exactly the preview's missing choices. Concurrent choice/connection changes lose the condition, never overwrite. */
export declare function applyAgentOwnKeyBackfill(input: BackfillInput, plan: BackfillPlan): Promise<{
    written: number;
    conflicted: number;
}>;
export {};
