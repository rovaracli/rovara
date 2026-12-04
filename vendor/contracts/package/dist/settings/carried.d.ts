/**
 * F1 lane L1a-0 / L1a-1: the "carried by" column. An upgrade (agentx upgrade / deploy of a named environment, `agentx upgrade --export`, and the production release pipeline) names the
 * parameters it supplies; what happens to a parameter it does NOT name used to depend on the ENGINE (the L1a-0 finding):
 *  - templates engine (packages/cli/src/deploy/templates-engine.ts, the release packages): CreateChangeSet got ONLY the supplied keys, so an omitted parameter RESET to the template's default;
 *  - cdk engine (cdk-engine.ts): `cdk deploy --parameters` gets only the supplied keys and the CDK CLI sends every other parameter as UsePreviousValue, so an omitted parameter was CARRIED;
 *  - the production release pipeline (scripts/release-production.ts, legacy stack names): `cdk deploy` as well, so every parameter it does not name was CARRIED.
 * L1a-1 gives every engine ONE rule (packages/cli/src/deploy/carry.ts): a parameter an upgrade does not supply KEEPS ITS DEPLOYED VALUE when the stack holds one and the new template still
 * declares it. The templates engine and the upgrade bundle now send UsePreviousValue for it; the cdk engine and the production release always did. Each row still says which mechanism
 * SUPPLIES its value on an upgrade, and the condition under which that mechanism supplies nothing (the deployed value is then carried, never reset).
 * tests/contract/settings-carry.test.ts pins the table, and the two engine tests (templates-engine.test.ts, cdk-engine.test.ts) pin each engine to the rule.
 */
import type { CarriedByKind } from "./types.js";
export interface CarriedBy {
    /** What supplies the value on an upgrade, and where it reads it from. */
    readonly supplies: string;
    /** What happens when it supplies nothing: since L1a-1 the deployed value is carried on every engine (deploy/carry.ts), except for the one case the text names. */
    readonly resetCondition: string;
}
export declare const CARRIED_BY: Readonly<Record<CarriedByKind, CarriedBy>>;
/** What each engine does with a parameter an upgrade does not name: the same for all three (the one carry rule, deploy/carry.ts). The tests in tests/contract/settings-carry.test.ts hold these words to the engines. */
export declare const OMITTED_PARAMETER_BY_ENGINE: {
    readonly templates: "is carried (templates-engine.ts sends UsePreviousValue for every deployed parameter the release's template declares and the deploy does not name)";
    readonly cdk: "is carried (cdk-engine.ts sends only the supplied keys with --parameters; the CDK CLI sends the rest as UsePreviousValue)";
    readonly productionRelease: "is carried (scripts/release-production.ts names only its own keys; cdk deploy sends the rest as UsePreviousValue)";
};
