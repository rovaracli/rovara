import { z } from "zod";
/** The TC-1 `src` claim that marks nightly upkeep AI (Cloud: model-gateway-token.ts WORK_ORIGINS, upkeep-cap.ts UPKEEP_ORIGIN). */
export declare const UPKEEP_ORIGIN: "nightly";
/** The scheduler target kind of a project's upkeep night (the nightly TEST run has its own, `nightly`). */
export declare const UPKEEP_TARGET_KIND: "upkeep";
/** The default upkeep cap, shown by the setup page; the gateway holds the real number. */
export declare const UPKEEP_DEFAULT_MONTH_USD = 25;
/**
 * L4-SR1 (nightly wiki refresh): the gateway's cap READ. Code never starts nightly AI on a guess that the upkeep cap is enforced: it starts only while the gateway itself says so for THIS company, project and month.
 * A service read, the same family as the offered-models read (broker `offered-models-http.ts`): `GET <gateway>/v1/service/companies/<company>/upkeep/<project>` with a service token (aud `UPKEEP_CAP_AUDIENCE`),
 * answering `UpkeepCapReadSchema`. Anything else (no route, 404, a bad answer, a late one, another month or project) is "not known", and nothing is started.
 */
export declare const UPKEEP_CAP_AUDIENCE: "rovara-model-gateway-upkeep-cap";
/** What the gateway says of one project's nightly upkeep cap (`company` echoes the company the token named: Code refuses an answer for another): `enforced` is always true (a gateway that does not hold the cap does not answer); `limitMicros` is the effective `upkeep_month` limit (the default when none was set, 0 = no upkeep spend); `spentMicros` is what finished upkeep calls cost this month. */
export declare const UpkeepCapReadSchema: z.ZodObject<{
    version: z.ZodLiteral<1>;
    company: z.ZodString;
    project: z.ZodString;
    month: z.ZodString;
    enforced: z.ZodLiteral<true>;
    limitMicros: z.ZodNumber;
    spentMicros: z.ZodNumber;
}, z.core.$strict>;
export type UpkeepCapRead = z.infer<typeof UpkeepCapReadSchema>;
/** The header the gateway names the pause reason in. */
export declare const UPKEEP_PAUSE_HEADER: "x-rovara-upkeep-pause";
export declare const UPKEEP_PAUSE_REASONS: readonly ["no_budget", "monthly_limit", "cost_too_high"];
export declare const UpkeepPauseReasonSchema: z.ZodEnum<{
    no_budget: "no_budget";
    monthly_limit: "monthly_limit";
    cost_too_high: "cost_too_high";
}>;
export type UpkeepPauseReason = z.infer<typeof UpkeepPauseReasonSchema>;
/** The gateway's fixed sentences (Cloud `UPKEEP_PAUSE_MESSAGES`). A refused call's text is matched against these, never parsed. */
export declare const UPKEEP_PAUSE_MESSAGES: Readonly<Record<UpkeepPauseReason, string>>;
/** The pause a refused call names, read from its fixed sentence (a worker only has the provider's text). Anything else is not a pause. */
export declare function upkeepPauseReasonOfText(text: unknown): UpkeepPauseReason | undefined;
/** The pause a gateway answer names: 422, error type `upkeep_paused` and a header that is one of the reasons. A 503 (an unreadable limit) and every other answer is not a pause. */
export declare function upkeepPauseReasonOfAnswer(answer: {
    status: number;
    code?: unknown;
    header?: unknown;
}): UpkeepPauseReason | undefined;
/** What the admins' notice says (the line under the project's name). Fixed words; the project name is the only variable and goes through `oneLine` where it is shown. */
export declare const UPKEEP_NOTICE_WORDS: Readonly<Record<UpkeepPauseReason, string>>;
/** The UTC month an upkeep pause is deduped by, `YYYY-MM`. */
export declare const UpkeepMonthSchema: z.ZodString;
export declare const upkeepMonthOf: (ms: number) => string;
/** The identity of one admins' notice: company, project, month and reason. Two pauses with the same identity are one notice. */
export declare function upkeepNoticeId(parts: {
    orgId: string;
    project: string;
    month: string;
    reason: UpkeepPauseReason;
}): string;
/** The pending row's subject id for an upkeep notice (the place a session id has on a task's row): `upkeep-<month>-<reason>-<project>`, which no session id looks like. */
export declare const upkeepSubjectId: (parts: {
    project: string;
    month: string;
    reason: UpkeepPauseReason;
}) => string;
/** The parts of an upkeep subject id, or undefined when it is not one (a session id is never read as one). */
export declare function upkeepSubjectOf(subjectId: string): {
    month: string;
    reason: UpkeepPauseReason;
    project: string;
} | undefined;
/** Where a night ended (the audit and the setup page's one line). Fixed words, never repository text. */
export declare const UPKEEP_NIGHT_OUTCOMES: readonly ["off", "nothing_changed", "ran", "paused", "no_cost_cap", "needs_ai_key", "busy", "failed"];
export type UpkeepNightOutcome = (typeof UPKEEP_NIGHT_OUTCOMES)[number];
/** The route, under a project. Hosted and laptop serve the same path and answers. GET: any role on the project reads. PUT: a live company owner or admin, or the project's administrator, switches it. */
export declare const UPKEEP_ROUTE: {
    readonly method: "GET and PUT";
    readonly path: "/v1/app/projects/{project}/upkeep";
};
/**
 * L4-P2 (owner DEC 254zzt, option A "two locks"). Rovara's automatic runs (the free re-check at task start, the nightly check, and in P2 the AI kinds) need BOTH:
 *   1. the operator's CEILING: the stack parameter `CoreSystemRuns` covers the company (an install decision, never a customer's); and
 *   2. the company's own CONSENT: a stored, audited row written only by a LIVE company owner or admin.
 * Effective system runs = ceiling AND consent. The ceiling alone never runs anything and the consent alone never overrides the ceiling.
 * The project's upkeep switch is a third, narrower choice (maintainers may toggle it); it is only meaningful while system runs are effective.
 */
