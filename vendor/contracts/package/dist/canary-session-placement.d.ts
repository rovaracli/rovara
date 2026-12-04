/**
 * CANARY-SESSION (arch ruling 2026-11-25): the four stack parameters of the beta canary's session function are PLACEMENT configuration, not a rollout flag and not a customer setting. They say WHICH
 * account holds the fixture function and who it may mint a session for; the function exists only while all four are given with the environment `beta`. Each row below is what F1's install layer
 * carries for a parameter (install layer, operator-only, not customer-facing, "beta only"), so a generated parameter list, the upgrade carry rule and the docs all
 * read ONE place; infra/lib/canary-session.ts declares its parameters from these rows.
 *
 * F1 has landed: each parameter also has an install row in packages/contracts/src/settings/install-rows.ts (part control-plane, declaredIn legacy, class operator, empty default, carried by nothing: an upgrade never names it).
 * Those rows read their pattern and words from THESE rows, which keep what the install rows have no field for (`class: "placement"`, what could derive the value, why it is a parameter anyway).
 */
/** The only stage the function may exist in. */
export declare const CANARY_SESSION_PLACEMENT_STAGE = "beta";
/**
 * The canary stack's step role is named `<canary stack name>-step-role`, and the beta canary stack's name ends `-beta-canary`: so the role's name ends `-beta-canary-step-role`. Only that ending is written here
 * (the stack's full name belongs to the other repository: this public file never repeats it); a role of production's canary or of another environment cannot match. The role's account is the beta account.
 */
export declare const CANARY_SESSION_STEP_ROLE_SUFFIX = "-beta-canary-step-role";
export type CanarySessionDerivable = "no" | "partly" | "yes";
export interface PlacementRow {
    /** The CloudFormation parameter of the control plane (the legacy layout only). */
    readonly parameter: string;
    readonly part: "control-plane";
    readonly layer: "install";
    readonly class: "placement";
    readonly audience: "operator";
    readonly customerFacing: false;
    readonly availability: "beta only";
    /**
     * An upgrade keeps the deployed value: the legacy deployment's release (`cdk deploy`) keeps every parameter it is not given, and refuses to send these (scripts/release-production.ts). The CLI's
     * OPERATOR_PARAMETERS is for named environments, whose templates never declare them, so they are not listed there. Production's value is always empty.
     */
    readonly carriedOnUpgrade: true;
    /** Whether the value could be read from something the stack already has, and why it is a parameter anyway. */
    readonly derivable: CanarySessionDerivable;
    readonly derivation: string;
    /** The CloudFormation AllowedPattern: empty, or the one shape the value may have. */
    readonly pattern: string;
    readonly description: string;
}
export declare const CANARY_SESSION_PLACEMENT_ROWS: readonly PlacementRow[];
export declare const CANARY_SESSION_PLACEMENT_PARAMETERS: readonly string[];
/** The parameter that decides: production's release refuses a control plane that holds it non-empty. */
export declare const CANARY_SESSION_PLACEMENT_ENVIRONMENT_PARAMETER = "CanarySessionPlacementEnvironment";
