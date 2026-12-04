export declare const WORKER_SANDBOX_EGRESS_VALUES: readonly ["bridge", "gateway"];
export type WorkerSandboxEgress = (typeof WORKER_SANDBOX_EGRESS_VALUES)[number];
export declare const WORKER_SANDBOX_EGRESS_DEFAULT: WorkerSandboxEgress;
/** The control-plane stack parameter. */
export declare const WORKER_SANDBOX_EGRESS_PARAMETER = "WorkerSandboxEgress";
/** The Lambda variable the session steps read the setting from. */
export declare const WORKER_SANDBOX_EGRESS_SETTING_VARIABLE = "ROVARA_WORKER_SANDBOX_EGRESS";
/** The boot configuration variable (boot.sh): exactly `gateway`, absent otherwise. */
export declare const WORKER_SANDBOX_EGRESS_BOOT_VARIABLE = "AGENTX_SANDBOX_EGRESS";
/** Whether this install's workers wall their sandboxes behind the gateway: only exactly `gateway`. Unset, `bridge` and anything else (a typo) is the old behaviour, which the operator can see and fix. */
export declare function workerSandboxEgressGateway(env: Record<string, string | undefined>): boolean;
