/** The variable Rovara's own release (beta or production) sets on the broker and the dispatcher: the one thing that says "this is a Rovara hosted environment". A self-hosted install of public Code never carries it. */
export declare const RELEASE_ENVIRONMENT_VARIABLE = "ROVARA_RELEASE_ENVIRONMENT";
/** The Rovara release environments. They share this policy; the names are only for telling a hosted function from a self-hosted install. */
export declare const RELEASE_ENVIRONMENTS: readonly ["beta", "production"];
export type ReleaseRegisterEnv = (typeof RELEASE_ENVIRONMENTS)[number];
/** The Rovara release environment the hosted function runs in (beta or production), or undefined on a self-hosted install, where the policy has no say. Any other value is read as none. */
export declare function hostedReleaseEnvironment(env: Record<string, string | undefined>): ReleaseRegisterEnv | undefined;
export declare const RELEASE_STEPS: readonly ["plan", "build", "security_review", "plan_check", "code_review"];
export type ReleaseRegisterStep = (typeof RELEASE_STEPS)[number];
export declare const RELEASE_PRICE_STATUSES: readonly ["complete", "flat", "unchecked"];
export declare const RELEASE_QUALIFICATION_STATUSES: readonly ["qualified", "provisional", "unqualified", "held"];
export interface ReleaseRegisterModel {
    readonly id: string;
    readonly bedrockId: string;
    readonly name: string;
    readonly price: {
        readonly status: (typeof RELEASE_PRICE_STATUSES)[number];
        readonly source: string;
    };
    readonly qualification: {
        readonly status: (typeof RELEASE_QUALIFICATION_STATUSES)[number];
        readonly source: string;
        readonly runId?: string;
    };
    /** Why the model is not offered. Absent: it is offered. The same on every environment. */
    readonly hold?: string;
}
/** A model's stop-gap rating: `order` is its typed strength tier (0 strongest) and `jobs` the band it holds for each checking job. A "light" model may point things out but may not block. */
export type PolicyRatingBands = Readonly<Partial<Record<"plan_check" | "code_review" | "security_review" | "build" | "quick", "full" | "light" | "none">>>;
export interface PolicyRating {
    readonly order: number;
    readonly jobs: PolicyRatingBands;
}
export interface ReleaseModelRegister {
    readonly schema: 2;
    readonly version: string;
    /** The default model for each step, the same on every environment. */
    readonly defaults: Readonly<Record<ReleaseRegisterStep, string>>;
    readonly models: readonly ReleaseRegisterModel[];
    /** The day the stop-gap ratings were written, and the ratings by canonical model name (no region, maker prefix, date or `-v1:0`; dots become dashes). NOT MEASURED: a first guess from vendor pages and price tiers. */
    readonly ratingsAsOf: string;
    readonly ratings: Readonly<Record<string, PolicyRating>>;
}
export declare const RELEASE_MODEL_REGISTER: ReleaseModelRegister;
/** Every way a policy can break its own rules, in words; empty when it holds. */
export declare function releaseRegisterProblems(register?: ReleaseModelRegister): string[];
/** Why a model may not be a default, or undefined when it may: it must be qualified or provisional, with complete or flat prices. */
export declare function defaultRefusal(model: Pick<ReleaseRegisterModel, "price" | "qualification">): string | undefined;
/** The held model names, in policy order: the value of the gateway's disabled list, or undefined when nothing is held. */
export declare function releaseHeldModels(register?: ReleaseModelRegister): string | undefined;
/** The model names the policy offers from the built-in lists, in policy order. */
export declare function releaseOfferedModels(register?: ReleaseModelRegister): string[];
/**
 * The built-in allow-lists the gateway stack and the gateway process start from, derived from the policy rows in order: `claude` is `<name>=<profile id>` for each Claude profile, `converse` the same for every other model.
 * (A held model stays in them: the disabled list, not the seed list, holds it back, so turning a model on is one change to its row.)
 */
export declare function releaseSeedLists(register?: ReleaseModelRegister): {
    claude: string;
    converse: string;
};
/** The models priced at one rate across the whole context window (price.status flat): what the gateway's price tiers read. */
export declare function releaseFlatPricedModels(register?: ReleaseModelRegister): string[];
/**
 * The install default model the hosted functions run with (ROVARA_CORE_AGENT_MODEL): what a release writes into the stack, for the step that runs most of a task (`build`).
 * Throws when the policy's own rules are broken, so a release never writes a default the rules refuse.
 */
export declare function releaseInstallDefaultModel(register?: ReleaseModelRegister): string;
/**
 * What the broker and the dispatcher do with the install default they were given. A model the policy does not name is left alone (an install may run its own gateway and models). A model the policy names that may not be
 * a default (unqualified, held, unchecked prices) is replaced by the policy's default: a hand-set default cannot keep an unqualified model in place. Returns `undefined` when nothing is set or nothing changes.
 */
export declare function installDefaultReplacement(current: string | undefined, register?: ReleaseModelRegister): {
    readonly replaced: string;
    readonly by: string;
    readonly why: string;
} | undefined;
