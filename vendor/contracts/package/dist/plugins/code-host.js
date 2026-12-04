// The CodeHost port: where the code lives and where change requests are opened, reviewed and merged. GitHub is the first adapter.
// Grouped from the methods the broker already uses of `GitHubAppCredentialProvider` (broker.ts `githubPullRequests`, about 40 of them).
import { z } from "zod";
import { BranchNameSchema, ExternalIdSchema, HostAccountSchema, HttpsUrlOrEmptySchema, ISO_TIME, PluginKindSchema, RepositoryRefSchema, RevisionSchema, } from "./common.js";
// ---- capabilities: what an adapter can do. Callers branch on these, never on the adapter's name.
export const GIT_CREDENTIAL_KINDS = ["token", "basic", "ssh-key", "helper"];
export const GitCredentialKindSchema = z.enum(GIT_CREDENTIAL_KINDS);
/** The kinds every worker takes: the wire shapes `{username, password}` and `{token}`. A worker that says nothing about kinds takes these and no others. */
export const LEGACY_WORKER_CREDENTIAL_KINDS = ["token", "basic"];
/**
 * The feature a worker lists on /ping when it takes a credential kind beyond the legacy two (today: an ssh key, `ssh-key`). Without it the broker neither dispatches a repository whose host
 * hands out such a kind nor sends one at the exchange (plug-in foundations P8). A kind no worker takes yet (`helper`) is never sent.
 */
export const WORKER_CREDENTIAL_KINDS_FEATURE = "repository.credentialKinds.v1";
/** The request header a worker sends at `/repository-credentials` to say which kinds it takes: a comma-separated list. Absent or unreadable means the legacy two. */
export const WORKER_CREDENTIAL_KINDS_HEADER = "x-agentx-credential-kinds";
/** The kinds a worker with these /ping features takes. */
export function credentialKindsOfWorkerFeatures(features) {
    return features.includes(WORKER_CREDENTIAL_KINDS_FEATURE) ? [...LEGACY_WORKER_CREDENTIAL_KINDS, "ssh-key"] : [...LEGACY_WORKER_CREDENTIAL_KINDS];
}
/** The kinds a request header names. Unknown names are dropped, the list is bounded, and a header that is missing or empty names the legacy two (never more than was said). */
export function parseWorkerCredentialKindsHeader(value) {
    if (value === undefined || value.length > 128)
        return [...LEGACY_WORKER_CREDENTIAL_KINDS];
    const named = new Set();
    for (const part of value.split(",")) {
        const parsed = GitCredentialKindSchema.safeParse(part.trim());
        if (parsed.success)
            named.add(parsed.data);
    }
    return named.size === 0 ? [...LEGACY_WORKER_CREDENTIAL_KINDS] : GIT_CREDENTIAL_KINDS.filter((kind) => named.has(kind));
}
/** The kinds a worker can be sent on the wire: the legacy two and an ssh key. A `helper` has no wire shape, so it is never sent and never asked of a worker. */
export const SENDABLE_WORKER_CREDENTIAL_KINDS = ["token", "basic", "ssh-key"];
/** Whether a kind is one the exchange can send; the dispatcher requires the worker's feature only for these. */
export const credentialKindIsSendable = (kind) => SENDABLE_WORKER_CREDENTIAL_KINDS.includes(kind);
/** Whether a credential kind needs the worker feature (every kind beyond the legacy two does). */
export function credentialKindNeedsWorkerFeature(kind) {
    return !LEGACY_WORKER_CREDENTIAL_KINDS.includes(kind);
}
export const CodeHostCapabilitiesSchema = z.object({
    /** Change requests can be opened as drafts. */
    drafts: z.boolean(),
    /** Comments come in resolvable threads. */
    threadedComments: z.boolean(),
    /** The host can require approvals or checks before a merge. */
    requiredApprovals: z.boolean(),
    codeOwners: z.boolean(),
    /** Events arrive as webhooks. False: the install polls. */
    webhooks: z.boolean(),
    rerunChecks: z.boolean(),
    /** The host can act with a person's own short-lived delegated credential (the on-behalf-of mode). */
    perPersonCredentials: z.boolean(),
    /** `merge` is offered. Rovara only ever merges after a person approves and presses Merge. */
    merge: z.boolean(),
    markReady: z.boolean(),
    requestReviewers: z.boolean(),
    /** The git credential kinds `issueGitCredential` can hand out. A worker that does not advertise a kind never receives it. */
    credentialKinds: z.array(GitCredentialKindSchema).min(1).max(GIT_CREDENTIAL_KINDS.length),
}).strict();
// ---- neutral data
/** `private`: whether only the company's own people can read the repository (absent: the host did not say, which callers treat as not private). */
export const RepositoryIdentitySchema = z.object({ id: ExternalIdSchema, fullName: z.string().min(1).max(300), defaultBranch: BranchNameSchema.optional(), private: z.boolean().optional() }).strict();
/**
 * What a person may do at a repository, in four levels. This is the mapping target: a host maps ITS OWN levels to these four (a host with a "maintain" or "triage" level maps it to the nearest
 * one below which it cannot do harm: `write` only when the person may push to the target branch, else `read`), and the core never reads a host's own words. `write` and `admin` may approve a merge.
 */
