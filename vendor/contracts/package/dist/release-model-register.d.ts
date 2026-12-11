export declare const RELEASE_ENVIRONMENTS: readonly ["beta", "production"];
export type ReleaseRegisterEnv = (typeof RELEASE_ENVIRONMENTS)[number];
/** The variable Rovara's own release (beta or production) sets on the broker and the dispatcher: the one thing that says "this is a Rovara hosted environment". A self-hosted install of public Code never carries it. */
export declare const RELEASE_ENVIRONMENT_VARIABLE = "ROVARA_RELEASE_ENVIRONMENT";
/** The Rovara release environment the hosted function runs in (beta or production), or undefined on a self-hosted install, where the register has no say. Any other value is read as none. */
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
    readonly environments: Readonly<Record<ReleaseRegisterEnv, {
        readonly offered: boolean;
        readonly hold?: string;
    }>>;
}
export interface ReleaseModelRegister {
    readonly schema: 1;
    readonly version: string;
    readonly defaults: Readonly<Record<ReleaseRegisterEnv, Readonly<Record<ReleaseRegisterStep, string>>>>;
    readonly models: readonly ReleaseRegisterModel[];
}
export declare const RELEASE_MODEL_REGISTER: ReleaseModelRegister;
/** Every way a register can break its own rules, in words; empty when it holds. */
export declare function releaseRegisterProblems(register?: ReleaseModelRegister): string[];
/** Why a model may not be a default, or undefined when it may: it must be qualified or provisional, with complete or flat prices. */
export declare function defaultRefusal(model: Pick<ReleaseRegisterModel, "price" | "qualification">): string | undefined;
/** The held model names of an environment, in register order: the value of the gateway's disabled list, or undefined when nothing is held. */
export declare function releaseHeldModels(env: ReleaseRegisterEnv, register?: ReleaseModelRegister): string | undefined;
/** The model names an environment offers from the built-in lists, in register order. */
export declare function releaseOfferedModels(env: ReleaseRegisterEnv, register?: ReleaseModelRegister): string[];
/**
 * The install default model the hosted functions run with (ROVARA_CORE_AGENT_MODEL): what a release writes into the stack, from the register, for the step that runs most of a task (`build`).
 * Throws when the register's own rules are broken, so a release never writes a default the rules refuse.
 */
export declare function releaseInstallDefaultModel(env: ReleaseRegisterEnv, register?: ReleaseModelRegister): string;
/**
 * What the broker and the dispatcher do with the install default they were given. A model the register does not name is left alone (an install may run its own gateway and models). A model the register names that may not be
 * a default (unqualified, held, unchecked prices) is replaced by the register's default, which must be the same on every environment: a hand-set default cannot keep an unqualified model in place. Returns `undefined` when
 * nothing is set or nothing changes; throws when it must replace and the environments disagree (the install cannot tell which default is its own).
 */
export declare function installDefaultReplacement(current: string | undefined, register?: ReleaseModelRegister): {
    readonly replaced: string;
    readonly by: string;
    readonly why: string;
} | undefined;
