const orgId = "org_aaaaaaaaaaaaaaaaaaaa";
const av = <T>(value: T) => ({ state: "available", value });
const un = { state: "unavailable", reason: "not_measured" };
const basis = { kind: "default", defaultVersion: av("legacy-dollar-v1"), samples: 0, effectiveSamples: 0, newestSampleAt: un, modelPriced: false, confidence: "low", interval: un };
export const quoteFixture = () => ({ quoteVersion: 2, kind: "comparison", orgId, project: "web", quoteId: "fresh-quote", asOf: "2026-11-18T12:00:00.000Z", expiresAt: "2026-11-18T12:01:00.000Z", inputsDigest: "a".repeat(64), policyRevision: "1", currency: "USD", options: ["QUICK", "FULL"].map(path => ({ path, scope: "whole_task", range: av({ lowMicros: path === "QUICK" ? 1_000_000 : 4_000_000, highMicros: path === "QUICK" ? 3_000_000 : 10_000_000 }), basis, stages: [{ stage: "legacy_aggregate", optional: false, included: true, range: av({ lowMicros: path === "QUICK" ? 1_000_000 : 4_000_000, highMicros: path === "QUICK" ? 3_000_000 : 10_000_000 }), basis, model: un, source: un, price: un }], planningAllowanceMicros: av(path === "QUICK" ? 2_000_000 : 6_000_000), initialHoldMicros: un, limits: [], limitCoverage: "partial", firstBindingLimit: un, notices: ["path_may_escalate", "legacy_dollar_default", "optional_cost_unavailable", "compute_excluded", "limits_partial"] })) });
/**
 * A quote as Code sends it once each task is priced from its own plan (Code PR 1832): Quick is priced whole (from the files the text names; `quickHighMicros`), and Full carries only its planning price: its plan stage is included and
 * its build, test and review stages are not (`included: false`, no range). `range` is the planning price, and `planningAllowanceMicros` is the limit the task starts with.
 */
export const plannedQuoteFixture = (quickHighMicros = 3_000_000) => {
 const raw = quoteFixture(), planning = { lowMicros: 300_000, highMicros: 600_000 };
 const quick = raw.options[0]!, full = raw.options[1]!;
 const set = (option: typeof quick, range: { lowMicros: number; highMicros: number }, stages: unknown[], allowance: number) => Object.assign(option, { range: av(range), stages, planningAllowanceMicros: av(allowance) });
 set(quick, { lowMicros: Math.round(quickHighMicros / 3), highMicros: quickHighMicros }, [{ ...quick.stages[0]!, range: av({ lowMicros: Math.round(quickHighMicros / 3), highMicros: quickHighMicros }) }], quickHighMicros * 2);
 const stage = (name: string, included: boolean) => ({ ...full.stages[0]!, stage: name, included, range: included ? av(planning) : un });
 set(full, planning, [stage("plan", true), stage("build", false), stage("test", false), stage("review", false)], 1_200_000);
 return raw;
};