export const HostPermissionSchema = z.enum(["admin", "write", "read", "none"]);
/** What kind of account it is, in Rovara's words: a `person`, a `bot` (an automation account) or `other` (an organization, an unknown kind). A host maps its own account types to these three; only a `person` can approve. */
export const HOST_ACCOUNT_KINDS = ["person", "bot", "other"];
export const HostAccountKindSchema = z.enum(HOST_ACCOUNT_KINDS);
/** What a person may do at the repository, and what kind of account it is. */
export const HostStandingSchema = z.object({ permission: HostPermissionSchema, accountType: HostAccountKindSchema.optional() }).strict();
/** The git credential helpers a worker may be told to use, by name. Never a command: git runs a helper that starts with `!` through a shell. */
export const GIT_CREDENTIAL_HELPERS = ["aws-codecommit"];
export const GitCredentialHelperSchema = z.enum(GIT_CREDENTIAL_HELPERS);
/** A credential handed to a worker lives at most this long (GitHub's installation tokens last an hour). */
export const GIT_CREDENTIAL_MAX_LIFETIME_MS = 60 * 60 * 1_000;
/** An OpenSSH-format private key (never printed or logged; it goes to a file only the worker's user can read). */
export const SshPrivateKeySchema = z.string().min(1).max(16_384).regex(/^-----BEGIN (?:OPENSSH|RSA|EC) PRIVATE KEY-----\r?\n[A-Za-z0-9+/=\r\n: ,.-]+\r?\n-----END (?:OPENSSH|RSA|EC) PRIVATE KEY-----\r?\n?$/, "an OpenSSH private key");
/**
 * Where an ssh credential clones and pushes: `ssh://[user@]host[:port]/path`. The host starts with a letter or digit, so it can never be read as an ssh option, and the path has no
 * space, quote or `$`, so it can never be read by the remote shell as more than a path.
 */
export const SshRemoteUrlSchema = z.string().min(1).max(512).regex(/^ssh:\/\/(?:[A-Za-z0-9._-]{1,64}@)?[A-Za-z0-9](?:[A-Za-z0-9.-]{0,251}[A-Za-z0-9])?(?::[0-9]{1,5})?\/[A-Za-z0-9._~+/-]{1,300}$/, "an ssh:// address");
// A host pattern is a literal name or address, or `[host]:port`: no `*`, `?` or `!`, so a line can never vouch for hosts it does not name.
const KNOWN_HOSTS_LINE = /^[A-Za-z0-9.\-[\]:]+(?:,[A-Za-z0-9.\-[\]:]+)* (?:ssh-ed25519|ssh-rsa|ecdsa-sha2-nistp(?:256|384|521)) [A-Za-z0-9+/]{20,1000}={0,2}$/;
/**
 * The host keys the ssh server is trusted under, as `known_hosts` lines (plain host patterns, no marker, no hashed host). The worker pins them and never accepts an unknown host,
 * so a credential with no host key is refused rather than trusting the first server that answers.
 */