export declare const SYSTEM_RUNS_CONSENT_AUDIT: "system_runs.consent_set";
/** Fixed words of the consent step (nothing a caller sent is echoed). */
export declare const SYSTEM_RUNS_CONSENT_WORDS: {
    readonly notAllowed: "Only company owners and admins can allow or stop Rovara's automatic runs for the company.";
    readonly needsConsent: "A company owner or admin has to allow Rovara's automatic runs for the company first.";
    readonly contradiction: "Rovara's automatic runs cannot be stopped and nightly upkeep switched on in the same step.";
};
/**
 * The switch's body: strict, a request id (one act per id AND choice) and the choice. Nothing else can come from a client (the cap lives in the gateway, never in this body).
 * `allowSystemRuns` (optional) is the SETUP step: a live company owner or admin sets the company's consent AND the project's switch (`on`) in ONE transaction, with an audit record for each. Absent: only the project's
 * switch changes (a maintainer may), and turning it ON needs the company's consent already given. `allowSystemRuns: false` with `on: true` is refused.
 */
export declare const UpkeepSwitchBodySchema: z.ZodObject<{
    requestId: z.ZodString;
    on: z.ZodBoolean;
    allowSystemRuns: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>;
export type UpkeepSwitchBody = z.infer<typeof UpkeepSwitchBodySchema>;
/**
 * The monthly upkeep cap as the page shows it. `monthlyUsd` is read from the gateway's limit when the host has a read for it; where it has none it is `null` (never a guess, never a number stored in Code; the
 * page then shows "set on Spending limits"). `canRaise` is true only for a live company owner or admin.
 */
export declare const UpkeepCapSchema: z.ZodObject<{
    monthlyUsd: z.ZodNullable<z.ZodNumber>;
    canRaise: z.ZodBoolean;
}, z.core.$strict>;
export type UpkeepCap = z.infer<typeof UpkeepCapSchema>;
/**
 * L4-SR1: what nightly upkeep spent on this project this UTC month, for the page's "Nightly upkeep: $X of $Y" line ($Y is `cap.monthlyUsd`). Only people who manage the project get it (as the cap). It is built from
 * the settled cost of each finished nightly run, as the install's own cost ledger booked it: `spentUsd` counts the runs whose cost is KNOWN; a run whose cost is not known (no price, another currency, no usage
 * booked) is counted in `unknownRuns` and adds nothing, so when `unknownRuns` is more than 0 `spentUsd` is a floor ("at least"), never a made-up number and never a quiet zero.
 */
export declare const UpkeepSpendSchema: z.ZodObject<{
    month: z.ZodString;
    spentUsd: z.ZodNumber;
    runs: z.ZodNumber;
    unknownRuns: z.ZodNumber;
}, z.core.$strict>;
export type UpkeepSpend = z.infer<typeof UpkeepSpendSchema>;
/**
 * What GET and PUT answer.
 *   enabled              the PROJECT's switch (off by default).
 *   canManage            the caller may change the project's switch: a live company owner or admin, or the project's administrator.
 *   available            the operator CEILING covers this company, so nightly runs can happen here. False: the page says "Nightly upkeep isn't available on this Rovara yet" and a change is refused.
 *   systemRunsOn         EFFECTIVE system runs: the ceiling AND the company's consent (what actually runs now).
 *   canEnableSystemRuns  the caller may set the company's consent (a live company owner or admin) and the ceiling is on (there is something to consent to).
 *   cap                  see `UpkeepCapSchema`.
 *   paused               (L4-U5, managers only) nightly upkeep is paused right now and why; see the schema.
 */
export declare const UpkeepViewSchema: z.ZodObject<{
    enabled: z.ZodBoolean;
    canManage: z.ZodBoolean;
    available: z.ZodBoolean;
    systemRunsOn: z.ZodBoolean;
    canEnableSystemRuns: z.ZodBoolean;
    cap: z.ZodObject<{
        monthlyUsd: z.ZodNullable<z.ZodNumber>;
        canRaise: z.ZodBoolean;
    }, z.core.$strict>;
    spend: z.ZodOptional<z.ZodObject<{
        month: z.ZodString;
        spentUsd: z.ZodNumber;
        runs: z.ZodNumber;
        unknownRuns: z.ZodNumber;
    }, z.core.$strict>>;
    paused: z.ZodOptional<z.ZodObject<{
        reason: z.ZodEnum<{
            no_budget: "no_budget";
            monthly_limit: "monthly_limit";
            cost_too_high: "cost_too_high";
        }>;
        month: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type UpkeepView = z.infer<typeof UpkeepViewSchema>;
/**
 * The company-level route for the consent itself: a live company owner or admin reads it (GET) and allows or withdraws it (PUT). Hosted only, a page session only (a script token never reaches it).
 * ALLOWING (`allowed: true`) needs the live owner or admin role and the operator's ceiling (DEC 254zzz73: no step-up). WITHDRAWING (`allowed: false`) needs only the live owner or admin role (turning off must be easy), works while the operator's ceiling is off, writes one audit record
 * (`SYSTEM_RUNS_CONSENT_AUDIT`) before the row, and leaves every project's own switch exactly as it is (they read as off while the consent is off). Future runs stop at once: the effective gate is read on every use.
 */
export declare const SYSTEM_RUNS_ROUTE: {
    readonly method: "GET and PUT";
    readonly path: "/v1/app/company/system-runs";
};
/** The PUT body: strict, a request id (one act per id AND choice) and the choice. */
export declare const SystemRunsBodySchema: z.ZodObject<{
    requestId: z.ZodString;
    allowed: z.ZodBoolean;
}, z.core.$strict>;
export type SystemRunsBody = z.infer<typeof SystemRunsBodySchema>;
/**
 * What GET and PUT answer. `available`: the operator ceiling covers this company (false: nothing can be allowed yet, a withdrawal still works). `allowed`: the company's own stored consent. `systemRunsOn`:
 * EFFECTIVE (ceiling AND consent, read now), the same number as the project upkeep view's.
 */
export declare const SystemRunsViewSchema: z.ZodObject<{
    available: z.ZodBoolean;
    allowed: z.ZodBoolean;
    systemRunsOn: z.ZodBoolean;
}, z.core.$strict>;
export type SystemRunsView = z.infer<typeof SystemRunsViewSchema>;
