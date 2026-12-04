/** TaskMoneyV1: contracts/shared/task-money.v1.json is canonical in Code and Cloud. */
export type MoneyField<T> = {
    state: "available";
    value: T;
} | {
    state: "unavailable";
    reason: "not_measured" | "missing_price" | "unreadable" | "restricted" | "legacy_data" | "not_applicable";
};
export type MoneyPayer = {
    kind: "member" | "project" | "agent" | "chain";
    id: string;
    name: string;
} | {
    kind: "mixed";
    name: string;
};
export type MoneyLimitScope = "engine_task" | "project_task" | "engine_day" | "gateway_task" | "project_month" | "person_month" | "company_month" | "purpose_month";
export interface TaskMoneyV1 {
    version: 1;
    taskId: string;
    currency: "USD";
    revision: number;
    asOf: string;
    state: "current" | "partial" | "unavailable";
    spentMicros: MoneyField<number>;
    finalMicros: MoneyField<number>;
    estimatedMicros: MoneyField<number>;
    heldMicros: MoneyField<number>;
    unpricedCalls: MoneyField<number>;
    awaitingUsageCalls: MoneyField<number>;
    awaitingUsageMicros: MoneyField<number>;
    payer: MoneyField<MoneyPayer>;
    allocations: Array<{
        payer: MoneyField<MoneyPayer>;
        usageValueMicros: MoneyField<number>;
        rovaraChargeMicros: MoneyField<number>;
        billing: "customer" | "exempt" | "external_provider" | "unavailable";
    }>;
    coverage: {
        expectedCalls: MoneyField<number>;
        finalCalls: number;
        estimatedCalls: number;
        awaitingUsageCalls: number;
        incompatibleCurrencyCalls: number;
    };
    stop: {
        taskMaximumMicros: MoneyField<number>;
        nextCallAvailableMicros: MoneyField<number>;
        limits: Array<{
            scope: MoneyLimitScope;
            maximumMicros: MoneyField<number>;
            availableMicros: MoneyField<number>;
            heldMicros: MoneyField<number>;
            resetAt: MoneyField<string>;
        }>;
        coverage: "complete" | "partial";
        bindingScope: MoneyField<MoneyLimitScope | null>;
    };
    terminal: boolean;
    finality: "final" | "provisional" | "unavailable";
}
export declare const taskMoneyValue: <T>(f: MoneyField<T>) => T | undefined;
/** Strict even inside forward-compatible envelopes: unknown money cannot become exact money. */
export declare function parseTaskMoneyV1(raw: unknown): TaskMoneyV1 | undefined;
/** Financial revision wins independently of workflow timestamps. Absence stays unavailable. */
export declare function mergeTaskMoney(previous: TaskMoneyV1 | undefined, next: TaskMoneyV1 | undefined): TaskMoneyV1 | undefined;
/** One formatter for task lists, sessions and receipts. Unknown spend never becomes zero. */
export declare function taskMoneyWords(money: TaskMoneyV1 | undefined): string;