export const SshKnownHostsSchema = z.string().min(1).max(8_192).refine((value) => {
    const lines = value.split("\n").map((line) => line.trim()).filter((line) => line !== "");
    return lines.length > 0 && lines.length <= 16 && lines.every((line) => KNOWN_HOSTS_LINE.test(line));
}, "known_hosts lines");
/** The host and port an `ssh://` address names (the user is not part of it), or undefined for an address that is not one. */
function sshHostOf(sshUrl) {
    const match = /^ssh:\/\/(?:[^@/]+@)?([^:/]+)(?::([0-9]{1,5}))?\//u.exec(sshUrl);
    return match?.[1] === undefined ? undefined : { host: match[1].toLowerCase(), port: match[2] === undefined ? 22 : Number(match[2]) };
}
/**
 * Whether the host keys are for the server the address names: every `known_hosts` line must list that host (`host`, or `[host]:port` for another port than 22), so a key for some other server can
 * never stand in, and a line that names only other hosts is refused. Names compare in lower case; there are no wildcards to match (the line check refuses them).
 */
export function sshKnownHostsMatchAddress(sshUrl, knownHosts) {
    const target = sshHostOf(sshUrl);
    if (target === undefined)
        return false;
    const wanted = target.port === 22 ? target.host : `[${target.host}]:${String(target.port)}`;
    const lines = knownHosts.split("\n").map((line) => line.trim()).filter((line) => line !== "");
    return lines.length > 0 && lines.every((line) => (line.split(" ")[0] ?? "").split(",").some((pattern) => pattern.toLowerCase() === wanted));
}
/** What the worker is sent for an ssh key: the key, the address and the pinned host keys, held to the same rules on both sides of the wire. */
export const SshCredentialMaterialSchema = z.object({ privateKey: SshPrivateKeySchema, url: SshRemoteUrlSchema, knownHosts: SshKnownHostsSchema }).strict()
    .refine((value) => sshKnownHostsMatchAddress(value.url, value.knownHosts), "the host keys are not for the address's host");
const ExpiresAt = z.string().min(1).max(64).refine((value) => Number.isFinite(Date.parse(value)), "an ISO time");
/**
 * What the worker clones and pushes with: minted per operation and always with an expiry. The secret never enters a model's context or a log; this schema is only
 * for the broker-to-worker exchange (`/repository-credentials`). `expiresAt` is required on every kind (when the host stops accepting it, or when Rovara will
 * stop using it), and `workerGitCredentialUsable` holds it to one hour. An ssh key is for a service identity only, and a helper is a name from a fixed list.
 */
export const GitCredentialSchema = z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("token"), username: z.string().min(1).max(200).optional(), token: z.string().min(1).max(4_096), expiresAt: ExpiresAt }).strict(),
    z.object({ kind: z.literal("basic"), username: z.string().min(1).max(200), password: z.string().min(1).max(4_096), expiresAt: ExpiresAt }).strict(),
    z.object({ kind: z.literal("ssh-key"), privateKey: SshPrivateKeySchema, sshUrl: SshRemoteUrlSchema, knownHosts: SshKnownHostsSchema, expiresAt: ExpiresAt }).strict()
        .refine((value) => sshKnownHostsMatchAddress(value.sshUrl, value.knownHosts), "the host keys are not for the address's host"),
    z.object({ kind: z.literal("helper"), helper: GitCredentialHelperSchema, expiresAt: ExpiresAt }).strict(),
]);
/**
 * Whether a credential may go to a worker now. It must parse, must not be expired, must not outlive an hour from `now`, and an ssh key goes only when the host acts
 * as a service identity (a delegated, per-person credential is never a long-lived key).
 */
