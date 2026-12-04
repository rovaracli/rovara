import { type OrgId } from "./browser-ids.js";
export interface WikiKey {
    pk: string;
    sk: string;
}
/** The one partition of a project's wiki in a company: `ORG#<company>#WIKI#<project>`. The company purge removes it by its `ORG#<company>#` prefix. */
export declare function wikiPartition(orgId: OrgId, project: string): string;
/** Sort-key families inside a project's wiki partition. */
export declare const WIKI_SK: {
    readonly page: "PAGE#";
    readonly body: "BODY#";
    readonly note: "NOTE#";
    readonly flag: "FLAG#";
    readonly build: "BUILD#";
    readonly answer: "ANSWER#";
};
/** A page's index row (small: title, summary, repos, counts) and its body row (blocks and claims), written together. */
export declare const wikiPageKey: (orgId: OrgId, project: string, page: string) => WikiKey;
export declare const wikiBodyKey: (orgId: OrgId, project: string, page: string) => WikiKey;
export declare const wikiNoteKey: (orgId: OrgId, project: string, page: string, noteId: string) => WikiKey;
export declare const wikiFlagKey: (orgId: OrgId, project: string, page: string, flagId: string) => WikiKey;
export declare const wikiBuildKey: (orgId: OrgId, project: string, buildId: string) => WikiKey;
export declare const wikiAnswerKey: (orgId: OrgId, project: string, answerId: string) => WikiKey;
export declare function wikiRowKey(orgId: OrgId, project: string, sk: string): WikiKey;
