import { z } from "zod";
import type { RovaraCheckPayload } from "../rovara-check.js";
import { type HostAccount, type HostScope, type PluginKind, type ReadBudget, type RepositoryRef, type UntrustedText } from "./common.js";
export declare const GIT_CREDENTIAL_KINDS: readonly ["token", "basic", "ssh-key", "helper"];
export declare const GitCredentialKindSchema: z.ZodEnum<{
    token: "token";
    basic: "basic";
    helper: "helper";
    "ssh-key": "ssh-key";
}>;
export type GitCredentialKind = z.infer<typeof GitCredentialKindSchema>;
/** The kinds every worker takes: the wire shapes `{username, password}` and `{token}`. A worker that says nothing about kinds takes these and no others. */
export declare const LEGACY_WORKER_CREDENTIAL_KINDS: readonly GitCredentialKind[];
/**
 * The feature a worker lists on /ping when it takes a credential kind beyond the legacy two (today: an ssh key, `ssh-key`). Without it the broker neither dispatches a repository whose host
 * hands out such a kind nor sends one at the exchange (plug-in foundations P8). A kind no worker takes yet (`helper`) is never sent.
 */
export declare const WORKER_CREDENTIAL_KINDS_FEATURE: "repository.credentialKinds.v1";
/** The request header a worker sends at `/repository-credentials` to say which kinds it takes: a comma-separated list. Absent or unreadable means the legacy two. */
export declare const WORKER_CREDENTIAL_KINDS_HEADER = "x-agentx-credential-kinds";
/** The kinds a worker with these /ping features takes. */
export declare function credentialKindsOfWorkerFeatures(features: readonly string[]): GitCredentialKind[];
/** The kinds a request header names. Unknown names are dropped, the list is bounded, and a header that is missing or empty names the legacy two (never more than was said). */
export declare function parseWorkerCredentialKindsHeader(value: string | undefined): GitCredentialKind[];
/** The kinds a worker can be sent on the wire: the legacy two and an ssh key. A `helper` has no wire shape, so it is never sent and never asked of a worker. */
export declare const SENDABLE_WORKER_CREDENTIAL_KINDS: readonly GitCredentialKind[];
/** Whether a kind is one the exchange can send; the dispatcher requires the worker's feature only for these. */
export declare const credentialKindIsSendable: (kind: string) => boolean;
/** Whether a credential kind needs the worker feature (every kind beyond the legacy two does). */
export declare function credentialKindNeedsWorkerFeature(kind: string): boolean;
export declare const CodeHostCapabilitiesSchema: z.ZodObject<{
    drafts: z.ZodBoolean;
    threadedComments: z.ZodBoolean;
    requiredApprovals: z.ZodBoolean;
    codeOwners: z.ZodBoolean;
    webhooks: z.ZodBoolean;
    rerunChecks: z.ZodBoolean;
    perPersonCredentials: z.ZodBoolean;
    merge: z.ZodBoolean;
    markReady: z.ZodBoolean;
    requestReviewers: z.ZodBoolean;
    credentialKinds: z.ZodArray<z.ZodEnum<{
        token: "token";
        basic: "basic";
        helper: "helper";
        "ssh-key": "ssh-key";
    }>>;
}, z.core.$strict>;
export type CodeHostCapabilities = z.infer<typeof CodeHostCapabilitiesSchema>;
/** `private`: whether only the company's own people can read the repository (absent: the host did not say, which callers treat as not private). */
export declare const RepositoryIdentitySchema: z.ZodObject<{
    id: z.ZodString;
    fullName: z.ZodString;
    defaultBranch: z.ZodOptional<z.ZodString>;
    private: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>;
export type RepositoryIdentity = z.infer<typeof RepositoryIdentitySchema>;
/**
 * What a person may do at a repository, in four levels. This is the mapping target: a host maps ITS OWN levels to these four (a host with a "maintain" or "triage" level maps it to the nearest
 * one below which it cannot do harm: `write` only when the person may push to the target branch, else `read`), and the core never reads a host's own words. `write` and `admin` may approve a merge.
 */
export declare const HostPermissionSchema: z.ZodEnum<{
    none: "none";
    read: "read";
    write: "write";
    admin: "admin";
}>;
export type HostPermission = z.infer<typeof HostPermissionSchema>;
/** What kind of account it is, in Rovara's words: a `person`, a `bot` (an automation account) or `other` (an organization, an unknown kind). A host maps its own account types to these three; only a `person` can approve. */
export declare const HOST_ACCOUNT_KINDS: readonly ["person", "bot", "other"];
export declare const HostAccountKindSchema: z.ZodEnum<{
    other: "other";
    person: "person";
    bot: "bot";
}>;
export type HostAccountKind = z.infer<typeof HostAccountKindSchema>;
/** What a person may do at the repository, and what kind of account it is. */
export declare const HostStandingSchema: z.ZodObject<{
    permission: z.ZodEnum<{
        none: "none";
        read: "read";
        write: "write";
        admin: "admin";
    }>;
    accountType: z.ZodOptional<z.ZodEnum<{
        other: "other";
        person: "person";
        bot: "bot";
    }>>;
}, z.core.$strict>;
export type HostStanding = z.infer<typeof HostStandingSchema>;
/** The git credential helpers a worker may be told to use, by name. Never a command: git runs a helper that starts with `!` through a shell. */
export declare const GIT_CREDENTIAL_HELPERS: readonly ["aws-codecommit"];
export declare const GitCredentialHelperSchema: z.ZodEnum<{
    "aws-codecommit": "aws-codecommit";
}>;
/** A credential handed to a worker lives at most this long (GitHub's installation tokens last an hour). */
export declare const GIT_CREDENTIAL_MAX_LIFETIME_MS: number;
/** An OpenSSH-format private key (never printed or logged; it goes to a file only the worker's user can read). */
export declare const SshPrivateKeySchema: z.ZodString;
/**
 * Where an ssh credential clones and pushes: `ssh://[user@]host[:port]/path`. The host starts with a letter or digit, so it can never be read as an ssh option, and the path has no
 * space, quote or `$`, so it can never be read by the remote shell as more than a path.
 */
export declare const SshRemoteUrlSchema: z.ZodString;
/**
 * The host keys the ssh server is trusted under, as `known_hosts` lines (plain host patterns, no marker, no hashed host). The worker pins them and never accepts an unknown host,
 * so a credential with no host key is refused rather than trusting the first server that answers.
 */
export declare const SshKnownHostsSchema: z.ZodString;
/**
 * Whether the host keys are for the server the address names: every `known_hosts` line must list that host (`host`, or `[host]:port` for another port than 22), so a key for some other server can
 * never stand in, and a line that names only other hosts is refused. Names compare in lower case; there are no wildcards to match (the line check refuses them).
 */
export declare function sshKnownHostsMatchAddress(sshUrl: string, knownHosts: string): boolean;
/** What the worker is sent for an ssh key: the key, the address and the pinned host keys, held to the same rules on both sides of the wire. */
export declare const SshCredentialMaterialSchema: z.ZodObject<{
    privateKey: z.ZodString;
    url: z.ZodString;
    knownHosts: z.ZodString;
}, z.core.$strict>;
/**
 * What the worker clones and pushes with: minted per operation and always with an expiry. The secret never enters a model's context or a log; this schema is only
 * for the broker-to-worker exchange (`/repository-credentials`). `expiresAt` is required on every kind (when the host stops accepting it, or when Rovara will
 * stop using it), and `workerGitCredentialUsable` holds it to one hour. An ssh key is for a service identity only, and a helper is a name from a fixed list.
 */
export declare const GitCredentialSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"token">;
    username: z.ZodOptional<z.ZodString>;
    token: z.ZodString;
    expiresAt: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"basic">;
    username: z.ZodString;
    password: z.ZodString;
    expiresAt: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"ssh-key">;
    privateKey: z.ZodString;
    sshUrl: z.ZodString;
    knownHosts: z.ZodString;
    expiresAt: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"helper">;
    helper: z.ZodEnum<{
        "aws-codecommit": "aws-codecommit";
    }>;
    expiresAt: z.ZodString;
}, z.core.$strict>], "kind">;
export type GitCredential = z.infer<typeof GitCredentialSchema>;
export type GitCredentialRefusal = "invalid" | "expired" | "too_long_lived" | "ssh_key_needs_service_identity";
/**
 * Whether a credential may go to a worker now. It must parse, must not be expired, must not outlive an hour from `now`, and an ssh key goes only when the host acts
 * as a service identity (a delegated, per-person credential is never a long-lived key).
 */
