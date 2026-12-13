export declare const AWS_EMULATOR_ENGINE_NAME = "aws-emulator";
export declare const AWS_EMULATOR_ENGINE_VERSION = "1.0.1222";
export declare const AWS_EMULATOR_ENGINE = "aws-emulator@1.0.1222";
export declare const AWS_EMULATOR_ENGINE_COMMIT = "10e310aa5ba454e41771a7a6d063abbe7e1567f6";
export declare const AWS_EMULATOR_SCORES_SHA256 = "03ac239e714103b27e8c1aa371822655c9a56078969b9aba0aa76bb65f6402d9";
export interface AwsEmulatorServiceRow {
    readonly key: string;
    readonly smithyId: string;
    readonly sdkId: string;
    readonly envKey: string;
    readonly signingName: string | null;
    readonly endpointPrefix: string | null;
    readonly cfnName: string | null;
    readonly protocols: readonly string[];
    readonly targetPrefix: string | null;
    readonly queryVersion: string | null;
    readonly jsPackage: string;
    readonly goPackage: string;
    readonly javaPackage: string;
    readonly boto3Name: string;
    readonly opCount: number;
    readonly notImplementedCount: number;
    readonly unwiredCount: number;
    readonly behavioralScore: number | null;
    readonly behavioralUnits: number;
    readonly behavioralOwnScore: number | null;
    readonly behavioralOwnUnits: number;
    readonly wireScore: number | null;
    readonly wireUnits: number;
    readonly legacyKeys: readonly string[];
}
export declare const AWS_EMULATOR_SERVICES: readonly AwsEmulatorServiceRow[];
/** Signing names that more than one service uses: a request signed for one of these cannot be told apart by its credential scope alone. */
export declare const AWS_EMULATOR_SHARED_SIGNING_NAMES: Readonly<Record<string, readonly string[]>>;
