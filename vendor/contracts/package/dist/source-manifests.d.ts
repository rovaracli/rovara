import { type SourceManifest } from "./source-connector.js";
export declare const SLACK_MANIFEST: SourceManifest;
export declare const LINEAR_MANIFEST: SourceManifest;
/** Jira Cloud. The sign-in is ONE method (owner decision 2026-12-13: limited, least privilege): see J0-JIRA-SPIKE-1213.md for why this one. */
export declare const JIRA_MANIFEST: SourceManifest;
/** Every manifest Rovara ships, checked once when this module loads: a malformed manifest fails the build's first test, never a customer's screen. */
export declare const SOURCE_MANIFESTS: readonly SourceManifest[];
