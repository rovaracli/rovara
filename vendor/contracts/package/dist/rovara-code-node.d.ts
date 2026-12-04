import type { MergeTrackingItem } from "./rovara-code.js";
/**
 * The digest of what a merge decision depends on: every field of a tracking item except `observedAt`, `version` and the digest itself, hashed as
 * canonical JSON (key order does not matter). The item is written only when this changes, so a pass that saw nothing new writes nothing.
 */
export declare function mergeTrackingDecisionDigest(item: Omit<MergeTrackingItem, "decisionDigest" | "observedAt" | "version"> & Partial<Pick<MergeTrackingItem, "decisionDigest" | "observedAt" | "version">>): string;
