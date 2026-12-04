// Port lane W0, port 4: the plug-in points and the config that names the adapters.
//
// ONE registry (decisions 40, 45.5 and 51). Pratik's spec 062 phase 3 registers channel adapters at run time (an administrator
// PUTs a callback URL and gets a signing secret). That stays the way an out-of-process channel adapter joins; here it is the
// `channel` point of the same registry: such an adapter is registered under its channel id like any other, and an in-process
// adapter is named in the config file. A "plug-in point" is what decision 40 calls a plug-in kind; it is named a point here so
// it cannot be mixed up with an adapter's own kind (`github`, `linear`), which the code-host, tracker and check-runner
// contracts call `PluginKind`.
import { isBuiltin } from "node:module";
import { z } from "zod";
import { AGENTX_NAME_PATTERN } from "../names.js";
import { BrowserEvidenceRecipeSchema } from "../browser-evidence.js";
import { PluginKindSchema } from "../plugins/common.js";
import { ExternalAccountRefSchema } from "../outside-account.js";
import { PolicyHookSettingsSchema } from "../policy-hook.js";
import { MODEL_PROVIDER_ID_PATTERN, MODEL_REQUEST_FORMATS } from "./model-provider.js";
/** Every place an adapter can plug in. A new point is an interface change: the owner decides it (decision 63). */
export const PLUGIN_POINTS = [
    "code-host",
    "tracker",
    "check-runner",
    "channel",
    "worker-machines",
    "storage",
    "queue",
    "monitoring",
    "learning",
    "team-record-source",
    "identity",
    "build-system",
    "admission",
    "audit-sink",
    "approvers",
    "metering",
    "model-keys",
    /** Provisional (owner decision 58): files too big for the document store, behind `ObjectStorage`. */
    "object-storage",
    /** Owner decisions 57 and 60 (item L1): the company's standing rules, read-only. Code: a local file; Cloud: its store. */
    "company-instructions",
    /** Owner decisions 40 and 61 (item R3): signed events out, in the format of the channel events. */
    "outbound-events",
    /** Item K2 (owner decisions 60 and 61): where a model is, how to sign in to it, the request format it speaks and its prices. */
    "model-provider",
    /** Owner decision 60 (R2): where an adapter's secrets are read (`read(ref)` returns a `SecretValue`). */
    "secrets",
    /** Company-scoped, short-lived credentials for one purpose; owner-configured only, with broker rights. */
    "cloud-account",
    /** Where a project's saved environment image lives (login for one repository, list, delete). Code: a registry container on the owner's Docker; Cloud: its cloud registry. */
    "image-registry",
    /** When something is due (the nightly test run). The scheduler only says when; the core decides what starts. Code: a local timer; Cloud: its cloud scheduler. */
    "scheduler",
    /** Lane K1: tells an open page that something it shows changed (a hint of ids and numbers, never the data). Code: the install's own pages, in the process; Cloud: its cloud events service. */
    "realtime",
    /** Lane K1: sends one plain notice to one address, from the sender the owner set. Code: none (notices go through the channel adapters); Cloud: its cloud email service. */
    "email",
    /**
     * DEC 253k: whether an approved eval may spend (`EvalReservationAdapter.authority`: the stored approval plus the project's own connected customer key). Code: none, so no eval spends;
     * a deployed install with the model gateway: the gateway's `POST /v1/product/eval/authority` (`core-host/eval-authority-http.ts`). Never a repository plug-in.
     */
    "eval-reservation",
];
export const PluginPointSchema = z.enum(PLUGIN_POINTS);
/**
 * Whether a point holds one adapter (the store, the queue, a policy seam) or many by name (every code host, every channel). A
 * point that holds one has Code's default until the config names another.
 */
