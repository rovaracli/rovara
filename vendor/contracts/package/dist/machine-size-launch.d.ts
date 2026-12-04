export interface MachineLaunch {
    readonly instanceType: string;
}
export declare const MACHINE_LAUNCH_TYPES: Readonly<Record<string, MachineLaunch>>;
/** Every type a worker may launch as: the IAM allow-list of the provisioner's RunInstances. */
export declare const MACHINE_LAUNCH_INSTANCE_TYPES: readonly string[];
/** The public Amazon Linux 2023 x86_64 AMI parameter: the launch template's own (infra EC2_WORKER_AMI_PARAMETER), what every worker boots from until a qualified AMI is pinned. */
export declare const MACHINE_LAUNCH_AMI_PARAMETER = "/aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-x86_64";
/** The machine a stored row id launches as. The id is untrusted (a stored value): anything but a listed row is none, never guessed. */
export declare function machineLaunchOf(rowId: unknown): MachineLaunch | undefined;