export declare function workerGitCredentialUsable(credential: unknown, context: {
    now: number;
    actingAs: "service" | "on-behalf-of";
}): {
    ok: true;
    credential: GitCredential;
} | {
    ok: false;
    reason: GitCredentialRefusal;
};
export type GitAccess = "clone" | "push";
export declare const ChangeRequestStateSchema: z.ZodEnum<{
    open: "open";
    merged: "merged";
    closed: "closed";
}>;
export type ChangeRequestState = z.infer<typeof ChangeRequestStateSchema>;
/** A change request (a pull request or a CR). `id` is the host's own number or id as a string. */
export declare const ChangeRequestRefSchema: z.ZodObject<{
    repository: z.ZodObject<{
        url: z.ZodString;
    }, z.core.$strict>;
    id: z.ZodString;
    url: z.ZodString;
}, z.core.$strict>;
export type ChangeRequestRef = z.infer<typeof ChangeRequestRefSchema>;
export declare const ChangeRequestInputSchema: z.ZodObject<{
    repository: z.ZodObject<{
        url: z.ZodString;
    }, z.core.$strict>;
    sourceBranch: z.ZodString;
    targetBranch: z.ZodString;
    title: z.ZodString;
    body: z.ZodOptional<z.ZodString>;
    draft: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>;
export type ChangeRequestInput = z.infer<typeof ChangeRequestInputSchema>;
/** The result of an idempotent create-or-update: asking twice for the same source and target branches answers the same change request with `reconciled: true`. */
export declare const ChangeRequestReconciledSchema: z.ZodObject<{
    ref: z.ZodObject<{
        repository: z.ZodObject<{
            url: z.ZodString;
        }, z.core.$strict>;
        id: z.ZodString;
        url: z.ZodString;
    }, z.core.$strict>;
    reconciled: z.ZodBoolean;
    draftRefused: z.ZodOptional<z.ZodLiteral<true>>;
}, z.core.$strict>;
export type ChangeRequestReconciled = z.infer<typeof ChangeRequestReconciledSchema>;
export declare const ChangeRequestDetailsSchema: z.ZodObject<{
    ref: z.ZodObject<{
        repository: z.ZodObject<{
            url: z.ZodString;
        }, z.core.$strict>;
        id: z.ZodString;
        url: z.ZodString;
    }, z.core.$strict>;
    state: z.ZodEnum<{
        open: "open";
        merged: "merged";
        closed: "closed";
    }>;
    sourceBranch: z.ZodString;
    targetBranch: z.ZodString;
    headRevision: z.ZodString;
    mergeRevision: z.ZodOptional<z.ZodString>;
    mergedAt: z.ZodOptional<z.ZodString>;
    mergedBy: z.ZodOptional<z.ZodString>;
    title: z.ZodString;
    body: z.ZodString;
}, z.core.$strict>;
export type ChangeRequestDetails = z.infer<typeof ChangeRequestDetailsSchema>;
/**
 * P6: a change request's merge state read for scoring or recovery: its details and the id of its head's tree, read so that the answer did not change while it was read.
 * `mergeRevision` and `mergedAt` are what track-record samples carry.
 */
export declare const MergeObservationSchema: z.ZodObject<{
    ref: z.ZodObject<{
        repository: z.ZodObject<{
            url: z.ZodString;
        }, z.core.$strict>;
        id: z.ZodString;
        url: z.ZodString;
    }, z.core.$strict>;
    state: z.ZodEnum<{
        open: "open";
        merged: "merged";
        closed: "closed";
    }>;
    sourceBranch: z.ZodString;
    targetBranch: z.ZodString;
    headRevision: z.ZodString;
    mergeRevision: z.ZodOptional<z.ZodString>;
    mergedAt: z.ZodOptional<z.ZodString>;
    mergedBy: z.ZodOptional<z.ZodString>;
    title: z.ZodString;
    body: z.ZodString;
    headTreeRevision: z.ZodString;
}, z.core.$strict>;
export type MergeObservation = z.infer<typeof MergeObservationSchema>;
export declare const ChangeRequestUpdateSchema: z.ZodObject<{
    title: z.ZodOptional<z.ZodString>;
    body: z.ZodOptional<z.ZodString>;
    state: z.ZodOptional<z.ZodEnum<{
        open: "open";
        closed: "closed";
    }>>;
}, z.core.$strict>;
export type ChangeRequestUpdate = z.infer<typeof ChangeRequestUpdateSchema>;
export declare const CHECK_CONCLUSIONS: readonly ["success", "failure", "neutral", "cancelled", "skipped", "timed_out", "action_required", "stale", "startup_failure", "error"];
export declare const CheckConclusionSchema: z.ZodEnum<{
    error: "error";
    success: "success";
    skipped: "skipped";
    timed_out: "timed_out";
    neutral: "neutral";
    stale: "stale";
    failure: "failure";
    cancelled: "cancelled";
    action_required: "action_required";
    startup_failure: "startup_failure";
}>;
export type CheckConclusion = z.infer<typeof CheckConclusionSchema>;
/** A check or build result on a revision: `pending` until it has finished. A finished check always has a conclusion; one that has none is not a pass. */
export declare const CheckSchema: z.ZodObject<{
    name: z.ZodString;
    state: z.ZodEnum<{
        pending: "pending";
        completed: "completed";
    }>;
    conclusion: z.ZodOptional<z.ZodEnum<{
        error: "error";
        success: "success";
        skipped: "skipped";
        timed_out: "timed_out";
        neutral: "neutral";
        stale: "stale";
        failure: "failure";
        cancelled: "cancelled";
        action_required: "action_required";
        startup_failure: "startup_failure";
    }>>;
    required: z.ZodBoolean;
    url: z.ZodString;
    runId: z.ZodOptional<z.ZodString>;
    source: z.ZodOptional<z.ZodString>;
    logReadable: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>;
export type Check = z.infer<typeof CheckSchema>;
/** A check the target requires: its name and, when the host's rule names one, the `source` (an opaque word the host also puts on the matching check) that has to have produced it. */
export declare const RequiredCheckSchema: z.ZodObject<{
    name: z.ZodString;
    source: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type RequiredCheck = z.infer<typeof RequiredCheckSchema>;
export declare const ReviewStateSchema: z.ZodEnum<{
    PENDING: "PENDING";
    APPROVED: "APPROVED";
    CHANGES_REQUESTED: "CHANGES_REQUESTED";
    DISMISSED: "DISMISSED";
    COMMENTED: "COMMENTED";
}>;
export type ReviewState = z.infer<typeof ReviewStateSchema>;
export declare const ReviewSchema: z.ZodObject<{
    reviewer: z.ZodObject<{
        login: z.ZodString;
        hostUserId: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    accountType: z.ZodEnum<{
        other: "other";
        person: "person";
        bot: "bot";
    }>;
    state: z.ZodEnum<{
        PENDING: "PENDING";
        APPROVED: "APPROVED";
        CHANGES_REQUESTED: "CHANGES_REQUESTED";
        DISMISSED: "DISMISSED";
        COMMENTED: "COMMENTED";
    }>;
    revision: z.ZodString;
    submittedAt: z.ZodString;
}, z.core.$strict>;
export type Review = z.infer<typeof ReviewSchema>;
/**
 * Whether the change request can merge now, in a small set of Rovara's own words (a host maps its own states to these):
 * `clean` can merge; `conflicted` has a conflict with the target; `behind` needs the target branch merged in; `blocked` is held by a rule (required checks or reviews missing);
 * `unstable` can merge but some checks that are not required are failing; `draft` is not ready for review; `unknown` the host has not said yet.
 */
export declare const MERGEABLE_STATES: readonly ["clean", "conflicted", "behind", "blocked", "unstable", "draft", "unknown"];
export declare const MergeableStateSchema: z.ZodEnum<{
    unknown: "unknown";
    draft: "draft";
    unstable: "unstable";
    blocked: "blocked";
    behind: "behind";
    conflicted: "conflicted";
    clean: "clean";
}>;
export type MergeableState = z.infer<typeof MergeableStateSchema>;
/**
 * PR-SYNC-1: how a base branch is doing, read before Rovara merges it into a pull request. `checks` is the verdict of the checks the branch requires (`checksBasis: required`), or of every check on its head commit when the host does not say which are required: `passing`, `failing` (any failed or
 * timed out), `pending` (any still running or not reported yet), `action_required` (a run waits for someone to approve it), `none` (the head has no checks at all) or `unknown` (the host could not tell). `committedAt` is when that head commit was made (the branch is quiet since then).
 * `mergeQueue` is whether the branch merges through the host's merge queue (undefined: not known).
 */
export declare const BASE_BRANCH_CHECKS: readonly ["passing", "failing", "pending", "action_required", "none", "unknown"];
export declare const BaseBranchStateSchema: z.ZodObject<{
    headRevision: z.ZodString;
    committedAt: z.ZodOptional<z.ZodString>;
    checks: z.ZodEnum<{
        unknown: "unknown";
        none: "none";
        pending: "pending";
        passing: "passing";
        failing: "failing";
        action_required: "action_required";
    }>;
    checksBasis: z.ZodOptional<z.ZodEnum<{
        required: "required";
        all: "all";
    }>>;
    mergeQueue: z.ZodOptional<z.ZodBoolean>;
    dismissesStaleApprovals: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>;
export type BaseBranchState = z.infer<typeof BaseBranchStateSchema>;
export declare const ChangeRequestStatusSchema: z.ZodObject<{
    id: z.ZodString;
    state: z.ZodEnum<{
        open: "open";
        merged: "merged";
        closed: "closed";
    }>;
    draft: z.ZodBoolean;
    headRevision: z.ZodString;
    targetBranch: z.ZodString;
    mergeableState: z.ZodEnum<{
        unknown: "unknown";
        draft: "draft";
        unstable: "unstable";
        blocked: "blocked";
        behind: "behind";
        conflicted: "conflicted";
        clean: "clean";
    }>;
    mergeable: z.ZodOptional<z.ZodBoolean>;
    behindBy: z.ZodOptional<z.ZodNumber>;
    checks: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        state: z.ZodEnum<{
            pending: "pending";
            completed: "completed";
        }>;
        conclusion: z.ZodOptional<z.ZodEnum<{
            error: "error";
            success: "success";
            skipped: "skipped";
            timed_out: "timed_out";
            neutral: "neutral";
            stale: "stale";
            failure: "failure";
            cancelled: "cancelled";
            action_required: "action_required";
            startup_failure: "startup_failure";
        }>>;
        required: z.ZodBoolean;
        url: z.ZodString;
        runId: z.ZodOptional<z.ZodString>;
        source: z.ZodOptional<z.ZodString>;
        logReadable: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strict>>;
    checksUnavailable: z.ZodOptional<z.ZodLiteral<true>>;
    requiredChecks: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        source: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    reviewsIncomplete: z.ZodOptional<z.ZodLiteral<true>>;
    targetHasRequiredChecks: z.ZodBoolean;
    headDefinesChecks: z.ZodBoolean;
    requestedReviewers: z.ZodNumber;
    requestedReviewerIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
    reviews: z.ZodArray<z.ZodObject<{
        reviewer: z.ZodObject<{
            login: z.ZodString;
            hostUserId: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>;
        accountType: z.ZodEnum<{
            other: "other";
            person: "person";
            bot: "bot";
        }>;
        state: z.ZodEnum<{
            PENDING: "PENDING";
            APPROVED: "APPROVED";
            CHANGES_REQUESTED: "CHANGES_REQUESTED";
            DISMISSED: "DISMISSED";
            COMMENTED: "COMMENTED";
        }>;
        revision: z.ZodString;
        submittedAt: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type ChangeRequestStatus = z.infer<typeof ChangeRequestStatusSchema>;
/** TE-B4: one write of the "Rovara" Check on a head (see `CodeHost.upsertSummaryCheck`). */
export interface SummaryCheckPost {
    headRevision: string;
    payload: RovaraCheckPayload;
    /** The run to update, when Rovara knows it. */
    runId?: string | undefined;
    /** Where "Details" opens: Rovara's signed-in task page (https only). */
    detailsUrl?: string | undefined;
}
export declare const FILE_ENTRY_TYPES: readonly ["file", "executable", "symlink", "submodule"];
export declare const FileEntryTypeSchema: z.ZodEnum<{
    file: "file";
    executable: "executable";
    symlink: "symlink";
    submodule: "submodule";
}>;
export type FileEntryType = z.infer<typeof FileEntryTypeSchema>;
export declare const ChangeRequestFileSchema: z.ZodObject<{
    path: z.ZodString;
    status: z.ZodString;
    additions: z.ZodNumber;
    deletions: z.ZodNumber;
    patch: z.ZodOptional<z.ZodString>;
    previousPath: z.ZodOptional<z.ZodString>;
    entry: z.ZodOptional<z.ZodObject<{
        head: z.ZodUnion<readonly [z.ZodEnum<{
            file: "file";
            executable: "executable";
            symlink: "symlink";
            submodule: "submodule";
        }>, z.ZodLiteral<"none">]>;
        base: z.ZodUnion<readonly [z.ZodEnum<{
            file: "file";
            executable: "executable";
            symlink: "symlink";
            submodule: "submodule";
        }>, z.ZodLiteral<"none">]>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type ChangeRequestFile = z.infer<typeof ChangeRequestFileSchema>;
export declare const ChangeRequestFilesPageSchema: z.ZodObject<{
    files: z.ZodArray<z.ZodObject<{
        path: z.ZodString;
        status: z.ZodString;
        additions: z.ZodNumber;
        deletions: z.ZodNumber;
        patch: z.ZodOptional<z.ZodString>;
        previousPath: z.ZodOptional<z.ZodString>;
        entry: z.ZodOptional<z.ZodObject<{
            head: z.ZodUnion<readonly [z.ZodEnum<{
                file: "file";
                executable: "executable";
                symlink: "symlink";
                submodule: "submodule";
            }>, z.ZodLiteral<"none">]>;
            base: z.ZodUnion<readonly [z.ZodEnum<{
                file: "file";
                executable: "executable";
                symlink: "symlink";
                submodule: "submodule";
            }>, z.ZodLiteral<"none">]>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    nextPage: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
export type ChangeRequestFilesPage = z.infer<typeof ChangeRequestFilesPageSchema>;
/**
 * Who the host says wrote a commit (L4-LM1c, add-only): the accounts the host linked to the commit's author and committer, by its own stable ids. An account is absent when the host could not tie the commit's
 * author (or committer) to any account (a commit made with an unlinked identity, as Rovara's own git identity is). `webFlow`: the committer is the host's own web committer (an edit or squash made on the host's
 * web pages), whose commit has the author as the person. Never an email or a name: nothing here can be a person's contact detail.
 */
export interface CommitIdentity {
    author?: {
        login: string;
        hostUserId?: string | undefined;
        accountType: HostAccountKind;
    } | undefined;
    committer?: {
        login: string;
        hostUserId?: string | undefined;
        accountType: HostAccountKind;
    } | undefined;
    webFlow: boolean;
}
/** One commit's own changes (`CodeHost.commitChanges`, DEC 213). `identity` is optional and add-only: a host that does not say who wrote a commit leaves it out. */
export interface CommitChanges {
    files: ChangeRequestFile[];
    complete: boolean;
    parents: string[];
    identity?: CommitIdentity | undefined;
}
/** One revision's changes against an earlier revision it builds on (`CodeHost.compareChanges`, DEC 213): a merge against its second parent. */
export interface CompareChanges {
    files: ChangeRequestFile[];
    complete: boolean;
}
/** DEC 213: the hook a multi-page read calls before EACH page it asks the host for (it throws when the pass's read allowance or time is used up; the read then stops and throws it on). */
export interface PageBudget {
    beforeRequest: () => void;
}
export declare const FeedbackCommentSchema: z.ZodObject<{
    id: z.ZodString;
    threadId: z.ZodOptional<z.ZodString>;
    kind: z.ZodEnum<{
        review: "review";
        review_comment: "review_comment";
        discussion: "discussion";
    }>;
    url: z.ZodString;
    author: z.ZodString;
    updatedAt: z.ZodString;
    body: z.ZodString;
    path: z.ZodOptional<z.ZodString>;
    line: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
export type FeedbackComment = z.infer<typeof FeedbackCommentSchema>;
export declare const FeedbackThreadSchema: z.ZodObject<{
    id: z.ZodString;
    resolved: z.ZodBoolean;
    commentIds: z.ZodArray<z.ZodString>;
}, z.core.$strict>;
export type FeedbackThread = z.infer<typeof FeedbackThreadSchema>;
export declare const ChangeRequestFeedbackSchema: z.ZodObject<{
    changeRequest: z.ZodObject<{
        ref: z.ZodObject<{
            repository: z.ZodObject<{
                url: z.ZodString;
            }, z.core.$strict>;
            id: z.ZodString;
            url: z.ZodString;
        }, z.core.$strict>;
        state: z.ZodEnum<{
            open: "open";
            merged: "merged";
            closed: "closed";
        }>;
        sourceBranch: z.ZodString;
        targetBranch: z.ZodString;
        headRevision: z.ZodString;
        mergeRevision: z.ZodOptional<z.ZodString>;
        mergedAt: z.ZodOptional<z.ZodString>;
        mergedBy: z.ZodOptional<z.ZodString>;
        title: z.ZodString;
        body: z.ZodString;
        headTreeRevision: z.ZodString;
    }, z.core.$strict>;
    comments: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        threadId: z.ZodOptional<z.ZodString>;
        kind: z.ZodEnum<{
            review: "review";
            review_comment: "review_comment";
            discussion: "discussion";
        }>;
        url: z.ZodString;
        author: z.ZodString;
        updatedAt: z.ZodString;
        body: z.ZodString;
        path: z.ZodOptional<z.ZodString>;
        line: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>;
    threads: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        resolved: z.ZodBoolean;
        commentIds: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type ChangeRequestFeedback = z.infer<typeof ChangeRequestFeedbackSchema>;
/**
 * Rovara's own replies on a change request carry this hidden marker when the host account that posts them is also a person's (a laptop signed in with the owner's own token): the core reads a comment
 * with the marker as Rovara's, never as a command. A host account of its own (an App's bot) needs none.
 */
export declare const ROVARA_REPLY_MARKER = "<!-- rovara-reply -->";
/**
 * Whether a comment is exactly Rovara's own reply: one line of at most 200 characters with no mention or control character, a blank line, then the marker and nothing else. A comment that merely QUOTES the
 * marker (a person replying with Rovara's reply pasted in) is not Rovara's, and a command above it still runs.
 */
export declare function isRovareReplyComment(body: string): boolean;
/**
 * A comment on a change request's conversation, as the host reports it (lane L12, owner decision 66): the text, who wrote it, when, and the change request it is on. NOTHING in it is a decision: whether it is a
 * command, whether it is fresh or edited, whether its author may approve and whether it is on the right change request are all decided by Rovara's core. `updatedAt` differs from `createdAt` once the host
 * records an edit. The text is untrusted.
 */
export declare const HostCommentSchema: z.ZodObject<{
    id: z.ZodString;
    ref: z.ZodObject<{
        repository: z.ZodObject<{
            url: z.ZodString;
        }, z.core.$strict>;
        id: z.ZodString;
        url: z.ZodString;
    }, z.core.$strict>;
    author: z.ZodObject<{
        login: z.ZodString;
        hostUserId: z.ZodOptional<z.ZodString>;
        isBot: z.ZodBoolean;
    }, z.core.$strict>;
    body: z.ZodString;
    createdAt: z.ZodString;
    updatedAt: z.ZodString;
}, z.core.$strict>;
export type HostComment = z.infer<typeof HostCommentSchema>;
export declare const HostCommentsPageSchema: z.ZodObject<{
    comments: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        ref: z.ZodObject<{
            repository: z.ZodObject<{
                url: z.ZodString;
            }, z.core.$strict>;
            id: z.ZodString;
            url: z.ZodString;
        }, z.core.$strict>;
        author: z.ZodObject<{
            login: z.ZodString;
            hostUserId: z.ZodOptional<z.ZodString>;
            isBot: z.ZodBoolean;
        }, z.core.$strict>;
        body: z.ZodString;
        createdAt: z.ZodString;
        updatedAt: z.ZodString;
    }, z.core.$strict>>;
    nextPage: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
export type HostCommentsPage = z.infer<typeof HostCommentsPageSchema>;
/**
 * L4-EVW6 (DEC 254zzz43, narrowing DEC 254zzz14): the ONE thing Rovara may put in a customer's repository outside a task, and only when a person clicks: a small wrapper file that turns the output of the customer's own eval
 * into one Rovara can read, as a NEW file on a NEW branch with ONE pull request that a person merges. It is not a generic write API: the port offers no way to name any other branch or path, to update a branch, to
 * write to the default branch or to touch a file that exists. Every adapter holds all of these: a branch `rovara/eval-wrapper-<12 hex>` that does not exist (it is created at the commit the file was added in, so a branch
 * never exists without its file), exactly one of the two fixed paths, nothing at that path (no file, folder, link or submodule) at the default branch's head the caller read, and one pull request against the default branch.
 */
export declare const EVAL_WRAPPER_BRANCH_PREFIX = "rovara/eval-wrapper-";
export declare const EVAL_WRAPPER_BRANCH_PATTERN: RegExp;
export declare const EVAL_WRAPPER_PYTHON_PATH = "rovara/eval-wrapper.py";
export declare const EVAL_WRAPPER_NODE_PATH = "rovara/eval-wrapper.mjs";
export declare const EVAL_WRAPPER_WRITE_PATHS: readonly string[];
export declare const EVAL_WRAPPER_FILE_MAX_BYTES = 100000;
/** The fixed sentences an adapter refuses with, so a caller can tell a lost race or a taken path from another refusal without reading the host's words. */
export declare const EVAL_WRAPPER_CONFLICT_MESSAGE = "the repository changed since Rovara read it";
export declare const EVAL_WRAPPER_PATH_TAKEN_MESSAGE = "something is already at the eval wrapper's path";
export declare const EvalWrapperPullRequestInputSchema: z.ZodObject<{
    repository: z.ZodObject<{
        url: z.ZodString;
    }, z.core.$strict>;
    baseBranch: z.ZodString;
    baseRevision: z.ZodString;
    branch: z.ZodString;
    path: z.ZodEnum<{
        "rovara/eval-wrapper.py": "rovara/eval-wrapper.py";
        "rovara/eval-wrapper.mjs": "rovara/eval-wrapper.mjs";
    }>;
    content: z.ZodString;
    title: z.ZodString;
    body: z.ZodString;
}, z.core.$strict>;
export type EvalWrapperPullRequestInput = z.infer<typeof EvalWrapperPullRequestInputSchema>;
export declare const EvalWrapperPullRequestOpenedSchema: z.ZodObject<{
    revision: z.ZodString;
    ref: z.ZodObject<{
        repository: z.ZodObject<{
            url: z.ZodString;
        }, z.core.$strict>;
        id: z.ZodString;
        url: z.ZodString;
    }, z.core.$strict>;
}, z.core.$strict>;
export type EvalWrapperPullRequestOpened = z.infer<typeof EvalWrapperPullRequestOpenedSchema>;
export interface EvalWrapperPullRequestHost {
    /** Creates the branch with the one new file and opens the one pull request (see above). A failure after the branch was made removes the branch Rovara just made. THROWS on any refusal; nothing is left then. */
    open(input: EvalWrapperPullRequestInput, scope: HostScope): Promise<EvalWrapperPullRequestOpened>;
    /** The pull request (any state) whose source is one of Rovara's `rovara/eval-wrapper-<12 hex>` branches, or undefined. Any other branch name is refused. A read: nothing is written. */
    forBranch(repository: RepositoryRef, branch: string, scope: HostScope): Promise<ChangeRequestRef | undefined>;
}
/** L4-DR: the files a tree read kept, by path and content id, and whether the list is whole. */
export interface SetupFilesRead {
    files: Array<{
        path: string;
        id: string;
    }>;
    complete: boolean;
}
/** What a path is at a revision: a file, a directory, a symbolic link, or nothing. */
export type PathKind = "file" | "dir" | "symlink" | "none";
/** Wiki W0 (DEC 254zh): the kinds of entry a tree or directory listing reports. A file's CONTENT is never part of a listing. */
export type TreeEntryKind = "file" | "dir" | "symlink" | "submodule";
/** One entry of a tree listing: its path from the repository root (`/` between names, no leading slash) and its kind. */
export interface TreeEntry {
    path: string;
    kind: TreeEntryKind;
}
/** Every entry at a revision as the host listed it, one request. `complete` is false when the host cut the listing (GitHub: 100,000 entries or 7 MB): what is returned is then NOT the whole tree. */
export interface RepositoryTreeRead {
    entries: TreeEntry[];
    complete: boolean;
}
/** One directory level at a revision. `complete` is false when the host cut the listing (GitHub: 1,000 entries). */
export interface DirectoryRead {
    entries: Array<{
        name: string;
        kind: TreeEntryKind;
    }>;
    complete: boolean;
}
/** How many commits reached `revision`'s history and touched `path` (the whole repository when absent) since a time, up to `cap` (at most 100); and when the newest of them was made. `capped` is true when there were more than `cap`. */
export interface CommitActivityRead {
    count: number;
    capped: boolean;
    latestAt?: string;
}
export declare const MergeMethodSchema: z.ZodEnum<{
    merge: "merge";
    squash: "squash";
}>;
export type MergeMethod = z.infer<typeof MergeMethodSchema>;
export declare const MERGE_REFUSAL_REASONS: readonly ["head_changed", "not_mergeable", "closed", "forbidden"];
/** What a merge came to: merged (by the method asked, or the other one when the repository does not allow it), merged already, or refused for a fixed reason. */
export declare const MergeResultSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    outcome: z.ZodLiteral<"merged">;
    method: z.ZodEnum<{
        merge: "merge";
        squash: "squash";
    }>;
    fellBack: z.ZodBoolean;
    mergeRevision: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    outcome: z.ZodLiteral<"already_merged">;
}, z.core.$strict>, z.ZodObject<{
    outcome: z.ZodLiteral<"refused">;
    reason: z.ZodEnum<{
        closed: "closed";
        head_changed: "head_changed";
        not_mergeable: "not_mergeable";
        forbidden: "forbidden";
    }>;
    hostMessage: z.ZodOptional<z.ZodString>;
}, z.core.$strict>], "outcome">;
export type MergeResult = z.infer<typeof MergeResultSchema>;
export declare const BranchPageSchema: z.ZodObject<{
    branches: z.ZodArray<z.ZodString>;
    page: z.ZodNumber;
    mayHaveMore: z.ZodBoolean;
    omittedUnsupported: z.ZodBoolean;
}, z.core.$strict>;
export type BranchPage = z.infer<typeof BranchPageSchema>;
/** M7 slice 2: where a deployment stands, in Rovara's three words (a host's `inactive`, which says a newer deployment took over, is no state of ours and is left out by the adapter). */
export declare const DEPLOYMENT_STATES: readonly ["success", "failure", "in_progress"];
export declare const DeploymentStateSchema: z.ZodEnum<{
    success: "success";
    failure: "failure";
    in_progress: "in_progress";
}>;
export type DeploymentState = z.infer<typeof DeploymentStateSchema>;
/** An environment name as a deploy tool wrote it: untrusted text of at most 64 characters (the watcher checks it again before using it). */
export declare const DeploymentEnvironmentSchema: z.ZodString;
/** What `CodeHost.deploymentStatuses` answers for one revision: the latest state of each environment the host knows a deployment of that revision in, and whether that is the whole of it (`complete` false when the host cut anything: too many deployments, too many requests). */
export declare const DeploymentStatusReadSchema: z.ZodObject<{
    statuses: z.ZodArray<z.ZodObject<{
        environment: z.ZodString;
        state: z.ZodEnum<{
            success: "success";
            failure: "failure";
            in_progress: "in_progress";
        }>;
    }, z.core.$strict>>;
    complete: z.ZodBoolean;
}, z.core.$strict>;
export type DeploymentStatusRead = z.infer<typeof DeploymentStatusReadSchema>;
/** The most commits one `recentCommits` read answers, and the most characters of a commit message it keeps (a revert's subject and its "This reverts commit" line are at the top). */
export declare const RECENT_COMMITS_MAX = 100;
export declare const RECENT_COMMIT_MESSAGE_MAX = 4000;
/**
 * One commit of a branch as the host shows it (lane L4-LM1b, revert detection): enough to tell a git revert and to prove who stands behind it. `parents` is the NUMBER of parents (a merge commit never counts as a revert).
 * `webFlow` is the host's own web committer (squash and web edits), set by the adapter from the host's account id and never from a login or the message. The message is untrusted text.
 */
export declare const RecentCommitSchema: z.ZodObject<{
    sha: z.ZodString;
    message: z.ZodString;
    parents: z.ZodNumber;
    verified: z.ZodBoolean;
    author: z.ZodOptional<z.ZodObject<{
        login: z.ZodString;
        hostUserId: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    committer: z.ZodOptional<z.ZodObject<{
        login: z.ZodString;
        hostUserId: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    webFlow: z.ZodOptional<z.ZodBoolean>;
    authorIsBot: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>;
export type RecentCommit = z.infer<typeof RecentCommitSchema>;
/** What `CodeHost.recentCommits` answers: the newest commits of one branch, newest first, and whether that is every commit asked for (`complete` false when the host cut the list or an entry was unusable). */
export declare const RecentCommitsReadSchema: z.ZodObject<{
    commits: z.ZodArray<z.ZodObject<{
        sha: z.ZodString;
        message: z.ZodString;
        parents: z.ZodNumber;
        verified: z.ZodBoolean;
        author: z.ZodOptional<z.ZodObject<{
            login: z.ZodString;
            hostUserId: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        committer: z.ZodOptional<z.ZodObject<{
            login: z.ZodString;
            hostUserId: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        webFlow: z.ZodOptional<z.ZodBoolean>;
        authorIsBot: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strict>>;
    complete: z.ZodBoolean;
}, z.core.$strict>;
export type RecentCommitsRead = z.infer<typeof RecentCommitsReadSchema>;
/**
 * What happened at the host, in neutral words. Every adapter maps its own webhooks (or its poller's findings) to these. `eventId` is the host's delivery id
 * (or the poller's own stable id) so a repeat is dropped; nothing is trusted from the event beyond which change request or branch to look at again.
 */
export declare const CodeHostEventSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    type: z.ZodLiteral<"change_request.opened">;
    ref: z.ZodObject<{
        repository: z.ZodObject<{
            url: z.ZodString;
        }, z.core.$strict>;
        id: z.ZodString;
        url: z.ZodString;
    }, z.core.$strict>;
    actor: z.ZodOptional<z.ZodString>;
    eventId: z.ZodString;
    host: z.ZodString;
    occurredAt: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"change_request.updated">;
    ref: z.ZodObject<{
        repository: z.ZodObject<{
            url: z.ZodString;
        }, z.core.$strict>;
        id: z.ZodString;
        url: z.ZodString;
    }, z.core.$strict>;
    actor: z.ZodOptional<z.ZodString>;
    eventId: z.ZodString;
    host: z.ZodString;
    occurredAt: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"change_request.merged">;
    ref: z.ZodObject<{
        repository: z.ZodObject<{
            url: z.ZodString;
        }, z.core.$strict>;
        id: z.ZodString;
        url: z.ZodString;
    }, z.core.$strict>;
    actor: z.ZodOptional<z.ZodString>;
    eventId: z.ZodString;
    host: z.ZodString;
    occurredAt: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"change_request.closed">;
    ref: z.ZodObject<{
        repository: z.ZodObject<{
            url: z.ZodString;
        }, z.core.$strict>;
        id: z.ZodString;
        url: z.ZodString;
    }, z.core.$strict>;
    actor: z.ZodOptional<z.ZodString>;
    eventId: z.ZodString;
    host: z.ZodString;
    occurredAt: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"review.submitted">;
    ref: z.ZodObject<{
        repository: z.ZodObject<{
            url: z.ZodString;
        }, z.core.$strict>;
        id: z.ZodString;
        url: z.ZodString;
    }, z.core.$strict>;
    state: z.ZodEnum<{
        PENDING: "PENDING";
        APPROVED: "APPROVED";
        CHANGES_REQUESTED: "CHANGES_REQUESTED";
        DISMISSED: "DISMISSED";
        COMMENTED: "COMMENTED";
    }>;
    actor: z.ZodOptional<z.ZodString>;
    eventId: z.ZodString;
    host: z.ZodString;
    occurredAt: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"comment.created">;
    ref: z.ZodObject<{
        repository: z.ZodObject<{
            url: z.ZodString;
        }, z.core.$strict>;
        id: z.ZodString;
        url: z.ZodString;
    }, z.core.$strict>;
    commentId: z.ZodString;
    actor: z.ZodOptional<z.ZodString>;
    eventId: z.ZodString;
    host: z.ZodString;
    occurredAt: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"check.completed">;
    repository: z.ZodObject<{
        url: z.ZodString;
    }, z.core.$strict>;
    revision: z.ZodString;
    name: z.ZodString;
    conclusion: z.ZodEnum<{
        error: "error";
        success: "success";
        skipped: "skipped";
        timed_out: "timed_out";
        neutral: "neutral";
        stale: "stale";
        failure: "failure";
        cancelled: "cancelled";
        action_required: "action_required";
        startup_failure: "startup_failure";
    }>;
    eventId: z.ZodString;
    host: z.ZodString;
    occurredAt: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"revision.pushed">;
    repository: z.ZodObject<{
        url: z.ZodString;
    }, z.core.$strict>;
    branch: z.ZodString;
    revision: z.ZodString;
    eventId: z.ZodString;
    host: z.ZodString;
    occurredAt: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"deployment.status">;
    repository: z.ZodObject<{
        url: z.ZodString;
    }, z.core.$strict>;
    revision: z.ZodString;
    environment: z.ZodString;
    state: z.ZodEnum<{
        success: "success";
        failure: "failure";
        in_progress: "in_progress";
    }>;
    eventId: z.ZodString;
    host: z.ZodString;
    occurredAt: z.ZodOptional<z.ZodString>;
}, z.core.$strict>], "type">;
export type CodeHostEvent = z.infer<typeof CodeHostEventSchema>;
export declare const CODE_HOST_EVENT_TYPES: ("change_request.opened" | "change_request.updated" | "change_request.merged" | "change_request.closed" | "review.submitted" | "comment.created" | "check.completed" | "revision.pushed" | "deployment.status")[];
/** A delivery from outside, as received: the raw body (needed to verify a signature) and the headers, lower-cased. */
export interface RawDelivery {
    headers: Readonly<Record<string, string>>;
    rawBody: string;
}
export interface CodeHostEvents {
    /** `webhook`: the host calls us, and `normalise` verifies and maps a delivery. `poll`: the install asks on a schedule. `none`: no events. */
    readonly mode: "webhook" | "poll" | "none";
    /** Verifies the delivery (signature, repository) and maps it to neutral events. Throws on a delivery it cannot verify; never returns events from one. */
    normalise?(delivery: RawDelivery, scope: HostScope): Promise<CodeHostEvent[]>;
}
/** One owner of a path, in Rovara's words: a `person` (a login), a `team` (the host's own team name, which the core only hands back to the host's team lookup) or `other` (an owner the core cannot match to an approver, such as an email address). */
export type CodeOwner = {
    kind: "person";
    login: string;
} | {
    kind: "team";
    team: string;
} | {
    kind: "other";
    label: string;
};
/** A branch's code owners as the host understands them. `ownersOf` answers for one path written with `/` and no leading slash; a path with no owner has an empty list. */
export interface CodeOwnersRead {
    readonly unsupported: boolean;
    ownersOf(path: string): readonly CodeOwner[];
}
/** Where an owner's sign-in for a host was found. Never holds the secret itself. */
export interface CodeHostSignInResult {
    found: boolean;
    /** A short phrase for where it came from ("the GitHub CLI", "the environment", "the key file"); present when `found`. */
    source?: string;
    /** One plain sentence for the owner. */
    summary: string;
    /** What to do, in plain words; present when not `found`. */
    fix?: string;
}
/** The answer of a live test of the owner's connection to a host. `warn` is "could not tell" (offline); `fail` is "will not work". */
export interface CodeHostAccessCheck {
    status: "ok" | "warn" | "fail";
    summary: string;
    /** What to do, in plain words; present for every warn and fail. */
    fix?: string;
    /** The account the sign-in belongs to, when the host says. */
    account?: string;
}
export interface CodeHost {
    /** The name of this connection, equal to the name it is registered under (`github`, `github-company`). A repository record names a connection by it. */
    readonly kind: PluginKind;
    /** Item C2: the kind of host this connection is (`github`), when it differs from its name. Absent: the provider is `kind`. Several connections can share a provider. */
    readonly provider?: PluginKind;
    /** Item C2: this connection is the default of its provider, used for a repository that names no code host. At most one connection of a provider says so. */
    readonly defaultConnection?: boolean;
    readonly capabilities: CodeHostCapabilities;
    repositoryIdentity(repository: RepositoryRef, scope: HostScope): Promise<RepositoryIdentity | undefined>;
    /** Refuses (throws) a repository the install's credential cannot reach. */
    checkRepository(repository: RepositoryRef, scope: HostScope): Promise<void>;
    /** `budget` bounds the reads one tracking pass may spend (P5a): a host that makes requests to answer spends it. */
    standing(repository: RepositoryRef, person: HostAccount, scope: HostScope, budget?: ReadBudget): Promise<HostStanding>;
    issueGitCredential(repository: RepositoryRef, access: GitAccess, scope: HostScope): Promise<GitCredential>;
    /**
     * A file at a revision, or undefined when there is none. `maxBytes` (P6) is a size cap the caller sets (a config file): a file over it is REFUSED (CONFIG_INVALID), never cut, so a caller
     * can record the refusal once and not retry it. `untilLine` reads up to a line; `timeoutMs` bounds the wait.
     */
    fileAtRevision(repository: RepositoryRef, path: string, revision: string, scope: HostScope, options?: {
        untilLine?: number;
        timeoutMs?: number;
        maxBytes?: number;
    }): Promise<string | undefined>;
    /**
     * What a path is at a revision (a full commit id): a file, a directory, a symbolic link, or nothing there. Optional: a host that cannot tell leaves it out, and a lesson reader then knows only that a
     * readable file exists (a directory, or the literal directory prefix of a glob, is then not verified). Same path rules as `fileAtRevision`; a host that cannot answer THROWS (it never
     * answers "none" for an error, or for a path below a symbolic link or a submodule).
     */
    pathKind?(repository: RepositoryRef, path: string, revision: string, scope: HostScope, options?: {
        timeoutMs?: number;
    }): Promise<PathKind>;
    /**
     * Wiki W0 (DEC 254zh, optional, add-only, read-only): every entry at `revision` (a full commit id), from one request. NO file content. `complete` is false when the host cut the listing; a caller must then say "partial" or walk
     * folders with `directoryEntries`, never present the cut list as the whole tree. A host that cannot answer THROWS (a refused read is never an empty tree).
     */
    repositoryTree?(repository: RepositoryRef, revision: string, scope: HostScope, options?: {
        timeoutMs?: number;
    }): Promise<RepositoryTreeRead>;
    /**
     * Ask `code_find` (optional, add-only, read-only): the paths of files on the repository's DEFAULT branch whose text contains every word (plain letters, digits and `_`, at most 6), from ONE request, at most `max` (1 to 30).
     * Paths only, never content. A host's index may lag its branch, so a caller opens a file at its own commit before it relies on it. A host that cannot answer THROWS.
     */
    searchCode?(repository: RepositoryRef, words: readonly string[], scope: HostScope, options: {
        max: number;
        timeoutMs?: number;
    }): Promise<{
        paths: string[];
        complete: boolean;
    }>;
    /** Wiki W0 (optional, add-only, read-only): the direct children of one directory at `revision` (`""` = the root). Same refusals as `fileAtRevision` for a bad path. A host that cannot answer THROWS. */
    directoryEntries?(repository: RepositoryRef, path: string, revision: string, scope: HostScope, options?: {
        timeoutMs?: number;
    }): Promise<DirectoryRead>;
    /**
     * Wiki W0 (optional, add-only, read-only): the commits reachable from `revision` (a full commit id) that touched `path` since `since` (an ISO time), counted from ONE page of at most `cap` (1 to 100) commits, and the time of the
     * newest commit in the window (or, when none, the newest commit that ever touched `path`: `latestAt`). A host that cannot answer THROWS.
     */
    commitActivity?(repository: RepositoryRef, revision: string, scope: HostScope, options: {
        since: string;
        path?: string;
        cap: number;
        timeoutMs?: number;
    }): Promise<CommitActivityRead>;
    /** The id of the tree a revision holds. */
    tree(repository: RepositoryRef, revision: string, scope: HostScope): Promise<string>;
    branchHead(repository: RepositoryRef, branch: string, scope: HostScope): Promise<string>;
    /** P6: the head of an ordinary branch (a default or base branch), not only Rovara's own working branches. Throws when the branch does not exist. */
    baseBranchHead(repository: RepositoryRef, branch: string, scope: HostScope): Promise<string>;
    /** PR-SYNC-1 (optional, add-only, read-only): the base branch's head, when it was committed, how its checks stand and whether it uses a merge queue. A host that cannot answer leaves it out or THROWS: the caller reads that as "not known" and does not update a branch on a guess. */
    baseBranchState?(repository: RepositoryRef, branch: string, scope: HostScope, budget?: ReadBudget): Promise<BaseBranchState>;
    /** P6: the revisions a revision builds on (its parents): one for an ordinary commit, two for a merge, none for a root. Throws when the revision does not exist. */
    commitParents(repository: RepositoryRef, revision: string, scope: HostScope): Promise<string[]>;
    /**
     * DEC 213: one commit's OWN changes (against its first parent, as the host lists a commit), with the patch text in the change request's file shape, whether the list is whole, and the commit's parents. `complete` is
     * false whenever the host cut anything (a file limit, or a changed file whose patch it did not give): what was cut is not known. Optional: a host without it leaves every commit pushed between two checks unscanned
     * (the change is then risky). A host that cannot answer THROWS. `budget`, when given, is called before every page the host is asked for.
     */
    commitChanges?(repository: RepositoryRef, revision: string, scope: HostScope, budget?: PageBudget): Promise<CommitChanges>;
    /**
     * DEC 213: the changes of `head` against `base`, a revision `head` builds on (a merge against its SECOND parent, so a merge is judged by what it adds over both parents, as `git show --cc` does), in the change
     * request's file shape, and whether the list is whole (`complete` false whenever the host cut anything, as for `commitChanges`). Optional: without it a merge pushed between two checks is not scanned (the change is
     * then risky). A host THROWS when it cannot answer, or when `base` is not a revision `head` builds on. `budget`, when given, is called before every page.
     */
    compareChanges?(repository: RepositoryRef, base: string, head: string, scope: HostScope, budget?: PageBudget): Promise<CompareChanges>;
    /**
     * M7 slice 2 (decision 252b, TE-IF3, add-only, optional): the latest state of each deployment of `revision` (a full commit id) at this host, read-only and bounded (at most a few requests; `budget`, when given, is called before
     * every request). It is the backstop for a deployment event that was not delivered, and the laptop's way to learn of a deploy. `complete` is false when the host cut anything. A host that cannot leaves it out and the watcher
     * hears of deploys by event only; a host that cannot answer THROWS (a refused read is never "no deployments").
     */
    deploymentStatuses?(repository: RepositoryRef, revision: string, scope: HostScope, budget?: PageBudget): Promise<DeploymentStatusRead>;
    /**
     * L4-DR (DEC 254z c, optional, add-only, read-only): the files at `revision` (a full commit id) whose path `match` accepts, each with its CONTENT ID (the host's own object id of the file; never the content), from one tree
     * read. `complete` is false when the host cut the listing or `max` was reached: the answer is then NOT the whole set. Directories, submodules and entries of an unknown kind are never listed. A host that cannot answer THROWS
     * (a refused read is never an empty list). The setup snapshot and the drift check read through it; a host without it leaves drift "not checked".
     */
    setupFileVersions?(repository: RepositoryRef, revision: string, scope: HostScope, options: {
        match: (path: string) => boolean;
        max: number;
        timeoutMs?: number;
    }): Promise<SetupFilesRead>;
    /**
     * Lane L4-LM1b (revert detection, add-only, optional, read-only): the newest `max` (1 to RECENT_COMMITS_MAX) commits of `branch`, newest first, from ONE request, with what a revert check needs (message, parent count, verification, author and committer
     * accounts). `budget`, when given, is called before the request. A host that cannot answer THROWS (a refused read is never "no commits"). A host without it is never watched for reverts by polling.
     */
    recentCommits?(repository: RepositoryRef, branch: string, scope: HostScope, options: {
        max: number;
    }, budget?: PageBudget): Promise<RecentCommitsRead>;
    listBranches(repository: RepositoryRef, page: number, scope: HostScope): Promise<BranchPage>;
    /**
     * The code owners of a branch, read and understood by the host itself (the owners file's syntax and its matching rules are the host's, never the core's), or undefined when the branch has none.
     * `unsupported` is true when the file holds something the host cannot read the way it does: the answer is then not trusted, and the core treats the owners as unreadable.
     */
    codeOwners?(repository: RepositoryRef, branch: string, scope: HostScope): Promise<CodeOwnersRead | undefined>;
    /**
     * L4-EVW6 (optional, add-only): the narrow write of the eval wrapper pull request (see `EvalWrapperPullRequestHost`). A host without it can still have the file copied; Rovara then never opens the pull request for it.
     * It is not a general way to write files.
     */
    evalWrapperPullRequest?: EvalWrapperPullRequestHost;
    /** Idempotent create or update: the same source and target branches never make two change requests. */
    reconcileChangeRequest(input: ChangeRequestInput, scope: HostScope): Promise<ChangeRequestReconciled>;
    getChangeRequest(ref: ChangeRequestRef, scope: HostScope): Promise<ChangeRequestDetails>;
    updateChangeRequest(ref: ChangeRequestRef, update: ChangeRequestUpdate, scope: HostScope): Promise<void>;
    /**
     * P6: a bounded, stable read of one change request's merge state (what it merged as and when). Every request counts against `budget`. A host that has told Rovara to slow down
     * throws `HostRateLimitError`. A host that cannot read it leaves this out: what waits on it is then unavailable, never guessed.
     */
    mergeObservation?(ref: ChangeRequestRef, scope: HostScope, budget: ReadBudget): Promise<MergeObservation>;
    /** Reviews, approvals, checks and mergeability. `budget` bounds the reads one tracking pass may spend. A host's rate limit is signalled with `HostRateLimitError`. */
    changeRequestStatus(ref: ChangeRequestRef, scope: HostScope, budget?: ReadBudget): Promise<ChangeRequestStatus>;
    /** With expectedHead, omit entry metadata if the current head differs from the revision the caller classified. Use the same head across pages; this does not pin the file list itself. */
    changedFiles(ref: ChangeRequestRef, page: number, scope: HostScope, options?: {
        expectedHead?: string;
    }): Promise<ChangeRequestFilesPage>;
    /** Optional. Every path at `revision` (a full commit id) that isAiInstructionPath() matches, at any depth, with its type. complete=false when the host could not list the whole tree (cut short or over `max`, default 500). A host that cannot answer THROWS. */
    instructionFiles?(repository: RepositoryRef, revision: string, scope: HostScope, options?: {
        max?: number;
        timeoutMs?: number;
    }): Promise<{
        files: Array<{
            path: string;
            type: FileEntryType;
        }>;
        complete: boolean;
    }>;
    /** Comments and threads. Untrusted text. */
    feedback(ref: ChangeRequestRef, scope: HostScope): Promise<ChangeRequestFeedback>;
    reply(ref: ChangeRequestRef, commentId: string, body: UntrustedText, scope: HostScope, budget?: ReadBudget): Promise<"replied" | "gone">;
    /**
     * Optional (lane L12, decision 66): the comments on the change request's conversation, oldest first, created or edited since `since` (an ISO time; absent: from the start), 100 a page. FETCH ONLY: the host
     * says what was written, by whom, when and where, and every safety check on it is Rovara's. A host's rate limit is `HostRateLimitError`. A host that has no such read leaves it out and no comment command is read from it.
     */
    comments?(ref: ChangeRequestRef, options: {
        since?: string;
        page?: number;
    }, scope: HostScope, budget?: ReadBudget): Promise<HostCommentsPage>;
    /**
     * Optional (lane L12): posts ONE comment of Rovara's own fixed text on the change request's conversation (the answer to a command). On a host whose account is also a person's, the text carries
     * `ROVARA_REPLY_MARKER`. `gone` when the change request is. A host that cannot is left out and Rovara answers on its own pages only.
     */
    postComment?(ref: ChangeRequestRef, text: string, scope: HostScope, budget?: ReadBudget): Promise<"posted" | "gone">;
    markReady?(ref: ChangeRequestRef, scope: HostScope, budget?: ReadBudget): Promise<"ready" | "already_ready">;
    /**
     * Optional (TE-B4): the source word Rovara's own checks carry in `ChangeRequestStatus.checks[].source` on this host (GitHub: the App's id), so the core can tell its own "Rovara" Check from the
     * customer's CI. Undefined when it cannot be told; then no Check is posted.
     */
    summaryCheckSource?(scope: HostScope): Promise<string | undefined>;
    /**
     * Optional (TE-B4): creates or updates the one "Rovara" Check on a head. With `runId` that run is updated; without, the host first looks for Rovara's own "Rovara" Check on the head and updates it,
     * else creates one (idempotent by head). The write uses its own narrow permission; a host install that has not granted it answers `no_permission` (the pull request body stays the only summary).
     */
    upsertSummaryCheck?(repository: RepositoryRef, post: SummaryCheckPost, scope: HostScope, budget?: ReadBudget): Promise<{
        runId: string;
    } | "no_permission">;
    requestReviewers?(ref: ChangeRequestRef, reviewers: readonly string[], scope: HostScope, budget?: ReadBudget): Promise<"requested" | "refused">;
    /** Only after a person approves and presses Merge. Rovara never merges by itself. */
    merge?(ref: ChangeRequestRef, input: {
        revision: string;
        method: MergeMethod;
    }, scope: HostScope): Promise<MergeResult>;
    /**
     * Optional (L11, item C3): for a host the owner reaches with their own sign-in on a laptop. Finds that sign-in (a stored token, the environment, the host's command line tool) and says where it was found; it
     * starts no network call and never returns the secret. A host that is reached some other way leaves it out.
     */
    resolveCredentials?(): Promise<CodeHostSignInResult>;
    /** Optional (L11, item C3): tests the connection once, live ("test my connection"). It never throws for a host that is down or a sign-in that is refused: it answers `warn` or `fail` with the fix in words. */
    checkAccess?(): Promise<CodeHostAccessCheck>;
    readonly events: CodeHostEvents;
}