export const PLUGIN_POINT_CARDINALITY = {
    "code-host": "many",
    tracker: "many",
    "check-runner": "many",
    channel: "many",
    "worker-machines": "many",
    storage: "one",
    queue: "one",
    monitoring: "many",
    learning: "many",
    "team-record-source": "many",
    identity: "one",
    "build-system": "many",
    admission: "one",
    "audit-sink": "one",
    approvers: "one",
    metering: "one",
    "model-keys": "one",
    "object-storage": "one",
    "company-instructions": "one",
    "outbound-events": "many",
    "model-provider": "many",
    secrets: "one",
    "cloud-account": "one",
    "image-registry": "one",
    scheduler: "one",
    realtime: "one",
    email: "one",
    "eval-reservation": "one",
};
/**
 * What a plug-in is called: lower-case words and digits with hyphens, the same shape as an adapter's kind. This IS the plug-in contracts' `PluginKindSchema` (lane L1 keeps
 * one definition and this name for new code); it accepts a one-letter name where W0's first draft asked for two.
 */
export const PluginNameSchema = PluginKindSchema;
export class PluginRegistryError extends Error {
    code;
    constructor(code, message) {
        super(message);
        this.code = code;
        this.name = "PluginRegistryError";
    }
}
export const PLUGIN_CONFIG_VERSION = 1;
/**
 * Where a module comes from: a package name (`@rovara/plugin-github`) or a path that starts with `./` and stays inside the config
 * file's folder (the loader resolves it and checks the real path). Never a URL, an absolute path, `..`, a hidden folder or a Node
 * built-in. The config file is owner-controlled: it must never be read from repository content an agent works on, because naming a
 * module runs its code in the broker.
 */
export function isAllowedModuleSpecifier(value) {
    if (isBuiltin(value))
        return false;
    const relative = /^\.\/([A-Za-z0-9._-]+\/)*[A-Za-z0-9._-]+$/.test(value);
    const packageName = /^(@[a-z0-9][a-z0-9._-]*\/)?[a-z0-9][a-z0-9._-]*(\/[A-Za-z0-9._-]+)*$/.test(value);
    if (!relative && !packageName)
        return false;
    // Nothing may walk around (`.`, `..`) or reach into a hidden folder (`.git`, `.ssh`) after the leading `./`.
    const segments = value.split("/").slice(relative ? 1 : 0);
    return segments.every((segment) => !segment.startsWith("."));
}
export const PluginModuleSpecifierSchema = z.string().min(1).max(256).refine(isAllowedModuleSpecifier, "a package name, or a path inside the config's folder that starts with ./ (no URL, no absolute path, no .., no Node built-in)");
const JsonSettingSchema = z.record(z.string(), z.json());
/**
 * FIX-0518 (laptop only, owner-set): what one project's task sandbox may do beyond the install-wide rules. `sandboxModelHosts: "allow"` lets that project's sandboxes reach the model hosts (api.openai.com, api.anthropic.com, ...); absent or "deny" blocks
 * them, which is the default. Read only from the owner's own config file: a project, a repository or an agent cannot set it.
 */
