/**
 * F1 lane L0: the runtime check of a settings row, `defineRow` (the one way a row is written) and the cross-row rules (`settingRowProblems`).
 *
 * A row with no named reader is refused (rule 1 of the row type). The cross-row rules are what make "a second row cannot reuse a key, a packed code or a stack parameter" a test
 * failure and not a review comment: tests/contract/settings-rows.test.ts runs `settingRowProblems` over every rows file.
 */
import { z } from "zod";
import type { SettingRow } from "./types.js";
export declare const SettingRowSchema: z.ZodObject<{
    key: z.ZodString;
    levels: z.ZodArray<z.ZodObject<{
        level: z.ZodEnum<{
            project: "project";
            company: "company";
            person: "person";
            install: "install";
            "repo-file": "repo-file";
        }>;
        owner: z.ZodEnum<{
            code: "code";
            cloud: "cloud";
        }>;
    }, z.core.$strict>>;
    type: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"bool">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"choice">;
        values: z.ZodArray<z.ZodString>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"int">;
        min: z.ZodOptional<z.ZodNumber>;
        max: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"usd">;
        min: z.ZodOptional<z.ZodNumber>;
        max: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"minutes">;
        min: z.ZodOptional<z.ZodNumber>;
        max: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"text">;
        max: z.ZodOptional<z.ZodNumber>;
        pattern: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"list">;
        item: z.ZodEnum<{
            int: "int";
            text: "text";
        }>;
        max: z.ZodNumber;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"host">;
    }, z.core.$strict>], "kind">;
    default: z.ZodString;
    unit: z.ZodOptional<z.ZodEnum<{
        minutes: "minutes";
        count: "count";
        usd: "usd";
    }>>;
    loosens: z.ZodOptional<z.ZodEnum<{
        off: "off";
        on: "on";
        higher: "higher";
        lower: "lower";
    }>>;
    who: z.ZodEnum<{
        person: "person";
        "install-operator": "install-operator";
        "company-admin": "company-admin";
        "project-admin": "project-admin";
    }>;
    surfaces: z.ZodArray<z.ZodEnum<{
        slack: "slack";
        web: "web";
        "cli-config-set": "cli-config-set";
        "config-file": "config-file";
        "stack-parameter": "stack-parameter";
    }>>;
    reader: z.ZodEnum<{
        gateway: "gateway";
        web: "web";
        cli: "cli";
        broker: "broker";
        dispatcher: "dispatcher";
        worker: "worker";
        "cloud-server": "cloud-server";
        stack: "stack";
    }>;
    store: z.ZodEnum<{
        "stack-parameter": "stack-parameter";
        "ssm-settings": "ssm-settings";
        "control-plane-setting": "control-plane-setting";
    }>;
    failClosed: z.ZodBoolean;
    words: z.ZodString;
    audit: z.ZodBoolean;
    request: z.ZodOptional<z.ZodObject<{
        ref: z.ZodString;
        reason: z.ZodString;
    }, z.core.$strict>>;
    install: z.ZodOptional<z.ZodObject<{
        part: z.ZodEnum<{
            access: "access";
            foundation: "foundation";
            identity: "identity";
            "control-plane": "control-plane";
            gateway: "gateway";
            runtime: "runtime";
            slack: "slack";
        }>;
        parameter: z.ZodOptional<z.ZodString>;
        also: z.ZodOptional<z.ZodArray<z.ZodObject<{
            part: z.ZodEnum<{
                access: "access";
                foundation: "foundation";
                identity: "identity";
                "control-plane": "control-plane";
                gateway: "gateway";
                runtime: "runtime";
                slack: "slack";
            }>;
            parameter: z.ZodString;
        }, z.core.$strict>>>;
        class: z.ZodEnum<{
            answer: "answer";
            internal: "internal";
            operator: "operator";
        }>;
        declaredIn: z.ZodEnum<{
            named: "named";
            both: "both";
            legacy: "legacy";
            neither: "neither";
        }>;
        kept: z.ZodOptional<z.ZodNumber>;
        packed: z.ZodOptional<z.ZodObject<{
            key: z.ZodString;
            code: z.ZodString;
            variable: z.ZodString;
            order: z.ZodNumber;
            httpsOrigin: z.ZodOptional<z.ZodLiteral<true>>;
            switchFlag: z.ZodOptional<z.ZodLiteral<true>>;
        }, z.core.$strict>>;
        carriedBy: z.ZodArray<z.ZodEnum<{
            none: "none";
            answers: "answers";
            "operator-kept": "operator-kept";
            "ssm-sign-in": "ssm-sign-in";
            "settings-models": "settings-models";
            "deployed-stack": "deployed-stack";
            "control-plane-outputs": "control-plane-outputs";
            "stack-outputs": "stack-outputs";
        }>>;
        secret: z.ZodOptional<z.ZodLiteral<true>>;
    }, z.core.$strict>>;
    configKey: z.ZodOptional<z.ZodObject<{
        key: z.ZodString;
        description: z.ZodString;
        order: z.ZodNumber;
        target: z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"stack-parameter">;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"settings">;
            field: z.ZodLiteral<"alertAddress">;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"control-plane-setting">;
            field: z.ZodEnum<{
                perPerson: "perPerson";
                perOrganization: "perOrganization";
            }>;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"chatgpt-setting">;
            field: z.ZodEnum<{
                enabled: "enabled";
                preferredModel: "preferredModel";
            }>;
        }, z.core.$strict>], "kind">;
        validator: z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"oneOf">;
            values: z.ZodArray<z.ZodString>;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"wholeNumber">;
            min: z.ZodNumber;
            max: z.ZodNumber;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"modelId">;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"e2eAgentModel">;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"fallbackModel">;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"email">;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"chatgptModelId">;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"coreModelGatewayUrl">;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"coreAgentModel">;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"coreAnswersModel">;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"coreLearningModel">;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"savedEnvSwitch">;
        }, z.core.$strict>], "kind">;
        defaultValue: z.ZodOptional<z.ZodString>;
        e2eAgentModel: z.ZodOptional<z.ZodLiteral<true>>;
        fallbackModel: z.ZodOptional<z.ZodLiteral<true>>;
        corePairedWith: z.ZodOptional<z.ZodString>;
        gatewayOffered: z.ZodOptional<z.ZodLiteral<true>>;
        shown: z.ZodOptional<z.ZodEnum<{
            coreModelGatewayUrl: "coreModelGatewayUrl";
            savedEnvSwitch: "savedEnvSwitch";
        }>>;
        model: z.ZodOptional<z.ZodEnum<{
            worker: "worker";
            orchestrator: "orchestrator";
            classifier: "classifier";
        }>>;
        docs: z.ZodObject<{
            order: z.ZodNumber;
            where: z.ZodString;
            default: z.ZodString;
            notes: z.ZodString;
        }, z.core.$strict>;
    }, z.core.$strict>>;
    rollout: z.ZodOptional<z.ZodObject<{
        dueBy: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
/** The one way a row is written: checked against the schema, returned unchanged (its literal type is kept). */
export declare function defineRow<const R extends SettingRow>(row: R): R;
/**
 * Packed codes Code must never use: a code Cloud's own table gives a different meaning (a code means one thing in both repositories), and a code a retired setting used (an older
 * packed value or a rollback may still carry it, so it never means anything else).
 */
export declare const RESERVED_PACKED_CODES: Readonly<Record<string, string>>;
/** Every stack parameter a row sets: its primary one and the `also` copies. */
export declare function rowStackParameters(row: SettingRow): Array<{
    part: string;
    parameter: string;
}>;
/** Cross-row problems, as sentences: a repeated key, stack parameter, packed code or key, or a repeated position in an ordered list. Empty means the rows are consistent. */
export declare function settingRowProblems(rows: readonly SettingRow[]): string[];
