import { type ScheduleEntry } from "./scheduler.js";
import type { DocumentChange, DocumentChangeFeed } from "./document-store.js";
/** The prefix of every company-scoped partition key. The letters are the scheme Cloud already stores; Code keeps them. */
export declare const COMPANY_KEY_PREFIX = "ORG#";
/** The company id Code uses when it runs alone. Cloud ids look like `org_<20 base-36 characters>`; this one has the same shape. */
export declare const IMPLICIT_COMPANY_ID = "org_00000000000000000000";
/** `ORG#<company>#<name>`: the partition key (or key prefix) for one named thing inside one company. */
export declare function companyScoped(companyId: string, name: string): string;
/** The company a scoped partition key belongs to, or undefined for a key that is not company-scoped. */
export declare function companyOfKey(partitionKey: string): string | undefined;
/** Ownership of a committed change. A present but invalid or contradictory owner is never legacy data; a change that names no owner has none (#1650). */
export declare function companyOfChange(change: DocumentChange): string | undefined;
/** Company-bound view of an install-wide feed. Reports ambiguity without exposing any row or claimed company. */
export declare function companyChangeFeed(feed: DocumentChangeFeed, companyId: string, onAmbiguous?: (event: "company_change.ambiguous") => void): DocumentChangeFeed;
/** Shared runtime refusal before a scheduler stores or reads an entry. */
export declare function checkScheduleCompany(entry: ScheduleEntry): void;