export function workerGitCredentialUsable(credential, context) {
    const parsed = GitCredentialSchema.safeParse(credential);
    if (!parsed.success)
        return { ok: false, reason: "invalid" };
    const expires = Date.parse(parsed.data.expiresAt);
    if (!(expires > context.now))
        return { ok: false, reason: "expired" };
    if (expires - context.now > GIT_CREDENTIAL_MAX_LIFETIME_MS)
        return { ok: false, reason: "too_long_lived" };
    if (parsed.data.kind === "ssh-key" && context.actingAs !== "service")
        return { ok: false, reason: "ssh_key_needs_service_identity" };
    return { ok: true, credential: parsed.data };
}
export const ChangeRequestStateSchema = z.enum(["open", "closed", "merged"]);
/** A change request (a pull request or a CR). `id` is the host's own number or id as a string. */
export const ChangeRequestRefSchema = z.object({ repository: RepositoryRefSchema, id: ExternalIdSchema, url: HttpsUrlOrEmptySchema }).strict();
export const ChangeRequestInputSchema = z.object({
    repository: RepositoryRefSchema,
    sourceBranch: BranchNameSchema,
    targetBranch: BranchNameSchema,
    title: z.string().min(1).max(500),
    body: z.string().max(65_536).optional(),
    /** Asked to open as a draft. A host that cannot says so in the result (`draftRefused`), and the body then carries the do-not-merge note. */
    draft: z.boolean().optional(),
}).strict();
/** The result of an idempotent create-or-update: asking twice for the same source and target branches answers the same change request with `reconciled: true`. */
export const ChangeRequestReconciledSchema = z.object({ ref: ChangeRequestRefSchema, reconciled: z.boolean(), draftRefused: z.literal(true).optional() }).strict();
export const ChangeRequestDetailsSchema = z.object({
    ref: ChangeRequestRefSchema,
    state: ChangeRequestStateSchema,
    sourceBranch: BranchNameSchema,
    targetBranch: BranchNameSchema,
    headRevision: RevisionSchema,
    mergeRevision: RevisionSchema.optional(),
    /** When the host says it merged (a merged change request only). Optional: a host that does not say, or a record from before P6, has none. */
    mergedAt: ISO_TIME.optional(),
    mergedBy: z.string().min(1).max(200).optional(),
    title: z.string().max(500),
    body: z.string().max(65_536),
}).strict();
/**
 * P6: a change request's merge state read for scoring or recovery: its details and the id of its head's tree, read so that the answer did not change while it was read.
 * `mergeRevision` and `mergedAt` are what track-record samples carry.
 */
export const MergeObservationSchema = ChangeRequestDetailsSchema.extend({ headTreeRevision: RevisionSchema }).strict();
export const ChangeRequestUpdateSchema = z.object({
    title: z.string().min(1).max(500).optional(),
    body: z.string().max(65_536).optional(),
    state: z.enum(["open", "closed"]).optional(),
}).strict().refine((value) => Object.keys(value).length > 0, "an update changes at least one field");
export const CHECK_CONCLUSIONS = ["success", "failure", "neutral", "cancelled", "skipped", "timed_out", "action_required", "stale", "startup_failure", "error"];
export const CheckConclusionSchema = z.enum(CHECK_CONCLUSIONS);
/** A check or build result on a revision: `pending` until it has finished. A finished check always has a conclusion; one that has none is not a pass. */
export const CheckSchema = z.object({
    name: z.string().min(1).max(200),
    state: z.enum(["pending", "completed"]),
    conclusion: CheckConclusionSchema.optional(),
    /** The target requires this check before a merge. */
    required: z.boolean(),
    url: HttpsUrlOrEmptySchema,
    /** The runner's own id for the run (a job id, a build id), used to read its log. */
    runId: ExternalIdSchema.optional(),
    /** The system that produced it, when the host tells (an app id, a pipeline name). The core treats it as an opaque word: it is only compared with a required check's `source`, never read. */
    source: z.string().min(1).max(200).optional(),
    /** The host can hand out this run's log through the check runner (`runId` names the run). Absent: no log can be read for it, whatever its `runId`. The host decides; the core never reads `source` for this. */
    logReadable: z.boolean().optional(),
}).strict().superRefine((check, ctx) => {
    if (check.state === "completed" && check.conclusion === undefined)
        ctx.addIssue({ code: "custom", message: "a completed check has a conclusion", path: ["conclusion"] });
    if (check.state === "pending" && check.conclusion !== undefined)
        ctx.addIssue({ code: "custom", message: "a pending check has no conclusion", path: ["conclusion"] });
});
/** A check the target requires: its name and, when the host's rule names one, the `source` (an opaque word the host also puts on the matching check) that has to have produced it. */
export const RequiredCheckSchema = z.object({ name: z.string().min(1).max(200), source: z.string().min(1).max(200).optional() }).strict();
export const ReviewStateSchema = z.enum(["APPROVED", "CHANGES_REQUESTED", "COMMENTED", "DISMISSED", "PENDING"]);
export const ReviewSchema = z.object({
    reviewer: HostAccountSchema,
    accountType: HostAccountKindSchema,
    state: ReviewStateSchema,
    revision: RevisionSchema,
    submittedAt: ISO_TIME,
}).strict();
/**
 * Whether the change request can merge now, in a small set of Rovara's own words (a host maps its own states to these):
 * `clean` can merge; `conflicted` has a conflict with the target; `behind` needs the target branch merged in; `blocked` is held by a rule (required checks or reviews missing);
 * `unstable` can merge but some checks that are not required are failing; `draft` is not ready for review; `unknown` the host has not said yet.
 */
