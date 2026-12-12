import { z } from "zod";
/** Where a value comes from. */
export declare const HowWeWorkSourceSchema: z.ZodEnum<{
    rovara: "rovara";
    project: "project";
    company: "company";
}>;
export type HowWeWorkSource = z.infer<typeof HowWeWorkSourceSchema>;
/** Who locked a value: the company's guardrails, or a fact Rovara keeps for safety. */
export declare const HowWeWorkLockerSchema: z.ZodEnum<{
    rovara: "rovara";
    company: "company";
}>;
/** The most characters one instruction layer can have (the layer's own limit is in bytes, which is never fewer). */
export declare const HOW_WE_WORK_INSTRUCTION_MAX = 8192;
/** The most characters of any other line, model name or tool name. */
export declare const HOW_WE_WORK_LINE_MAX = 400;
export declare const HOW_WE_WORK_TOOL_MAX = 64;
export declare const HOW_WE_WORK_TOOLS_MAX = 40;
export declare const HOW_WE_WORK_STAGES_MAX = 12;
export declare const HOW_WE_WORK_LAYERS_MAX = 16;
export declare const HOW_WE_WORK_ITEMS_MAX = 80;
export declare const HOW_WE_WORK_NOTE_MAX = 200;
/** The most unread CI steps the check stage lists. */
export declare const HOW_WE_WORK_UNREAD_MAX = 20;
/** What the start box and the check stage say when no check is set up for a project: results are not verified automatically, and during the task Rovara looks for the repo's tests, runs them, and adds tests for the change if there are none. */
export declare const HOW_WE_WORK_NO_CHECKS_WORDS = "No checks are set up for this project, so Rovara can't verify results automatically. During the task it will look for the repo's tests and run them, and add tests for the change if there are none.";
/** What a reviewing stage (plan check, code and security review) says about the project's rules, word for word. */
export declare const HOW_WE_WORK_REVIEWER_NOTE = "Project rules apply to Understand, Plan and Build. Reviewers only follow rules written for them.";
/** What the pull request stage says about rules written for it (nothing reads them yet); also the words a process layer's write of them is refused with. */
export declare const HOW_WE_WORK_UNUSED_STAGE_NOTE = "Rules for this stage aren't used yet.";
/** Where a project rule is from on a hosted project: the repository's own file ("repo") or a rule saved in the app ("app"). Absent where the project's rules are only the file's (as before). */
export declare const HowWeWorkRuleOriginSchema: z.ZodEnum<{
    repo: "repo";
    app: "app";
}>;
export type HowWeWorkRuleOrigin = z.infer<typeof HowWeWorkRuleOriginSchema>;
/** What the page says where the repository's file and the app both give instructions in the same place: both are told to the agent, so a person should check they agree. */
export declare const HOW_WE_WORK_OVERLAP_NOTE = "The repository's file and Rovara both give instructions here. The agent is told both; check they agree.";
export declare const HOW_WE_WORK_WHEN_MAX = 80;
/** What a rule that was made from a lesson says of it: the lesson's title and the day the rule was made (UTC, YYYY-MM-DD). A rule that was not made from a lesson has none. */
export declare const HowWeWorkFromLessonSchema: z.ZodObject<{
    title: z.ZodString;
    day: z.ZodString;
}, z.core.$strict>;
export type HowWeWorkFromLesson = z.infer<typeof HowWeWorkFromLessonSchema>;
/** The words a check's `when` says: a required check (saved in the project's Environment) runs on every task; an optional one runs when a person picks it for a task. */
export declare const HOW_WE_WORK_WHEN_WORDS: {
    readonly every: "Every task";
    readonly picked: "When picked for a task";
};
export declare const HowWeWorkStageSchema: z.ZodObject<{
    id: z.ZodString;
    name: z.ZodString;
    kind: z.ZodEnum<{
        check: "check";
        plan: "plan";
        plan_critic: "plan_critic";
        build: "build";
        review: "review";
        pull_request: "pull_request";
        agent: "agent";
        approval: "approval";
    }>;
    who: z.ZodObject<{
        model: z.ZodObject<{
            value: z.ZodNullable<z.ZodString>;
            source: z.ZodEnum<{
                rovara: "rovara";
                project: "project";
                company: "company";
            }>;
            locked: z.ZodBoolean;
            lockedBy: z.ZodOptional<z.ZodEnum<{
                rovara: "rovara";
                company: "company";
            }>>;
        }, z.core.$strict>;
        thinking: z.ZodObject<{
            value: z.ZodNullable<z.ZodString>;
            source: z.ZodEnum<{
                rovara: "rovara";
                project: "project";
                company: "company";
            }>;
            locked: z.ZodBoolean;
            lockedBy: z.ZodOptional<z.ZodEnum<{
                rovara: "rovara";
                company: "company";
            }>>;
        }, z.core.$strict>;
        differentCompanyFrom: z.ZodObject<{
            value: z.ZodArray<z.ZodString>;
            source: z.ZodEnum<{
                rovara: "rovara";
                project: "project";
                company: "company";
            }>;
            locked: z.ZodBoolean;
            lockedBy: z.ZodOptional<z.ZodEnum<{
                rovara: "rovara";
                company: "company";
            }>>;
        }, z.core.$strict>;
        secondOpinion: z.ZodOptional<z.ZodObject<{
            value: z.ZodEnum<{
                off: "off";
                on: "on";
                shadow: "shadow";
            }>;
            source: z.ZodEnum<{
                rovara: "rovara";
                project: "project";
                company: "company";
            }>;
            locked: z.ZodBoolean;
            lockedBy: z.ZodOptional<z.ZodEnum<{
                rovara: "rovara";
                company: "company";
            }>>;
        }, z.core.$strict>>;
    }, z.core.$strict>;
    knows: z.ZodObject<{
        instructions: z.ZodArray<z.ZodObject<{
            value: z.ZodString;
            source: z.ZodEnum<{
                rovara: "rovara";
                project: "project";
                company: "company";
            }>;
            locked: z.ZodBoolean;
            lockedBy: z.ZodOptional<z.ZodEnum<{
                rovara: "rovara";
                company: "company";
            }>>;
            repo: z.ZodOptional<z.ZodString>;
            id: z.ZodOptional<z.ZodString>;
            from: z.ZodOptional<z.ZodEnum<{
                repo: "repo";
                app: "app";
            }>>;
            file: z.ZodOptional<z.ZodString>;
            fromLesson: z.ZodOptional<z.ZodObject<{
                title: z.ZodString;
                day: z.ZodString;
            }, z.core.$strict>>;
            when: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        note: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    may: z.ZodObject<{
        tools: z.ZodObject<{
            value: z.ZodNullable<z.ZodArray<z.ZodString>>;
            source: z.ZodEnum<{
                rovara: "rovara";
                project: "project";
                company: "company";
            }>;
            locked: z.ZodBoolean;
            lockedBy: z.ZodOptional<z.ZodEnum<{
                rovara: "rovara";
                company: "company";
            }>>;
        }, z.core.$strict>;
        readOnly: z.ZodBoolean;
    }, z.core.$strict>;
    checked: z.ZodObject<{
        items: z.ZodArray<z.ZodObject<{
            value: z.ZodString;
            source: z.ZodEnum<{
                rovara: "rovara";
                project: "project";
                company: "company";
            }>;
            locked: z.ZodBoolean;
            lockedBy: z.ZodOptional<z.ZodEnum<{
                rovara: "rovara";
                company: "company";
            }>>;
            repo: z.ZodOptional<z.ZodString>;
            id: z.ZodOptional<z.ZodString>;
            from: z.ZodOptional<z.ZodEnum<{
                repo: "repo";
                app: "app";
            }>>;
            file: z.ZodOptional<z.ZodString>;
            fromLesson: z.ZodOptional<z.ZodObject<{
                title: z.ZodString;
                day: z.ZodString;
            }, z.core.$strict>>;
            when: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>;
    evidence: z.ZodObject<{
        items: z.ZodArray<z.ZodObject<{
            value: z.ZodString;
            source: z.ZodEnum<{
                rovara: "rovara";
                project: "project";
                company: "company";
            }>;
            locked: z.ZodBoolean;
            lockedBy: z.ZodOptional<z.ZodEnum<{
                rovara: "rovara";
                company: "company";
            }>>;
        }, z.core.$strict>>;
    }, z.core.$strict>;
    approves: z.ZodObject<{
        items: z.ZodArray<z.ZodObject<{
            value: z.ZodString;
            source: z.ZodEnum<{
                rovara: "rovara";
                project: "project";
                company: "company";
            }>;
            locked: z.ZodBoolean;
            lockedBy: z.ZodOptional<z.ZodEnum<{
                rovara: "rovara";
                company: "company";
            }>>;
        }, z.core.$strict>>;
    }, z.core.$strict>;
    trackRecord: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodTransform<{
        claim: "proves_change" | "plan_ready" | "review_pass:CRITIC" | "review_pass:SECURITY";
        held: number;
        notHeld: number;
        closedUnmerged: number;
        noOutcome: number;
        unreviewedMerges: number;
        windowDays: number;
        capped: boolean;
        enough: boolean;
    }[], unknown>>>;
    checkCoverage: z.ZodOptional<z.ZodObject<{
        runnable: z.ZodOptional<z.ZodBoolean>;
        unread: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type HowWeWorkStage = z.infer<typeof HowWeWorkStageSchema>;
export declare const HowWeWorkViewSchema: z.ZodObject<{
    project: z.ZodString;
    playbookRevision: z.ZodNumber;
    process: z.ZodObject<{
        kind: z.ZodEnum<{
            builtin: "builtin";
            project_process: "project_process";
        }>;
        agentId: z.ZodString;
        version: z.ZodOptional<z.ZodNumber>;
        draftRevision: z.ZodOptional<z.ZodNumber>;
        draftLayer: z.ZodOptional<z.ZodObject<{
            agentId: z.ZodString;
            draftRevision: z.ZodNumber;
            currentVersion: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>>;
        update: z.ZodOptional<z.ZodObject<{
            from: z.ZodNumber;
            to: z.ZodNumber;
        }, z.core.$strict>>;
    }, z.core.$strict>;
    stages: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        name: z.ZodString;
        kind: z.ZodEnum<{
            check: "check";
            plan: "plan";
            plan_critic: "plan_critic";
            build: "build";
            review: "review";
            pull_request: "pull_request";
            agent: "agent";
            approval: "approval";
        }>;
        who: z.ZodObject<{
            model: z.ZodObject<{
                value: z.ZodNullable<z.ZodString>;
                source: z.ZodEnum<{
                    rovara: "rovara";
                    project: "project";
                    company: "company";
                }>;
                locked: z.ZodBoolean;
                lockedBy: z.ZodOptional<z.ZodEnum<{
                    rovara: "rovara";
                    company: "company";
                }>>;
            }, z.core.$strict>;
            thinking: z.ZodObject<{
                value: z.ZodNullable<z.ZodString>;
                source: z.ZodEnum<{
                    rovara: "rovara";
                    project: "project";
                    company: "company";
                }>;
                locked: z.ZodBoolean;
                lockedBy: z.ZodOptional<z.ZodEnum<{
                    rovara: "rovara";
                    company: "company";
                }>>;
            }, z.core.$strict>;
            differentCompanyFrom: z.ZodObject<{
                value: z.ZodArray<z.ZodString>;
                source: z.ZodEnum<{
                    rovara: "rovara";
                    project: "project";
                    company: "company";
                }>;
                locked: z.ZodBoolean;
                lockedBy: z.ZodOptional<z.ZodEnum<{
                    rovara: "rovara";
                    company: "company";
                }>>;
            }, z.core.$strict>;
            secondOpinion: z.ZodOptional<z.ZodObject<{
                value: z.ZodEnum<{
                    off: "off";
                    on: "on";
                    shadow: "shadow";
                }>;
                source: z.ZodEnum<{
                    rovara: "rovara";
                    project: "project";
                    company: "company";
                }>;
                locked: z.ZodBoolean;
                lockedBy: z.ZodOptional<z.ZodEnum<{
                    rovara: "rovara";
                    company: "company";
                }>>;
            }, z.core.$strict>>;
        }, z.core.$strict>;
        knows: z.ZodObject<{
            instructions: z.ZodArray<z.ZodObject<{
                value: z.ZodString;
                source: z.ZodEnum<{
                    rovara: "rovara";
                    project: "project";
                    company: "company";
                }>;
                locked: z.ZodBoolean;
                lockedBy: z.ZodOptional<z.ZodEnum<{
                    rovara: "rovara";
                    company: "company";
                }>>;
                repo: z.ZodOptional<z.ZodString>;
                id: z.ZodOptional<z.ZodString>;
                from: z.ZodOptional<z.ZodEnum<{
                    repo: "repo";
                    app: "app";
                }>>;
                file: z.ZodOptional<z.ZodString>;
                fromLesson: z.ZodOptional<z.ZodObject<{
                    title: z.ZodString;
                    day: z.ZodString;
                }, z.core.$strict>>;
                when: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
            note: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>;
        may: z.ZodObject<{
            tools: z.ZodObject<{
                value: z.ZodNullable<z.ZodArray<z.ZodString>>;
                source: z.ZodEnum<{
                    rovara: "rovara";
                    project: "project";
                    company: "company";
                }>;
                locked: z.ZodBoolean;
                lockedBy: z.ZodOptional<z.ZodEnum<{
                    rovara: "rovara";
                    company: "company";
                }>>;
            }, z.core.$strict>;
            readOnly: z.ZodBoolean;
        }, z.core.$strict>;
        checked: z.ZodObject<{
            items: z.ZodArray<z.ZodObject<{
                value: z.ZodString;
                source: z.ZodEnum<{
                    rovara: "rovara";
                    project: "project";
                    company: "company";
                }>;
                locked: z.ZodBoolean;
                lockedBy: z.ZodOptional<z.ZodEnum<{
                    rovara: "rovara";
                    company: "company";
                }>>;
                repo: z.ZodOptional<z.ZodString>;
                id: z.ZodOptional<z.ZodString>;
                from: z.ZodOptional<z.ZodEnum<{
                    repo: "repo";
                    app: "app";
                }>>;
                file: z.ZodOptional<z.ZodString>;
                fromLesson: z.ZodOptional<z.ZodObject<{
                    title: z.ZodString;
                    day: z.ZodString;
                }, z.core.$strict>>;
                when: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
        }, z.core.$strict>;
        evidence: z.ZodObject<{
            items: z.ZodArray<z.ZodObject<{
                value: z.ZodString;
                source: z.ZodEnum<{
                    rovara: "rovara";
                    project: "project";
                    company: "company";
                }>;
                locked: z.ZodBoolean;
                lockedBy: z.ZodOptional<z.ZodEnum<{
                    rovara: "rovara";
                    company: "company";
                }>>;
            }, z.core.$strict>>;
        }, z.core.$strict>;
        approves: z.ZodObject<{
            items: z.ZodArray<z.ZodObject<{
                value: z.ZodString;
                source: z.ZodEnum<{
                    rovara: "rovara";
                    project: "project";
                    company: "company";
                }>;
                locked: z.ZodBoolean;
                lockedBy: z.ZodOptional<z.ZodEnum<{
                    rovara: "rovara";
                    company: "company";
                }>>;
            }, z.core.$strict>>;
        }, z.core.$strict>;
        trackRecord: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodTransform<{
            claim: "proves_change" | "plan_ready" | "review_pass:CRITIC" | "review_pass:SECURITY";
            held: number;
            notHeld: number;
            closedUnmerged: number;
            noOutcome: number;
            unreviewedMerges: number;
            windowDays: number;
            capped: boolean;
            enough: boolean;
        }[], unknown>>>;
        checkCoverage: z.ZodOptional<z.ZodObject<{
            runnable: z.ZodOptional<z.ZodBoolean>;
            unread: z.ZodArray<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    rules: z.ZodArray<z.ZodObject<{
        value: z.ZodString;
        source: z.ZodEnum<{
            rovara: "rovara";
            project: "project";
            company: "company";
        }>;
        locked: z.ZodBoolean;
        lockedBy: z.ZodOptional<z.ZodEnum<{
            rovara: "rovara";
            company: "company";
        }>>;
        repo: z.ZodOptional<z.ZodString>;
        id: z.ZodOptional<z.ZodString>;
        from: z.ZodOptional<z.ZodEnum<{
            repo: "repo";
            app: "app";
        }>>;
        file: z.ZodOptional<z.ZodString>;
        fromLesson: z.ZodOptional<z.ZodObject<{
            title: z.ZodString;
            day: z.ZodString;
        }, z.core.$strict>>;
        when: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    modelsEditable: z.ZodLiteral<false>;
    languagesFound: z.ZodOptional<z.ZodArray<z.ZodString>>;
    moreRules: z.ZodOptional<z.ZodNumber>;
    overlaps: z.ZodOptional<z.ZodArray<z.ZodObject<{
        scope: z.ZodString;
        note: z.ZodString;
    }, z.core.$strict>>>;
}, z.core.$strict>;
export type HowWeWorkView = z.infer<typeof HowWeWorkViewSchema>;
/** A value of the view with its source: what a row shows. */
export type Marked<T> = {
    value: T;
    source: HowWeWorkSource;
    locked: boolean;
    lockedBy?: "company" | "rovara";
    repo?: string;
    id?: string;
    from?: HowWeWorkRuleOrigin;
    file?: string;
    fromLesson?: HowWeWorkFromLesson;
    when?: string;
};
/** How a client reads that answer: the gateway's `requestId` beside the fields is kept, not refused (as `ProjectPlaybookResponseReaderSchema`). */
export declare const HowWeWorkViewReaderSchema: z.ZodType<{
    project: string;
    playbookRevision: number;
    process: {
        kind: "unknown" | "builtin" | "project_process";
        agentId: string;
        version?: number | undefined;
        draftRevision?: number | undefined;
        draftLayer?: ({
            agentId: string;
            draftRevision: number;
            currentVersion?: number | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        update?: ({
            from: number;
            to: number;
        } & {
            [other: string]: unknown;
        }) | undefined;
    } & {
        [other: string]: unknown;
    };
    stages: ({
        id: string;
        name: string;
        kind: "check" | "unknown" | "plan" | "plan_critic" | "build" | "review" | "pull_request" | "agent" | "approval";
        who: {
            model: {
                value: string | null;
                source: "unknown" | "rovara" | "project" | "company";
                locked: boolean;
                lockedBy?: "unknown" | "rovara" | "company" | undefined;
            } & {
                [other: string]: unknown;
            };
            thinking: {
                value: string | null;
                source: "unknown" | "rovara" | "project" | "company";
                locked: boolean;
                lockedBy?: "unknown" | "rovara" | "company" | undefined;
            } & {
                [other: string]: unknown;
            };
            differentCompanyFrom: {
                value: string[];
                source: "unknown" | "rovara" | "project" | "company";
                locked: boolean;
                lockedBy?: "unknown" | "rovara" | "company" | undefined;
            } & {
                [other: string]: unknown;
            };
            secondOpinion?: ({
                value: "unknown" | "off" | "on" | "shadow";
                source: "unknown" | "rovara" | "project" | "company";
                locked: boolean;
                lockedBy?: "unknown" | "rovara" | "company" | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
        } & {
            [other: string]: unknown;
        };
        knows: {
            instructions: ({
                value: string;
                source: "unknown" | "rovara" | "project" | "company";
                locked: boolean;
                lockedBy?: "unknown" | "rovara" | "company" | undefined;
                repo?: string | undefined;
                id?: string | undefined;
                from?: "unknown" | "repo" | "app" | undefined;
                file?: string | undefined;
                fromLesson?: ({
                    title: string;
                    day: string;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                when?: string | undefined;
            } & {
                [other: string]: unknown;
            })[];
            note?: string | undefined;
        } & {
            [other: string]: unknown;
        };
        may: {
            tools: {
                value: string[] | null;
                source: "unknown" | "rovara" | "project" | "company";
                locked: boolean;
                lockedBy?: "unknown" | "rovara" | "company" | undefined;
            } & {
                [other: string]: unknown;
            };
            readOnly: boolean;
        } & {
            [other: string]: unknown;
        };
        checked: {
            items: ({
                value: string;
                source: "unknown" | "rovara" | "project" | "company";
                locked: boolean;
                lockedBy?: "unknown" | "rovara" | "company" | undefined;
                repo?: string | undefined;
                id?: string | undefined;
                from?: "unknown" | "repo" | "app" | undefined;
                file?: string | undefined;
                fromLesson?: ({
                    title: string;
                    day: string;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                when?: string | undefined;
            } & {
                [other: string]: unknown;
            })[];
        } & {
            [other: string]: unknown;
        };
        evidence: {
            items: ({
                value: string;
                source: "unknown" | "rovara" | "project" | "company";
                locked: boolean;
                lockedBy?: "unknown" | "rovara" | "company" | undefined;
            } & {
                [other: string]: unknown;
            })[];
        } & {
            [other: string]: unknown;
        };
        approves: {
            items: ({
                value: string;
                source: "unknown" | "rovara" | "project" | "company";
                locked: boolean;
                lockedBy?: "unknown" | "rovara" | "company" | undefined;
            } & {
                [other: string]: unknown;
            })[];
        } & {
            [other: string]: unknown;
        };
        trackRecord?: ({
            claim: "unknown" | "proves_change" | "plan_ready" | "review_pass:CRITIC" | "review_pass:SECURITY";
            held: number;
            notHeld: number;
            closedUnmerged: number;
            noOutcome: number;
            unreviewedMerges: number;
            windowDays: number;
            capped: boolean;
            enough: boolean;
        } & {
            [other: string]: unknown;
        })[] | undefined;
        checkCoverage?: ({
            unread: string[];
            runnable?: boolean | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
    } & {
        [other: string]: unknown;
    })[];
    rules: ({
        value: string;
        source: "unknown" | "rovara" | "project" | "company";
        locked: boolean;
        lockedBy?: "unknown" | "rovara" | "company" | undefined;
        repo?: string | undefined;
        id?: string | undefined;
        from?: "unknown" | "repo" | "app" | undefined;
        file?: string | undefined;
        fromLesson?: ({
            title: string;
            day: string;
        } & {
            [other: string]: unknown;
        }) | undefined;
        when?: string | undefined;
    } & {
        [other: string]: unknown;
    })[];
    modelsEditable: false;
    languagesFound?: string[] | undefined;
    moreRules?: number | undefined;
    overlaps?: ({
        scope: string;
        note: string;
    } & {
        [other: string]: unknown;
    })[] | undefined;
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    project: string;
    playbookRevision: number;
    process: {
        kind: "unknown" | "builtin" | "project_process";
        agentId: string;
        version?: number | undefined;
        draftRevision?: number | undefined;
        draftLayer?: ({
            agentId: string;
            draftRevision: number;
            currentVersion?: number | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        update?: ({
            from: number;
            to: number;
        } & {
            [other: string]: unknown;
        }) | undefined;
    } & {
        [other: string]: unknown;
    };
    stages: ({
        id: string;
        name: string;
        kind: "check" | "unknown" | "plan" | "plan_critic" | "build" | "review" | "pull_request" | "agent" | "approval";
        who: {
            model: {
                value: string | null;
                source: "unknown" | "rovara" | "project" | "company";
                locked: boolean;
                lockedBy?: "unknown" | "rovara" | "company" | undefined;
            } & {
                [other: string]: unknown;
            };
            thinking: {
                value: string | null;
                source: "unknown" | "rovara" | "project" | "company";
                locked: boolean;
                lockedBy?: "unknown" | "rovara" | "company" | undefined;
            } & {
                [other: string]: unknown;
            };
            differentCompanyFrom: {
                value: string[];
                source: "unknown" | "rovara" | "project" | "company";
                locked: boolean;
                lockedBy?: "unknown" | "rovara" | "company" | undefined;
            } & {
                [other: string]: unknown;
            };
            secondOpinion?: ({
                value: "unknown" | "off" | "on" | "shadow";
                source: "unknown" | "rovara" | "project" | "company";
                locked: boolean;
                lockedBy?: "unknown" | "rovara" | "company" | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
        } & {
            [other: string]: unknown;
        };
        knows: {
            instructions: ({
                value: string;
                source: "unknown" | "rovara" | "project" | "company";
                locked: boolean;
                lockedBy?: "unknown" | "rovara" | "company" | undefined;
                repo?: string | undefined;
                id?: string | undefined;
                from?: "unknown" | "repo" | "app" | undefined;
                file?: string | undefined;
                fromLesson?: ({
                    title: string;
                    day: string;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                when?: string | undefined;
            } & {
                [other: string]: unknown;
            })[];
            note?: string | undefined;
        } & {
            [other: string]: unknown;
        };
        may: {
            tools: {
                value: string[] | null;
                source: "unknown" | "rovara" | "project" | "company";
                locked: boolean;
                lockedBy?: "unknown" | "rovara" | "company" | undefined;
            } & {
                [other: string]: unknown;
            };
            readOnly: boolean;
        } & {
            [other: string]: unknown;
        };
        checked: {
            items: ({
                value: string;
                source: "unknown" | "rovara" | "project" | "company";
                locked: boolean;
                lockedBy?: "unknown" | "rovara" | "company" | undefined;
                repo?: string | undefined;
                id?: string | undefined;
                from?: "unknown" | "repo" | "app" | undefined;
                file?: string | undefined;
                fromLesson?: ({
                    title: string;
                    day: string;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                when?: string | undefined;
            } & {
                [other: string]: unknown;
            })[];
        } & {
            [other: string]: unknown;
        };
        evidence: {
            items: ({
                value: string;
                source: "unknown" | "rovara" | "project" | "company";
                locked: boolean;
                lockedBy?: "unknown" | "rovara" | "company" | undefined;
            } & {
                [other: string]: unknown;
            })[];
        } & {
            [other: string]: unknown;
        };
        approves: {
            items: ({
                value: string;
                source: "unknown" | "rovara" | "project" | "company";
                locked: boolean;
                lockedBy?: "unknown" | "rovara" | "company" | undefined;
            } & {
                [other: string]: unknown;
            })[];
        } & {
            [other: string]: unknown;
        };
        trackRecord?: ({
            claim: "unknown" | "proves_change" | "plan_ready" | "review_pass:CRITIC" | "review_pass:SECURITY";
            held: number;
            notHeld: number;
            closedUnmerged: number;
            noOutcome: number;
            unreviewedMerges: number;
            windowDays: number;
            capped: boolean;
            enough: boolean;
        } & {
            [other: string]: unknown;
        })[] | undefined;
        checkCoverage?: ({
            unread: string[];
            runnable?: boolean | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
    } & {
        [other: string]: unknown;
    })[];
    rules: ({
        value: string;
        source: "unknown" | "rovara" | "project" | "company";
        locked: boolean;
        lockedBy?: "unknown" | "rovara" | "company" | undefined;
        repo?: string | undefined;
        id?: string | undefined;
        from?: "unknown" | "repo" | "app" | undefined;
        file?: string | undefined;
        fromLesson?: ({
            title: string;
            day: string;
        } & {
            [other: string]: unknown;
        }) | undefined;
        when?: string | undefined;
    } & {
        [other: string]: unknown;
    })[];
    modelsEditable: false;
    languagesFound?: string[] | undefined;
    moreRules?: number | undefined;
    overlaps?: ({
        scope: string;
        note: string;
    } & {
        [other: string]: unknown;
    })[] | undefined;
} & {
    [other: string]: unknown;
}, unknown>>;
export type HowWeWorkViewRead = z.output<typeof HowWeWorkViewReaderSchema>;