export const LocalProjectSettingsSchema = z.object({
    sandboxModelHosts: z.enum(["allow", "deny"]).optional(),
    /**
     * TE-H1 browser evidence (DEC 241c, laptop only, owner-set): the project's start command and port (run in its sandbox), its pages, and the elements to paint over. A recipe that is there and valid turns browser evidence on for that project;
     * absent or one that does not parse means off (`browserEvidenceRecipeOf` reads it fail-closed). Read only from the owner's own config file, until the company setting (TE-D1) can be read in production.
     */
    browserEvidence: BrowserEvidenceRecipeSchema.optional(),
}).strict();
export const LOCAL_PROJECT_SETTINGS_MAX = 200;
export const PluginConfigEntrySchema = z.object({
    point: PluginPointSchema,
    name: PluginNameSchema,
    module: PluginModuleSpecifierSchema,
    enabled: z.boolean().default(true),
    settings: JsonSettingSchema.default({}),
}).strict();
/** The config file's content. Entries are created in order, so list a queue's store before the queue. */
export const PluginConfigSchema = z.object({
    version: z.literal(PLUGIN_CONFIG_VERSION),
    /** The company Code runs as (decision 45.6). Loading a config that names none is refused (#1650). It has the shape of an organization id (`org_` and 20 characters), because plug-in calls carry it as their scope (`HostScope`). */
    companyId: z.string().regex(/^org_[0-9a-z]{20}$/, "a company id looks like org_ and 20 lower-case letters or digits (the same shape a hosted install uses; code-host and tracker calls are scoped by it)").optional(),
    /**
     * Port lane L11 (laptop only, owner-set): a worker may be given the owner's own code-host token even when that token reaches every repository its owner can (a classic token, the GitHub CLI's).
     * Absent or false: such a token is refused for a worker, and a fine-grained token limited to the project's repositories is required. A cloud install ignores it.
     */
    allowBroadTokenForWorker: z.boolean().optional(),
    /**
     * Laptop only, owner-set: the outside accounts that are the owner's own, in the neutral shape (`provider`, `tenant`, `accountId`): a Linear user id (`{ "provider": "linear", "tenant": "", "accountId": "..." }`), a Jira account id
     * (`tenant` is the site, `acme.atlassian.net`). A ticket asks for work as the owner only when its tracker says an account listed here made the act (a label put on it, an assignment); anyone else's act makes the ticket wait for the
     * owner to say "Start". Absent: no tracker account is the owner's, and every ticket waits.
     */
    linkedAccounts: z.array(ExternalAccountRefSchema).max(50).optional(),
    /**
     * Port lane L13 (laptop only, owner-set): the model a task step calls, e.g. `{ "provider": "openrouter", "id": "anthropic/claude-sonnet-4.6" }`; the provider is any registered `model-provider` (item K2). Absent: the install's first provider with a key
     * (Anthropic, then OpenAI, then OpenRouter) and that provider's default model. Read only from the owner's own config; a project or a task cannot set it.
     */
    model: z.object({
        provider: z.string().regex(MODEL_PROVIDER_ID_PATTERN, "a provider id is lower-case letters, digits and hyphens (anthropic, openai, openrouter, or a `model-provider` plug-in's id)"),
        /** The request format, when the provider speaks several and the owner wants one other than its first (Bedrock: Claude through anthropic-messages, an open model through openai-completions). */
        api: z.enum(MODEL_REQUEST_FORMATS).optional(),
        id: z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._:/@~-]{0,199}$/u, "a model id is plain characters, as the provider lists it (for OpenRouter, vendor/model)"),
    }).strict().optional(),
    /**
     * Lane H (plan v3.2 section 7.5, owner-set): the company rules service this install asks before a task starts, on approvals and for company values, and the public key(s) its answers are signed with
     * (two while one is rotated). The hook can only make things stricter, and no answer is a refusal. Absent: no hook, and the install behaves exactly as before.
     */
    policyHook: PolicyHookSettingsSchema.optional(),
    /**
     * FIX-0518 (laptop only, owner-set): per-project settings, by project name, for example `{ "my-app": { "sandboxModelHosts": "allow" } }` for a project whose tests really call a model with the repository's own key. Absent: every project's sandbox is denied the model hosts.
     * A cloud install ignores it.
     */
    projectSettings: z.record(z.string().regex(AGENTX_NAME_PATTERN, "a project name is lower-case letters, digits and hyphens"), LocalProjectSettingsSchema).optional(),
    plugins: z.array(PluginConfigEntrySchema).max(64),
}).strict().superRefine((config, context) => {
    if (config.projectSettings !== undefined && Object.keys(config.projectSettings).length > LOCAL_PROJECT_SETTINGS_MAX)
        context.addIssue({ code: "custom", path: ["projectSettings"], message: `at most ${String(LOCAL_PROJECT_SETTINGS_MAX)} projects` });
    const seen = new Set();
    const one = new Set();
    config.plugins.forEach((entry, index) => {
        if (!entry.enabled)
            return;
        const id = `${entry.point}/${entry.name}`;
        if (seen.has(id))
            context.addIssue({ code: "custom", path: ["plugins", index], message: "two enabled entries name the same plug-in" });
        seen.add(id);
        if (PLUGIN_POINT_CARDINALITY[entry.point] === "one") {
            if (one.has(entry.point))
                context.addIssue({ code: "custom", path: ["plugins", index], message: `${entry.point} takes one adapter and the config enables two` });
            one.add(entry.point);
        }
    });
});
