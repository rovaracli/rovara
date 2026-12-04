import { type OrgId } from "./browser-ids.js";
/** A task's start as the report keys it: `Date.prototype.toISOString`'s form, so text order is time order. */
export declare const REPORT_INSTANT: RegExp;
export interface ReportKey {
    pk: string;
    sk: string;
}
/** The one partition of a company's report records: `ORG#<company>#REPORT`. */
export declare function reportPartition(orgId: OrgId): string;
/** Sort-key families inside the company's report partition. */
export declare const REPORT_SK: {
    readonly feature: "FEATURE#";
    readonly featureName: "FNAME#";
    readonly taskFeature: "TASKFEAT#";
    readonly task: "TASK#";
};
/** A feature's record. */
export declare const reportFeatureKey: (orgId: OrgId, featureId: string) => ReportKey;
/** The row that holds a feature's name (lower case) so two features of one company never share a name. */
export declare const reportFeatureNameKey: (orgId: OrgId, lowerName: string) => ReportKey;
/** The feature a task is filed under (or filed under no feature on purpose). */
export declare const reportTaskFeatureKey: (orgId: OrgId, taskId: string) => ReportKey;
/** A task's report row: the start time first, so one range read of the partition is "the tasks that started in this range". */
export declare const reportTaskKey: (orgId: OrgId, startedAt: string, taskId: string) => ReportKey;
/** The part of a task row's sort key after `TASK#` (a read position): `<startedAt>#<taskId>`. */
export declare const REPORT_TASK_POSITION: RegExp;
