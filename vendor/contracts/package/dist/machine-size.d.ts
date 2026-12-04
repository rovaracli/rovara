export declare const MACHINE_MEMORY_HEADROOM = 1.5;
/** Bounds for measured facts, not machine capacity or the existing round budget. */
export declare const MAX_PEAK_MEMORY_MIB = 1048576;
export declare const MAX_SUITE_MS: number;
/** Every Rovara machine is x86 (Intel m6i), so a size is its vCPUs and memory alone. */
export interface MachineSizeRow {
    readonly id: string;
    readonly vcpu: number;
    readonly memoryGiB: number;
}
export declare const MACHINE_SIZE_ROWS: readonly MachineSizeRow[];
export declare function validPeakMemory(value: unknown): value is number;