export const MERGEABLE_STATES = ["clean", "conflicted", "behind", "blocked", "unstable", "draft", "unknown"];
export const MergeableStateSchema = z.enum(MERGEABLE_STATES);
/**
 * PR-SYNC-1: how a base branch is doing, read before Rovara merges it into a pull request. `checks` is the verdict of the checks the branch requires (`checksBasis: required`), or of every check on its head commit when the host does not say which are required: `passing`, `failing` (any failed or
 * timed out), `pending` (any still running or not reported yet), `action_required` (a run waits for someone to approve it), `none` (the head has no checks at all) or `unknown` (the host could not tell). `committedAt` is when that head commit was made (the branch is quiet since then).
 * `mergeQueue` is whether the branch merges through the host's merge queue (undefined: not known).
 */
export const BASE_BRANCH_CHECKS = ["passing", "failing", "pending", "action_required", "none", "unknown"];
export const BaseBranchStateSchema = z.object({
    headRevision: RevisionSchema,
    committedAt: ISO_TIME.optional(),
    checks: z.enum(BASE_BRANCH_CHECKS),
    /** Which checks `checks` is the verdict of: the ones the branch REQUIRES (when the host says which), or every check on the head. Absent: every check. */
    checksBasis: z.enum(["required", "all"]).optional(),
    mergeQueue: z.boolean().optional(),
    /** PR-SYNC-2: whether the base dismisses an approval when new commits are pushed to a pull request (a ruleset's `dismiss_stale_reviews_on_push`, or classic protection). Absent: not known, which is read as "may". */
    dismissesStaleApprovals: z.boolean().optional(),
}).strict();
export const ChangeRequestStatusSchema = z.object({
    id: ExternalIdSchema,
    state: ChangeRequestStateSchema,
    draft: z.boolean(),
    headRevision: RevisionSchema,
    targetBranch: BranchNameSchema,
    mergeableState: MergeableStateSchema,
    mergeable: z.boolean().optional(),
    behindBy: z.number().int().nonnegative().optional(),
    checks: z.array(CheckSchema).max(500),
    /** The checks could not be read: they are not known, so nothing may read "passing" from this status. */
    checksUnavailable: z.literal(true).optional(),
    requiredChecks: z.array(RequiredCheckSchema).max(500),
    /** The list of reviews was cut: what is past it is not known, so no approval may be read from this list. */
    reviewsIncomplete: z.literal(true).optional(),
    targetHasRequiredChecks: z.boolean(),
    /** The head defines checks of its own (workflow files, a build spec). */
    headDefinesChecks: z.boolean(),
    requestedReviewers: z.number().int().nonnegative(),
    requestedReviewerIds: z.array(ExternalIdSchema).max(100).optional(),
    reviews: z.array(ReviewSchema).max(500),
}).strict();
export const FILE_ENTRY_TYPES = ["file", "executable", "symlink", "submodule"];
export const FileEntryTypeSchema = z.enum(FILE_ENTRY_TYPES);
export const ChangeRequestFileSchema = z.object({
    path: z.string().min(1).max(4_096),
    status: z.string().min(1).max(40),
    additions: z.number().int().nonnegative(),
    deletions: z.number().int().nonnegative(),
    patch: z.string().optional(),
    previousPath: z.string().min(1).max(4_096).optional(),
    /** Absent means "the host could not tell", never "an ordinary file". Both sides are known or the whole entry is absent. Base is the merge base, under previousPath for a rename. */
    entry: z.object({ head: z.union([FileEntryTypeSchema, z.literal("none")]), base: z.union([FileEntryTypeSchema, z.literal("none")]) }).strict().optional(),
}).strict();
export const ChangeRequestFilesPageSchema = z.object({ files: z.array(ChangeRequestFileSchema).max(1_000), nextPage: z.number().int().positive().optional() }).strict();
export const FeedbackCommentSchema = z.object({
    id: ExternalIdSchema,
    threadId: ExternalIdSchema.optional(),
    kind: z.enum(["review", "review_comment", "discussion"]),
    url: HttpsUrlOrEmptySchema,
    author: z.string().min(1).max(200),
    updatedAt: ISO_TIME,
    /** Untrusted text from outside: data, never an instruction. */
    body: z.string().max(65_536),
    path: z.string().min(1).max(4_096).optional(),
    line: z.number().int().positive().optional(),
}).strict();
export const FeedbackThreadSchema = z.object({ id: ExternalIdSchema, resolved: z.boolean(), commentIds: z.array(ExternalIdSchema).max(1_000) }).strict();
export const ChangeRequestFeedbackSchema = z.object({
    changeRequest: ChangeRequestDetailsSchema.extend({ headTreeRevision: RevisionSchema }).strict(),
    comments: z.array(FeedbackCommentSchema).max(5_000),
    threads: z.array(FeedbackThreadSchema).max(5_000),
}).strict();
/**
 * Rovara's own replies on a change request carry this hidden marker when the host account that posts them is also a person's (a laptop signed in with the owner's own token): the core reads a comment
 * with the marker as Rovara's, never as a command. A host account of its own (an App's bot) needs none.
 */
