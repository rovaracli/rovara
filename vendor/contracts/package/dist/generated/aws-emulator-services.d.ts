export declare const AWS_EMULATOR_ENGINE_NAME = "aws-emulator";
export declare const AWS_EMULATOR_ENGINE_VERSION = "1.0.385";
export declare const AWS_EMULATOR_ENGINE = "aws-emulator@1.0.385";
export declare const AWS_EMULATOR_ENGINE_COMMIT = "813af480bf7f16d5418b64e4f5644a74a7da11c5";
export declare const AWS_EMULATOR_SCORES_SHA256 = "a649229bfe7aca781585acb7421dac62c31a580a236d214686385674c904e529";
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
