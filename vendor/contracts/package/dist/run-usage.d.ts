import { z } from "zod";
export declare const LearningField: <T extends z.ZodType>(value: T) => z.ZodDiscriminatedUnion<[z.ZodObject<{
    state: z.ZodLiteral<"available">;
    value: T;
}, z.core.$strict>, z.ZodObject<{
    state: z.ZodLiteral<"unavailable">;
    reason: z.ZodEnum<{
        unreadable: "unreadable";
        not_applicable: "not_applicable";
        restricted: "restricted";
        not_measured: "not_measured";
        missing_price: "missing_price";
        legacy_data: "legacy_data";
    }>;
}, z.core.$strict>], "state">;
export type LearningField<T> = {
    state: "available";
    value: T;
} | {
    state: "unavailable";
    reason: "not_measured" | "missing_price" | "unreadable" | "restricted" | "legacy_data" | "not_applicable";
};
export declare const LearningSourceSchema: z.ZodObject<{
    kind: z.ZodEnum<{
        rovara_ai: "rovara_ai";
        company_key: "company_key";
    }>;
    id: z.ZodString;
    name: z.ZodString;
    provider: z.ZodString;
    connectionRevision: z.ZodString;
}, z.core.$strict>;
export declare const LearningModelSchema: z.ZodObject<{
    provider: z.ZodString;
    modelId: z.ZodString;
}, z.core.$strict>;
export declare const LearningPriceRefSchema: z.ZodObject<{
    authority: z.ZodEnum<{
        gateway: "gateway";
        local_provider: "local_provider";
    }>;
    version: z.ZodString;
    hash: z.ZodString;
    fetchedAt: z.ZodISODateTime;
}, z.core.$strict>;
export declare const LearningUsageSchema: z.ZodObject<{
    input: z.ZodNumber;
    output: z.ZodNumber;
    cacheRead: z.ZodNumber;
    cacheWrite5m: z.ZodNumber;
    cacheWrite1h: z.ZodNumber;
    cacheWriteUnknown: z.ZodNumber;
}, z.core.$strict>;
export declare const RateQuoteV1Schema: z.ZodObject<{
    version: z.ZodLiteral<1>;
    currency: z.ZodLiteral<"USD">;
    unit: z.ZodLiteral<"micros_per_million_tokens">;
    ref: z.ZodObject<{
        authority: z.ZodEnum<{
            gateway: "gateway";
            local_provider: "local_provider";
        }>;
        version: z.ZodString;
        hash: z.ZodString;
        fetchedAt: z.ZodISODateTime;
    }, z.core.$strict>;
    source: z.ZodObject<{
        kind: z.ZodEnum<{
            rovara_ai: "rovara_ai";
            company_key: "company_key";
        }>;
        id: z.ZodString;
        name: z.ZodString;
        provider: z.ZodString;
        connectionRevision: z.ZodString;
    }, z.core.$strict>;
    model: z.ZodObject<{
        provider: z.ZodString;
        modelId: z.ZodString;
    }, z.core.$strict>;
    region: z.ZodString;
    asOf: z.ZodISODateTime;
    expiresAt: z.ZodISODateTime;
    base: z.ZodObject<{
        input: z.ZodNumber;
        output: z.ZodNumber;
        cacheRead: z.ZodNumber;
        cacheWrite5m: z.ZodNumber;
        cacheWrite1h: z.ZodNumber;
    }, z.core.$strict>;
    longContext: z.ZodArray<z.ZodObject<{
        aboveInputTokens: z.ZodNumber;
        rates: z.ZodObject<{
            input: z.ZodNumber;
            output: z.ZodNumber;
            cacheRead: z.ZodNumber;
            cacheWrite5m: z.ZodNumber;
            cacheWrite1h: z.ZodNumber;
        }, z.core.$strict>;
    }, z.core.$strict>>;
    derived: z.ZodArray<z.ZodObject<{
        aboveInputTokens: z.ZodNumber;
        components: z.ZodArray<z.ZodEnum<{
            output: "output";
            input: "input";
            cacheRead: "cacheRead";
            cacheWrite5m: "cacheWrite5m";
            cacheWrite1h: "cacheWrite1h";
        }>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type RateQuoteV1 = z.infer<typeof RateQuoteV1Schema>;
export declare const RunStartQuoteSchema: z.ZodObject<{
    asOf: z.ZodISODateTime;
    path: z.ZodEnum<{
        QUICK: "QUICK";
        FULL: "FULL";
        TASK: "TASK";
        AGENT: "AGENT";
    }>;
    range: z.ZodDiscriminatedUnion<[z.ZodObject<{
        state: z.ZodLiteral<"available">;
        value: z.ZodObject<{
            lowMicros: z.ZodNumber;
            highMicros: z.ZodNumber;
        }, z.core.$strict>;
    }, z.core.$strict>, z.ZodObject<{
        state: z.ZodLiteral<"unavailable">;
        reason: z.ZodEnum<{
            unreadable: "unreadable";
            not_applicable: "not_applicable";
            restricted: "restricted";
            not_measured: "not_measured";
            missing_price: "missing_price";
            legacy_data: "legacy_data";
        }>;
    }, z.core.$strict>], "state">;
    basis: z.ZodEnum<{
        default: "default";
        unavailable: "unavailable";
        history: "history";
    }>;
    modelPriced: z.ZodLiteral<false>;
    inputs: z.ZodObject<{
        model: z.ZodDiscriminatedUnion<[z.ZodObject<{
            state: z.ZodLiteral<"available">;
            value: z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>;
        }, z.core.$strict>, z.ZodObject<{
            state: z.ZodLiteral<"unavailable">;
            reason: z.ZodEnum<{
                unreadable: "unreadable";
                not_applicable: "not_applicable";
                restricted: "restricted";
                not_measured: "not_measured";
                missing_price: "missing_price";
                legacy_data: "legacy_data";
            }>;
        }, z.core.$strict>], "state">;
        source: z.ZodDiscriminatedUnion<[z.ZodObject<{
            state: z.ZodLiteral<"available">;
            value: z.ZodObject<{
                kind: z.ZodEnum<{
                    rovara_ai: "rovara_ai";
                    company_key: "company_key";
                }>;
                id: z.ZodString;
                name: z.ZodString;
                provider: z.ZodString;
                connectionRevision: z.ZodString;
            }, z.core.$strict>;
        }, z.core.$strict>, z.ZodObject<{
            state: z.ZodLiteral<"unavailable">;
            reason: z.ZodEnum<{
                unreadable: "unreadable";
                not_applicable: "not_applicable";
                restricted: "restricted";
                not_measured: "not_measured";
                missing_price: "missing_price";
                legacy_data: "legacy_data";
            }>;
        }, z.core.$strict>], "state">;
        price: z.ZodDiscriminatedUnion<[z.ZodObject<{
            state: z.ZodLiteral<"available">;
            value: z.ZodObject<{
                authority: z.ZodEnum<{
                    gateway: "gateway";
                    local_provider: "local_provider";
                }>;
                version: z.ZodString;
                hash: z.ZodString;
                fetchedAt: z.ZodISODateTime;
            }, z.core.$strict>;
        }, z.core.$strict>, z.ZodObject<{
            state: z.ZodLiteral<"unavailable">;
            reason: z.ZodEnum<{
                unreadable: "unreadable";
                not_applicable: "not_applicable";
                restricted: "restricted";
                not_measured: "not_measured";
                missing_price: "missing_price";
                legacy_data: "legacy_data";
            }>;
        }, z.core.$strict>], "state">;
        optionsVersion: z.ZodDiscriminatedUnion<[z.ZodObject<{
            state: z.ZodLiteral<"available">;
            value: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            state: z.ZodLiteral<"unavailable">;
            reason: z.ZodEnum<{
                unreadable: "unreadable";
                not_applicable: "not_applicable";
                restricted: "restricted";
                not_measured: "not_measured";
                missing_price: "missing_price";
                legacy_data: "legacy_data";
            }>;
        }, z.core.$strict>], "state">;
    }, z.core.$strict>;
}, z.core.$strict>;
export type RunStartQuote = z.infer<typeof RunStartQuoteSchema>;
export declare const RunUsageCallSchema: z.ZodObject<{
    callId: z.ZodString;
    stage: z.ZodString;
    granularity: z.ZodEnum<{
        session: "session";
        call: "call";
    }>;
    model: z.ZodDiscriminatedUnion<[z.ZodObject<{
        state: z.ZodLiteral<"available">;
        value: z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>;
    }, z.core.$strict>, z.ZodObject<{
        state: z.ZodLiteral<"unavailable">;
        reason: z.ZodEnum<{
            unreadable: "unreadable";
            not_applicable: "not_applicable";
            restricted: "restricted";
            not_measured: "not_measured";
            missing_price: "missing_price";
            legacy_data: "legacy_data";
        }>;
    }, z.core.$strict>], "state">;
    source: z.ZodDiscriminatedUnion<[z.ZodObject<{
        state: z.ZodLiteral<"available">;
        value: z.ZodObject<{
            kind: z.ZodEnum<{
                rovara_ai: "rovara_ai";
                company_key: "company_key";
            }>;
            id: z.ZodString;
            name: z.ZodString;
            provider: z.ZodString;
            connectionRevision: z.ZodString;
        }, z.core.$strict>;
    }, z.core.$strict>, z.ZodObject<{
        state: z.ZodLiteral<"unavailable">;
        reason: z.ZodEnum<{
            unreadable: "unreadable";
            not_applicable: "not_applicable";
            restricted: "restricted";
            not_measured: "not_measured";
            missing_price: "missing_price";
            legacy_data: "legacy_data";
        }>;
    }, z.core.$strict>], "state">;
    usage: z.ZodDiscriminatedUnion<[z.ZodObject<{
        state: z.ZodLiteral<"available">;
        value: z.ZodObject<{
            input: z.ZodNumber;
            output: z.ZodNumber;
            cacheRead: z.ZodNumber;
            cacheWrite5m: z.ZodNumber;
            cacheWrite1h: z.ZodNumber;
            cacheWriteUnknown: z.ZodNumber;
        }, z.core.$strict>;
    }, z.core.$strict>, z.ZodObject<{
        state: z.ZodLiteral<"unavailable">;
        reason: z.ZodEnum<{
            unreadable: "unreadable";
            not_applicable: "not_applicable";
            restricted: "restricted";
            not_measured: "not_measured";
            missing_price: "missing_price";
            legacy_data: "legacy_data";
        }>;
    }, z.core.$strict>], "state">;
    price: z.ZodDiscriminatedUnion<[z.ZodObject<{
        state: z.ZodLiteral<"available">;
        value: z.ZodObject<{
            authority: z.ZodEnum<{
                gateway: "gateway";
                local_provider: "local_provider";
            }>;
            version: z.ZodString;
            hash: z.ZodString;
            fetchedAt: z.ZodISODateTime;
        }, z.core.$strict>;
    }, z.core.$strict>, z.ZodObject<{
        state: z.ZodLiteral<"unavailable">;
        reason: z.ZodEnum<{
            unreadable: "unreadable";
            not_applicable: "not_applicable";
            restricted: "restricted";
            not_measured: "not_measured";
            missing_price: "missing_price";
            legacy_data: "legacy_data";
        }>;
    }, z.core.$strict>], "state">;
    settledMicros: z.ZodDiscriminatedUnion<[z.ZodObject<{
        state: z.ZodLiteral<"available">;
        value: z.ZodNumber;
    }, z.core.$strict>, z.ZodObject<{
        state: z.ZodLiteral<"unavailable">;
        reason: z.ZodEnum<{
            unreadable: "unreadable";
            not_applicable: "not_applicable";
            restricted: "restricted";
            not_measured: "not_measured";
            missing_price: "missing_price";
            legacy_data: "legacy_data";
        }>;
    }, z.core.$strict>], "state">;
    status: z.ZodEnum<{
        final: "final";
        estimated: "estimated";
        awaiting_usage: "awaiting_usage";
    }>;
}, z.core.$strict>;
export type RunUsageCallV1 = z.infer<typeof RunUsageCallSchema>;
export declare const RunUsageSampleV1Schema: z.ZodObject<{
    version: z.ZodLiteral<1>;
    companyId: z.ZodString;
    project: z.ZodString;
    taskId: z.ZodString;
    purpose: z.ZodDiscriminatedUnion<[z.ZodObject<{
        state: z.ZodLiteral<"available">;
        value: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        state: z.ZodLiteral<"unavailable">;
        reason: z.ZodEnum<{
            unreadable: "unreadable";
            not_applicable: "not_applicable";
            restricted: "restricted";
            not_measured: "not_measured";
            missing_price: "missing_price";
            legacy_data: "legacy_data";
        }>;
    }, z.core.$strict>], "state">;
    agentId: z.ZodString;
    path: z.ZodEnum<{
        QUICK: "QUICK";
        FULL: "FULL";
        TASK: "TASK";
        AGENT: "AGENT";
    }>;
    outcome: z.ZodEnum<{
        failed: "failed";
        completed: "completed";
        cancelled: "cancelled";
        cap_stopped: "cap_stopped";
    }>;
    settledAmounts: z.ZodOptional<z.ZodArray<z.ZodObject<{
        entryId: z.ZodString;
        amountMicros: z.ZodDiscriminatedUnion<[z.ZodObject<{
            state: z.ZodLiteral<"available">;
            value: z.ZodNumber;
        }, z.core.$strict>, z.ZodObject<{
            state: z.ZodLiteral<"unavailable">;
            reason: z.ZodEnum<{
                unreadable: "unreadable";
                not_applicable: "not_applicable";
                restricted: "restricted";
                not_measured: "not_measured";
                missing_price: "missing_price";
                legacy_data: "legacy_data";
            }>;
        }, z.core.$strict>], "state">;
    }, z.core.$strict>>>;
    workflowVersion: z.ZodDiscriminatedUnion<[z.ZodObject<{
        state: z.ZodLiteral<"available">;
        value: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        state: z.ZodLiteral<"unavailable">;
        reason: z.ZodEnum<{
            unreadable: "unreadable";
            not_applicable: "not_applicable";
            restricted: "restricted";
            not_measured: "not_measured";
            missing_price: "missing_price";
            legacy_data: "legacy_data";
        }>;
    }, z.core.$strict>], "state">;
    optionsVersion: z.ZodDiscriminatedUnion<[z.ZodObject<{
        state: z.ZodLiteral<"available">;
        value: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        state: z.ZodLiteral<"unavailable">;
        reason: z.ZodEnum<{
            unreadable: "unreadable";
            not_applicable: "not_applicable";
            restricted: "restricted";
            not_measured: "not_measured";
            missing_price: "missing_price";
            legacy_data: "legacy_data";
        }>;
    }, z.core.$strict>], "state">;
    calls: z.ZodArray<z.ZodObject<{
        callId: z.ZodString;
        stage: z.ZodString;
        granularity: z.ZodEnum<{
            session: "session";
            call: "call";
        }>;
        model: z.ZodDiscriminatedUnion<[z.ZodObject<{
            state: z.ZodLiteral<"available">;
            value: z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>;
        }, z.core.$strict>, z.ZodObject<{
            state: z.ZodLiteral<"unavailable">;
            reason: z.ZodEnum<{
                unreadable: "unreadable";
                not_applicable: "not_applicable";
                restricted: "restricted";
                not_measured: "not_measured";
                missing_price: "missing_price";
                legacy_data: "legacy_data";
            }>;
        }, z.core.$strict>], "state">;
        source: z.ZodDiscriminatedUnion<[z.ZodObject<{
            state: z.ZodLiteral<"available">;
            value: z.ZodObject<{
                kind: z.ZodEnum<{
                    rovara_ai: "rovara_ai";
                    company_key: "company_key";
                }>;
                id: z.ZodString;
                name: z.ZodString;
                provider: z.ZodString;
                connectionRevision: z.ZodString;
            }, z.core.$strict>;
        }, z.core.$strict>, z.ZodObject<{
            state: z.ZodLiteral<"unavailable">;
            reason: z.ZodEnum<{
                unreadable: "unreadable";
                not_applicable: "not_applicable";
                restricted: "restricted";
                not_measured: "not_measured";
                missing_price: "missing_price";
                legacy_data: "legacy_data";
            }>;
        }, z.core.$strict>], "state">;
        usage: z.ZodDiscriminatedUnion<[z.ZodObject<{
            state: z.ZodLiteral<"available">;
            value: z.ZodObject<{
                input: z.ZodNumber;
                output: z.ZodNumber;
                cacheRead: z.ZodNumber;
                cacheWrite5m: z.ZodNumber;
                cacheWrite1h: z.ZodNumber;
                cacheWriteUnknown: z.ZodNumber;
            }, z.core.$strict>;
        }, z.core.$strict>, z.ZodObject<{
            state: z.ZodLiteral<"unavailable">;
            reason: z.ZodEnum<{
                unreadable: "unreadable";
                not_applicable: "not_applicable";
                restricted: "restricted";
                not_measured: "not_measured";
                missing_price: "missing_price";
                legacy_data: "legacy_data";
            }>;
        }, z.core.$strict>], "state">;
        price: z.ZodDiscriminatedUnion<[z.ZodObject<{
            state: z.ZodLiteral<"available">;
            value: z.ZodObject<{
                authority: z.ZodEnum<{
                    gateway: "gateway";
                    local_provider: "local_provider";
                }>;
                version: z.ZodString;
                hash: z.ZodString;
                fetchedAt: z.ZodISODateTime;
            }, z.core.$strict>;
        }, z.core.$strict>, z.ZodObject<{
            state: z.ZodLiteral<"unavailable">;
            reason: z.ZodEnum<{
                unreadable: "unreadable";
                not_applicable: "not_applicable";
                restricted: "restricted";
                not_measured: "not_measured";
                missing_price: "missing_price";
                legacy_data: "legacy_data";
            }>;
        }, z.core.$strict>], "state">;
        settledMicros: z.ZodDiscriminatedUnion<[z.ZodObject<{
            state: z.ZodLiteral<"available">;
            value: z.ZodNumber;
        }, z.core.$strict>, z.ZodObject<{
            state: z.ZodLiteral<"unavailable">;
            reason: z.ZodEnum<{
                unreadable: "unreadable";
                not_applicable: "not_applicable";
                restricted: "restricted";
                not_measured: "not_measured";
                missing_price: "missing_price";
                legacy_data: "legacy_data";
            }>;
        }, z.core.$strict>], "state">;
        status: z.ZodEnum<{
            final: "final";
            estimated: "estimated";
            awaiting_usage: "awaiting_usage";
        }>;
    }, z.core.$strict>>;
    callCount: z.ZodDiscriminatedUnion<[z.ZodObject<{
        state: z.ZodLiteral<"available">;
        value: z.ZodNumber;
    }, z.core.$strict>, z.ZodObject<{
        state: z.ZodLiteral<"unavailable">;
        reason: z.ZodEnum<{
            unreadable: "unreadable";
            not_applicable: "not_applicable";
            restricted: "restricted";
            not_measured: "not_measured";
            missing_price: "missing_price";
            legacy_data: "legacy_data";
        }>;
    }, z.core.$strict>], "state">;
    completionCoverage: z.ZodEnum<{
        partial: "partial";
        complete: "complete";
    }>;
    priceCoverage: z.ZodEnum<{
        partial: "partial";
        complete: "complete";
    }>;
    endedAt: z.ZodISODateTime;
    revision: z.ZodNumber;
    startQuote: z.ZodDiscriminatedUnion<[z.ZodObject<{
        state: z.ZodLiteral<"available">;
        value: z.ZodObject<{
            asOf: z.ZodISODateTime;
            path: z.ZodEnum<{
                QUICK: "QUICK";
                FULL: "FULL";
                TASK: "TASK";
                AGENT: "AGENT";
            }>;
            range: z.ZodDiscriminatedUnion<[z.ZodObject<{
                state: z.ZodLiteral<"available">;
                value: z.ZodObject<{
                    lowMicros: z.ZodNumber;
                    highMicros: z.ZodNumber;
                }, z.core.$strict>;
            }, z.core.$strict>, z.ZodObject<{
                state: z.ZodLiteral<"unavailable">;
                reason: z.ZodEnum<{
                    unreadable: "unreadable";
                    not_applicable: "not_applicable";
                    restricted: "restricted";
                    not_measured: "not_measured";
                    missing_price: "missing_price";
                    legacy_data: "legacy_data";
                }>;
            }, z.core.$strict>], "state">;
            basis: z.ZodEnum<{
                default: "default";
                unavailable: "unavailable";
                history: "history";
            }>;
            modelPriced: z.ZodLiteral<false>;
            inputs: z.ZodObject<{
                model: z.ZodDiscriminatedUnion<[z.ZodObject<{
                    state: z.ZodLiteral<"available">;
                    value: z.ZodObject<{
                        provider: z.ZodString;
                        modelId: z.ZodString;
                    }, z.core.$strict>;
                }, z.core.$strict>, z.ZodObject<{
                    state: z.ZodLiteral<"unavailable">;
                    reason: z.ZodEnum<{
                        unreadable: "unreadable";
                        not_applicable: "not_applicable";
                        restricted: "restricted";
                        not_measured: "not_measured";
                        missing_price: "missing_price";
                        legacy_data: "legacy_data";
                    }>;
                }, z.core.$strict>], "state">;
                source: z.ZodDiscriminatedUnion<[z.ZodObject<{
                    state: z.ZodLiteral<"available">;
                    value: z.ZodObject<{
                        kind: z.ZodEnum<{
                            rovara_ai: "rovara_ai";
                            company_key: "company_key";
                        }>;
                        id: z.ZodString;
                        name: z.ZodString;
                        provider: z.ZodString;
                        connectionRevision: z.ZodString;
                    }, z.core.$strict>;
                }, z.core.$strict>, z.ZodObject<{
                    state: z.ZodLiteral<"unavailable">;
                    reason: z.ZodEnum<{
                        unreadable: "unreadable";
                        not_applicable: "not_applicable";
                        restricted: "restricted";
                        not_measured: "not_measured";
                        missing_price: "missing_price";
                        legacy_data: "legacy_data";
                    }>;
                }, z.core.$strict>], "state">;
                price: z.ZodDiscriminatedUnion<[z.ZodObject<{
                    state: z.ZodLiteral<"available">;
                    value: z.ZodObject<{
                        authority: z.ZodEnum<{
                            gateway: "gateway";
                            local_provider: "local_provider";
                        }>;
                        version: z.ZodString;
                        hash: z.ZodString;
                        fetchedAt: z.ZodISODateTime;
                    }, z.core.$strict>;
                }, z.core.$strict>, z.ZodObject<{
                    state: z.ZodLiteral<"unavailable">;
                    reason: z.ZodEnum<{
                        unreadable: "unreadable";
                        not_applicable: "not_applicable";
                        restricted: "restricted";
                        not_measured: "not_measured";
                        missing_price: "missing_price";
                        legacy_data: "legacy_data";
                    }>;
                }, z.core.$strict>], "state">;
                optionsVersion: z.ZodDiscriminatedUnion<[z.ZodObject<{
                    state: z.ZodLiteral<"available">;
                    value: z.ZodString;
                }, z.core.$strict>, z.ZodObject<{
                    state: z.ZodLiteral<"unavailable">;
                    reason: z.ZodEnum<{
                        unreadable: "unreadable";
                        not_applicable: "not_applicable";
                        restricted: "restricted";
                        not_measured: "not_measured";
                        missing_price: "missing_price";
                        legacy_data: "legacy_data";
                    }>;
                }, z.core.$strict>], "state">;
            }, z.core.$strict>;
        }, z.core.$strict>;
    }, z.core.$strict>, z.ZodObject<{
        state: z.ZodLiteral<"unavailable">;
        reason: z.ZodEnum<{
            unreadable: "unreadable";
            not_applicable: "not_applicable";
            restricted: "restricted";
            not_measured: "not_measured";
            missing_price: "missing_price";
            legacy_data: "legacy_data";
        }>;
    }, z.core.$strict>], "state">;
}, z.core.$strict>;
export type RunUsageSampleV1 = z.infer<typeof RunUsageSampleV1Schema>;