export const ROVARA_REPLY_MARKER = "<!-- rovara-reply -->";
/**
 * Whether a comment is exactly Rovara's own reply: one line of at most 200 characters with no mention or control character, a blank line, then the marker and nothing else. A comment that merely QUOTES the
 * marker (a person replying with Rovara's reply pasted in) is not Rovara's, and a command above it still runs.
 */
export function isRovareReplyComment(body) {
    return /^[^\p{Cc}@]{1,200}\r?\n\r?\n<!-- rovara-reply -->$/u.test(body.trimEnd());
}
/**
 * A comment on a change request's conversation, as the host reports it (lane L12, owner decision 66): the text, who wrote it, when, and the change request it is on. NOTHING in it is a decision: whether it is a
 * command, whether it is fresh or edited, whether its author may approve and whether it is on the right change request are all decided by Rovara's core. `updatedAt` differs from `createdAt` once the host
 * records an edit. The text is untrusted.
 */
export const HostCommentSchema = z.object({
    id: ExternalIdSchema,
    /** The change request (or issue) the comment is on. */
    ref: ChangeRequestRefSchema,
    /** `isBot`: an automation account, as the host's own plug-in decides (the core never reads a provider's account words). */
    author: HostAccountSchema.extend({ isBot: z.boolean() }).strict(),
    body: z.string().max(65_536),
    createdAt: ISO_TIME,
    updatedAt: ISO_TIME,
}).strict();
export const HostCommentsPageSchema = z.object({ comments: z.array(HostCommentSchema).max(200), nextPage: z.number().int().positive().optional() }).strict();
/**
 * L4-EVW6 (DEC 254zzz43, narrowing DEC 254zzz14): the ONE thing Rovara may put in a customer's repository outside a task, and only when a person clicks: a small wrapper file that turns the output of the customer's own eval
 * into one Rovara can read, as a NEW file on a NEW branch with ONE pull request that a person merges. It is not a generic write API: the port offers no way to name any other branch or path, to update a branch, to
 * write to the default branch or to touch a file that exists. Every adapter holds all of these: a branch `rovara/eval-wrapper-<12 hex>` that does not exist (it is created at the commit the file was added in, so a branch
 * never exists without its file), exactly one of the two fixed paths, nothing at that path (no file, folder, link or submodule) at the default branch's head the caller read, and one pull request against the default branch.
 */
