import { z } from "zod";
/** The most a limit may be: $1,000,000 in micro-dollars (the gateway's own ceiling). */
export declare const COMPANY_LIMIT_MAX_MICROS = 1000000000000;
/** What a limit is about. `each_task` is every task of the company; a `project` or `person` limit with an id is that one's own and replaces the all-projects / all-people one. */
export declare const COMPANY_LIMIT_SCOPES: readonly ["company", "project", "person", "each_task"];
export declare const COMPANY_LIMIT_PERIODS: readonly ["month", "task"];
/** The most own limits (a project's or a person's) a company keeps of each kind. */
export declare const COMPANY_LIMIT_OVERRIDES_MAX = 200;
/** The most rows one save may change together. */
export declare const COMPANY_LIMITS_SAVE_MAX = 20;
/** The id formats a limit's target may have: a project's name, a person's 64-digit id. */
export declare const COMPANY_LIMIT_PROJECT_ID: RegExp;
export declare const COMPANY_LIMIT_PERSON_ID: RegExp;
export type CompanyLimitScope = (typeof COMPANY_LIMIT_SCOPES)[number];
export type CompanyLimitPeriod = (typeof COMPANY_LIMIT_PERIODS)[number];
/** Whether a scope, its optional id and a period name a limit that exists: company and each-task limits have no id; a project's or person's id, when given, has that kind's format. */
export declare function companyLimitTargetValid(scope: CompanyLimitScope, period: CompanyLimitPeriod, id: string | undefined): boolean;
/** One limit as a client reads it. `amountMicros` is null for a removed limit (its `version` is the one a next save expects). */
export declare const CompanyLimitRowSchema: z.ZodObject<{
    id: z.ZodString;
    scope: z.ZodObject<{
        kind: z.ZodEnum<{
            project: "project";
            company: "company";
            person: "person";
            each_task: "each_task";
        }>;
        id: z.ZodOptional<z.ZodString>;
    }, z.core.$loose>;
    period: z.ZodEnum<{
        month: "month";
        task: "task";
    }>;
    amountMicros: z.ZodNullable<z.ZodNumber>;
    version: z.ZodNumber;
    updatedAt: z.ZodString;
    updatedBy: z.ZodString;
}, z.core.$loose>;
export type CompanyLimitRow = z.infer<typeof CompanyLimitRowSchema>;
/** What `GET /v1/app/org/limits` answers. `unreadable` lists a stored limit that does not read (by its target): the company's calls are refused until it is fixed. */
export declare const CompanyLimitsViewSchema: z.ZodObject<{
    rows: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        scope: z.ZodObject<{
            kind: z.ZodEnum<{
                project: "project";
                company: "company";
                person: "person";
                each_task: "each_task";
            }>;
            id: z.ZodOptional<z.ZodString>;
        }, z.core.$loose>;
        period: z.ZodEnum<{
            month: "month";
            task: "task";
        }>;
        amountMicros: z.ZodNullable<z.ZodNumber>;
        version: z.ZodNumber;
        updatedAt: z.ZodString;
        updatedBy: z.ZodString;
    }, z.core.$loose>>;
    unreadable: z.ZodArray<z.ZodObject<{
        key: z.ZodString;
    }, z.core.$loose>>;
}, z.core.$loose>;
export type CompanyLimitsView = z.infer<typeof CompanyLimitsViewSchema>;
/** One change in a save: set the amount (a whole number of micro-dollars, 0 to the ceiling), or remove the limit with `null`. */
export declare const CompanyLimitChangeSchema: z.ZodObject<{
    scope: z.ZodObject<{
        kind: z.ZodEnum<{
            project: "project";
            company: "company";
            person: "person";
            each_task: "each_task";
        }>;
        id: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    period: z.ZodEnum<{
        month: "month";
        task: "task";
    }>;
    amountMicros: z.ZodNullable<z.ZodNumber>;
    expectedVersion: z.ZodNumber;
}, z.core.$strict>;
export type CompanyLimitChange = z.infer<typeof CompanyLimitChangeSchema>;
/** The whole save: every change applies together or none does. A request id the company already used returns the first answer. */
export declare const CompanyLimitsSaveRequestSchema: z.ZodObject<{
    requestId: z.ZodString;
    rows: z.ZodArray<z.ZodObject<{
        scope: z.ZodObject<{
            kind: z.ZodEnum<{
                project: "project";
                company: "company";
                person: "person";
                each_task: "each_task";
            }>;
            id: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>;
        period: z.ZodEnum<{
            month: "month";
            task: "task";
        }>;
        amountMicros: z.ZodNullable<z.ZodNumber>;
        expectedVersion: z.ZodNumber;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type CompanyLimitsSaveRequest = z.infer<typeof CompanyLimitsSaveRequestSchema>;
/** What a save answers: the rows it wrote (as they are now) and whether this request id had been applied before. */
export declare const CompanyLimitsSavedSchema: z.ZodObject<{
    rows: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        scope: z.ZodObject<{
            kind: z.ZodEnum<{
                project: "project";
                company: "company";
                person: "person";
                each_task: "each_task";
            }>;
            id: z.ZodOptional<z.ZodString>;
        }, z.core.$loose>;
        period: z.ZodEnum<{
            month: "month";
            task: "task";
        }>;
        amountMicros: z.ZodNullable<z.ZodNumber>;
        version: z.ZodNumber;
        updatedAt: z.ZodString;
        updatedBy: z.ZodString;
    }, z.core.$loose>>;
    replayed: z.ZodBoolean;
}, z.core.$loose>;
export type CompanyLimitsSaved = z.infer<typeof CompanyLimitsSavedSchema>;
/** The sources a company may choose for its agents (the gateway's list). */
export declare const COMPANY_AI_SOURCES: readonly ["rovara", "anthropic_key", "bedrock_byo", "openai_key", "openrouter_key", "custom_endpoint"];
/** The most sources a saved order may hold after its first choice. */
export declare const COMPANY_AI_FALLBACK_MAX = 5;
export declare const CompanyAiSourceViewSchema: z.ZodObject<{
    source: z.ZodString;
    fallback: z.ZodOptional<z.ZodArray<z.ZodString>>;
    version: z.ZodNumber;
    updatedAt: z.ZodOptional<z.ZodString>;
    updatedBy: z.ZodOptional<z.ZodString>;
    state: z.ZodCatch<z.ZodEnum<{
        none: "none";
        unreadable: "unreadable";
        chosen: "chosen";
    }>>;
}, z.core.$loose>;
export type CompanyAiSourceView = z.infer<typeof CompanyAiSourceViewSchema>;
export declare const CompanyAiSourceSaveRequestSchema: z.ZodObject<{
    requestId: z.ZodString;
    expectedVersion: z.ZodNumber;
    source: z.ZodEnum<{
        rovara: "rovara";
        anthropic_key: "anthropic_key";
        bedrock_byo: "bedrock_byo";
        openai_key: "openai_key";
        openrouter_key: "openrouter_key";
        custom_endpoint: "custom_endpoint";
    }>;
    fallback: z.ZodOptional<z.ZodArray<z.ZodEnum<{
        rovara: "rovara";
        anthropic_key: "anthropic_key";
        bedrock_byo: "bedrock_byo";
        openai_key: "openai_key";
        openrouter_key: "openrouter_key";
        custom_endpoint: "custom_endpoint";
    }>>>;
}, z.core.$strict>;
export type CompanyAiSourceSaveRequest = z.infer<typeof CompanyAiSourceSaveRequestSchema>;
export declare const CompanyLearningSwitchViewSchema: z.ZodObject<{
    on: z.ZodBoolean;
    version: z.ZodNumber;
    updatedAt: z.ZodOptional<z.ZodString>;
    updatedBy: z.ZodOptional<z.ZodString>;
    state: z.ZodCatch<z.ZodEnum<{
        set: "set";
        none: "none";
        unreadable: "unreadable";
    }>>;
}, z.core.$loose>;
export type CompanyLearningSwitchView = z.infer<typeof CompanyLearningSwitchViewSchema>;
export declare const CompanyLearningSwitchSaveRequestSchema: z.ZodObject<{
    requestId: z.ZodString;
    expectedVersion: z.ZodNumber;
    on: z.ZodBoolean;
}, z.core.$strict>;
export type CompanyLearningSwitchSaveRequest = z.infer<typeof CompanyLearningSwitchSaveRequestSchema>;
/** Owner decision 57.6: at most 30 rules, 600 characters each, 12,000 characters in all. Over the limit a save is refused; nothing is ever cut. */
export declare const COMPANY_RULE_LIMITS: {
    readonly maxRules: 30;
    readonly maxRuleCharacters: 600;
    readonly maxTotalCharacters: 12000;
};
export declare const COMPANY_RULE_PRIORITIES: readonly ["required", "preferred"];
/** Folds white space and removes hidden characters, as every rule is before it is measured and stored. */
export declare function foldInstruction(text: string): string;
export declare const CompanyRulesViewSchema: z.ZodObject<{
    version: z.ZodNumber;
    rules: z.ZodArray<z.ZodObject<{
        text: z.ZodString;
        priority: z.ZodEnum<{
            required: "required";
            preferred: "preferred";
        }>;
    }, z.core.$loose>>;
    updatedAt: z.ZodOptional<z.ZodString>;
    updatedBy: z.ZodOptional<z.ZodString>;
}, z.core.$loose>;
export type CompanyRulesView = z.infer<typeof CompanyRulesViewSchema>;
export declare const CompanyRulesSaveRequestSchema: z.ZodObject<{
    requestId: z.ZodString;
    expectedVersion: z.ZodNumber;
    rules: z.ZodArray<z.ZodObject<{
        text: z.ZodString;
        priority: z.ZodEnum<{
            required: "required";
            preferred: "preferred";
        }>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type CompanyRulesSaveRequest = z.infer<typeof CompanyRulesSaveRequestSchema>;
export declare const COMPANY_RECORDS_WORDS: {
    readonly stale: "This changed since you opened it. Reload it and try again.";
    readonly notAllowed: "Only a company owner or admin can change or read these.";
    readonly invalid: "That is not valid.";
    readonly unavailable: "The company's records could not be reached just now; nothing was changed. Try again in a moment.";
    readonly rulesTooLong: "The rules are over the size limit.";
};
export declare const COMPANY_LIMITS_EXAMPLE: CompanyLimitsView;
