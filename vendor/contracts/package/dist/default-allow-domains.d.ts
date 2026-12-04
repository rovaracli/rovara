/** A named set of default websites with one stated purpose. A group is kept apart so it can be found, explained and removed as a unit (see `DEFAULT_AGENT_ALLOW_GROUPS`). */
export interface AgentAllowGroup {
    readonly id: string;
    /** The name shown to people. */
    readonly name: string;
    /** Every host with the reason it is on the list. Exact names only. */
    readonly hosts: ReadonlyArray<{
        readonly host: string;
        readonly why: string;
    }>;
}
/**
 * Google Vertex AI and the Gemini API (owner decision 2026-11-17): a customer whose tests call Gemini through Vertex AI (a service account or workload identity, no API key) would otherwise get NXDOMAIN
 * from the worker's DNS firewall for every host of the call. Exact names only, the minimum for a model call plus Google sign-in from a service account key or from workload identity federation (an AWS role
 * exchanged at STS). Checked against Google's own pages on 2026-11-17: the service account token request goes to https://oauth2.googleapis.com/token, the workload identity federation token swap calls
 * sts.googleapis.com (and iamcredentials.googleapis.com when it impersonates a service account), and Vertex's endpoints are the global host and one `<location>-aiplatform` host per location.
 *
 * ONE KNOWN GAP, on purpose (security review 2026-11-17): Google's Python `google.auth.default()` asks cloudresourcemanager.googleapis.com for the project id when an AWS (workload identity) credential file is
 * used and no project is set, and fails when the name does not resolve. That host can create and label projects, so it is NOT here. A customer on workload identity sets `GOOGLE_CLOUD_PROJECT` (a service
 * account key file carries its own project id and is not affected).
 *
 * NOT on this list, on purpose, and never to be added as `*.googleapis.com` (one entry would let anyone's Cloud Storage bucket and every other Google data API through, an exit for an injected agent):
 *  - `storage.googleapis.com`, `bigquery.googleapis.com` and the other data stores. A project that needs one asks for it by name.
 *  - `www.googleapis.com`: it only appears inside the `https://www.googleapis.com/auth/cloud-platform` scope text, which is an identifier and not a call. (Google's libraries read it only for ID-token certificates and
 *    for the old key-file token address; a project that needs those asks for it.)
 *  - `*.mtls.googleapis.com` and the regional `*.rep.googleapis.com` names (context-aware access and regional endpoints, a choice of the customer's own cloud setup), the Cloud metadata server
 *    (`metadata.google.internal`, an address that only exists on Google's machines; the setup flow refuses it as a private name) and Firebase AI Logic.
 *
 * The firewall of a cloud install is one resolver for every project of the install, so the group cannot be removed for one project. To remove it, delete it from `DEFAULT_AGENT_ALLOW_GROUPS` and deploy the
 * foundation stack (infra/lib/agent-dns-firewall.ts). The broker's "already allowed" answer and a laptop's egress gateway read the same list, so they follow it.
 * A model host stays denied in a laptop's task sandbox either way (isolation/sandbox-model-deny.ts) unless the owner allows model hosts for that project. A hosted sandbox has no such deny: it had the DNS
 * firewall's NXDOMAIN for these names and now has only the hosts-file block of a project with a model row (model-helper-block.ts), the same standing as api.openai.com and api.anthropic.com. The Gemini Files
 * API, Vertex uploads and `rawPredict` can carry data to a Google project of an attacker's with that attacker's own key; the token hosts are a narrow channel through an attacker's own federation pool.
 * This is the accepted cost of the owner's decision; `accounts.google.com` (old key files' token address) is not here either.
 */
export declare const GOOGLE_VERTEX_AI_ALLOW_GROUP: AgentAllowGroup;
/** The named groups that are part of the default list, after the base names. */
export declare const DEFAULT_AGENT_ALLOW_GROUPS: readonly AgentAllowGroup[];
/** The default list: the base names, then every group's hosts in order. */
export declare const DEFAULT_AGENT_ALLOW_DOMAINS: readonly string[];