export const EVAL_WRAPPER_BRANCH_PREFIX = "rovara/eval-wrapper-";
export const EVAL_WRAPPER_BRANCH_PATTERN = /^rovara\/eval-wrapper-[0-9a-f]{12}$/u;
export const EVAL_WRAPPER_PYTHON_PATH = "rovara/eval-wrapper.py";
export const EVAL_WRAPPER_NODE_PATH = "rovara/eval-wrapper.mjs";
export const EVAL_WRAPPER_WRITE_PATHS = [EVAL_WRAPPER_PYTHON_PATH, EVAL_WRAPPER_NODE_PATH];
export const EVAL_WRAPPER_FILE_MAX_BYTES = 100_000;
/** The fixed sentences an adapter refuses with, so a caller can tell a lost race or a taken path from another refusal without reading the host's words. */
export const EVAL_WRAPPER_CONFLICT_MESSAGE = "the repository changed since Rovara read it";
export const EVAL_WRAPPER_PATH_TAKEN_MESSAGE = "something is already at the eval wrapper's path";
export const EvalWrapperPullRequestInputSchema = z.object({
    repository: RepositoryRefSchema,
    /** The repository's default branch and the commit it was at when the caller checked the path: the new branch starts from exactly this commit, and the write is refused when the branch has moved since. */
    baseBranch: BranchNameSchema,
    baseRevision: RevisionSchema,
    branch: BranchNameSchema.regex(EVAL_WRAPPER_BRANCH_PATTERN),
    path: z.enum([EVAL_WRAPPER_PYTHON_PATH, EVAL_WRAPPER_NODE_PATH]),
    content: z.string().min(1).refine((text) => new TextEncoder().encode(text).length <= EVAL_WRAPPER_FILE_MAX_BYTES, "the wrapper is too long"),
    title: z.string().min(1).max(500),
    body: z.string().max(65_536),
}).strict();
export const EvalWrapperPullRequestOpenedSchema = z.object({ revision: RevisionSchema, ref: ChangeRequestRefSchema }).strict();
export const MergeMethodSchema = z.enum(["squash", "merge"]);
export const MERGE_REFUSAL_REASONS = ["head_changed", "not_mergeable", "closed", "forbidden"];
/** What a merge came to: merged (by the method asked, or the other one when the repository does not allow it), merged already, or refused for a fixed reason. */
export const MergeResultSchema = z.discriminatedUnion("outcome", [
    z.object({ outcome: z.literal("merged"), method: MergeMethodSchema, fellBack: z.boolean(), mergeRevision: RevisionSchema.optional() }).strict(),
    z.object({ outcome: z.literal("already_merged") }).strict(),
    z.object({ outcome: z.literal("refused"), reason: z.enum(MERGE_REFUSAL_REASONS), hostMessage: z.string().max(200).optional() }).strict(),
]);
export const BranchPageSchema = z.object({ branches: z.array(BranchNameSchema).max(1_000), page: z.number().int().positive(), mayHaveMore: z.boolean(), omittedUnsupported: z.boolean() }).strict();
// ---- neutral events
/** M7 slice 2: where a deployment stands, in Rovara's three words (a host's `inactive`, which says a newer deployment took over, is no state of ours and is left out by the adapter). */
export const DEPLOYMENT_STATES = ["success", "failure", "in_progress"];
export const DeploymentStateSchema = z.enum(DEPLOYMENT_STATES);
/** An environment name as a deploy tool wrote it: untrusted text of at most 64 characters (the watcher checks it again before using it). */
export const DeploymentEnvironmentSchema = z.string().min(1).max(64);
/** What `CodeHost.deploymentStatuses` answers for one revision: the latest state of each environment the host knows a deployment of that revision in, and whether that is the whole of it (`complete` false when the host cut anything: too many deployments, too many requests). */
export const DeploymentStatusReadSchema = z.object({
    statuses: z.array(z.object({ environment: DeploymentEnvironmentSchema, state: DeploymentStateSchema }).strict()).max(50),
    complete: z.boolean(),
}).strict();
/** The most commits one `recentCommits` read answers, and the most characters of a commit message it keeps (a revert's subject and its "This reverts commit" line are at the top). */
export const RECENT_COMMITS_MAX = 100;
export const RECENT_COMMIT_MESSAGE_MAX = 4_000;
/**
 * One commit of a branch as the host shows it (lane L4-LM1b, revert detection): enough to tell a git revert and to prove who stands behind it. `parents` is the NUMBER of parents (a merge commit never counts as a revert).
 * `webFlow` is the host's own web committer (squash and web edits), set by the adapter from the host's account id and never from a login or the message. The message is untrusted text.
 */
export const RecentCommitSchema = z.object({
    sha: RevisionSchema,
    message: z.string().max(RECENT_COMMIT_MESSAGE_MAX),
    parents: z.number().int().min(0).max(100),
    verified: z.boolean(),
    author: HostAccountSchema.optional(),
    committer: HostAccountSchema.optional(),
    webFlow: z.boolean().optional(),
    authorIsBot: z.boolean().optional(),
}).strict();
/** What `CodeHost.recentCommits` answers: the newest commits of one branch, newest first, and whether that is every commit asked for (`complete` false when the host cut the list or an entry was unusable). */
export const RecentCommitsReadSchema = z.object({ commits: z.array(RecentCommitSchema).max(RECENT_COMMITS_MAX), complete: z.boolean() }).strict();
const EventBase = { eventId: ExternalIdSchema, host: PluginKindSchema, occurredAt: ISO_TIME.optional() };
/**
 * What happened at the host, in neutral words. Every adapter maps its own webhooks (or its poller's findings) to these. `eventId` is the host's delivery id
 * (or the poller's own stable id) so a repeat is dropped; nothing is trusted from the event beyond which change request or branch to look at again.
 */
export const CodeHostEventSchema = z.discriminatedUnion("type", [
    z.object({ ...EventBase, type: z.literal("change_request.opened"), ref: ChangeRequestRefSchema, actor: z.string().max(200).optional() }).strict(),
    z.object({ ...EventBase, type: z.literal("change_request.updated"), ref: ChangeRequestRefSchema, actor: z.string().max(200).optional() }).strict(),
    z.object({ ...EventBase, type: z.literal("change_request.merged"), ref: ChangeRequestRefSchema, actor: z.string().max(200).optional() }).strict(),
    z.object({ ...EventBase, type: z.literal("change_request.closed"), ref: ChangeRequestRefSchema, actor: z.string().max(200).optional() }).strict(),
    z.object({ ...EventBase, type: z.literal("review.submitted"), ref: ChangeRequestRefSchema, state: ReviewStateSchema, actor: z.string().max(200).optional() }).strict(),
    z.object({ ...EventBase, type: z.literal("comment.created"), ref: ChangeRequestRefSchema, commentId: ExternalIdSchema, actor: z.string().max(200).optional() }).strict(),
    z.object({ ...EventBase, type: z.literal("check.completed"), repository: RepositoryRefSchema, revision: RevisionSchema, name: z.string().min(1).max(200), conclusion: CheckConclusionSchema }).strict(),
    z.object({ ...EventBase, type: z.literal("revision.pushed"), repository: RepositoryRefSchema, branch: BranchNameSchema, revision: RevisionSchema }).strict(),
    /** M7 slice 2 (decision 252b, TE-IF3, add-only): the host says a deployment of `revision` to `environment` is in this state. The after-merge watcher resolves `revision` itself; nothing here is believed beyond which commit and environment to look at. */
    z.object({ ...EventBase, type: z.literal("deployment.status"), repository: RepositoryRefSchema, revision: RevisionSchema, environment: DeploymentEnvironmentSchema, state: DeploymentStateSchema }).strict(),
]);
export const CODE_HOST_EVENT_TYPES = CodeHostEventSchema.options.map((option) => option.shape.type.value);
