# Deploying Rovara Cloud

This guide is for Rovara staff who deploy **Rovara Cloud**: the web app and Cloud's server
(`packages/cloud-server`), on top of an existing **Rovara Code** install. Cloud has no user pool, workers or
Slack service of its own. People sign in to Cloud through Code, and Cloud calls Code's API as them, so
anyone Code lets in can use Cloud, with the projects Code gives them.

For a new company the order is always:

1. **Deploy Rovara Code.** See [Installing Rovara](https://github.com/PrepLabsAI/Rovara/blob/mainline/docs/install.md). Code brings the sign-in, the user pool (or
   Slack, or the company's OIDC), the workers and everything else.
2. **Deploy Rovara Cloud** through its own release pipeline. That's this guide.
3. **Register Cloud with Code**, once, as a Code administrator.

```mermaid
flowchart LR
  B[Browser] --> CF[CloudFront]
  CF -->|/app/assets/*| S3[(S3: the built app,<br/>every release's files)]
  CF -->|everything else| L[Lambda: Cloud's server]
  L --> D[(DynamoDB: sign-ins KMS-sealed,<br/>Cloud's sessions, comments, viewers)]
  L -->|sign-in and API calls<br/>as the person| C[Rovara Code install]
  C --> P[Code's sign-in:<br/>its user pool, Slack or OIDC]
  F[Cloud's first address<br/>HTTP API] -->|308, same path| CF
```

## What gets deployed

**`rovara-cloud-<env>-web`** (`infra/lib/cloud-web.ts`) is Cloud. A release causes no gap: any number of
copies of the server run at once, and a release switches them to the new version together (#11).

- **CloudFront**, at Cloud's HTTPS address (`CloudUrl`).
  - `/app/assets/*` comes from **S3**. Every release's files stay, so a page opened before a release
    still finds its chunks.
  - Everything else goes to **Lambda** (`scripts/cloud-lambda.ts`): the page shell, with a fresh nonce
    on each request, and Cloud's API.
- **DynamoDB**, one table (`packages/cloud-server/src/dynamo-stores.ts`). It is kept if the stack is
  deleted, and can be restored to any point in time. It holds:
  - **Sign-ins,** under a hash of the cookie, never the cookie. Their tokens are sealed with the stack's
    own **KMS key**, which only the function's role may use. A sign-in ends after 12 hours unused or 7
    days after it started, and signing out also ends it at Code.
  - **Cloud's sessions,** with their followers and comments.
  - **Who is viewing** a session.
- **Settings read at run time:** the function reads its own address from the SSM parameter
  `/rovara-cloud/<env>/web/origin`, and its client secret from Secrets Manager. It reads both again every
  five minutes, so a new secret needs no restart.

**`rovara-cloud-<env>-app`** (`infra/lib/cloud-app.ts`) is Cloud's first address, `FirstUrl`. It used to run
Cloud on one Fargate task. Now its HTTP API answers every request with a **308** to the same path and query
at `CloudUrl`, from a small function, so old links and bookmarks still work.

It also makes **Cloud's client secret**, `rovara-cloud/<env>/code-client-secret`, which the web stack reads by
name. The secret starts as a placeholder and is kept if the stack is deleted.

**Left behind when the Fargate app went** (kept on delete), to remove by hand once you're sure:
- the EFS file system that held Cloud's sessions, already copied to the table, and its backups;
- the Fargate sign-ins' KMS key;
- the old log group.

**The release check.** While a release's change sets execute, the pipeline asks `CloudUrl` for `/app` and
`/v1/web/me` every second. Any 5xx or failed connection fails the release, even if the deploy succeeded, and
the errors are listed in the deploy step's log.

## The release pipeline

Cloud has its own release pipeline, `rovara-cloud-release` (stack `rovara-cloud-release-pipeline`, `CloudReleaseStack` in
`infra/lib/cloud-release-pipeline.ts`; #381). It is independent of Rovara Code. It reads no Code source, commit, check or
install, and it never deploys the model gateway: Code's release deploys that. A `vX.Y.Z` tag on `cloud/next` releases
Cloud's web and app stacks to beta, then to production. Beta deploys on its own once its preflight passes; production waits
for a person's approval.

The pipeline is in SUPERSEDED mode (the same as Code's release pipeline). Only one run can wait in front of a locked stage, and a
newer release replaces an older one waiting there. A run inside a stage is never replaced: the run waiting at Production's Approve
keeps Production locked until you approve it, reject it, or it times out, and the newest release waits in front of Production.
To release the newest tag, reject the run waiting at Approve (or approve it) and the newest run then enters Production.
A hand-started check-only or rollback run is replaced the same way: while it waits in front of Production, a newer tag's run
that finishes beta replaces it (and it replaces an older release waiting there). Push no tag until a hand-started run has
entered Production, and if one is replaced, start it again.

```mermaid
flowchart LR
  T[vX.Y.Z tag<br/>on cloud/next] --> S[Source:<br/>PrepLabsAI/Rovara-cloud]
  S --> BP[Beta preflight<br/>read-only] --> BD[Beta deploy<br/>change sets] --> BR[Beta proof<br/>then last good]
  BR --> PP[Production preflight<br/>joins beta's proof] --> PA{Approve<br/>production} --> PD[Production deploy] --> PR[Production proof<br/>then last good]
```

Every step is the stage CLI, `node ops/pipeline/stage.ts <beta|production> <preflight|web-app|proof>`. It reads
nothing of Code's. It refuses every input Code's old single release pipeline used to hand the Cloud steps
(`CODE_CTX`, `CODE_RELEASE`, `CODE_SHA`, a Code clone, a gateway digest, `CLOUD_PROD`, `CLOUD_REF` and the rest),
rather than ignoring one that is set.

The stage CLI and its rules (gates, rollback floors, protected list, gate policy) always come from `cloud/next`,
never from the tag being released. The tag is the candidate: the stage CLI builds and deploys it from a worktree of
its own. Beta's preflight pins the `cloud/next` commit it ran from (`PIPELINE_SHA`), and every later action of the run,
production's included, runs that same commit. So an old tag, a rollback target above all, can never bring older,
weaker rules with it, and a tag cut before the pipeline existed can still be released or adopted.

- **Source.** Only `PrepLabsAI/Rovara-cloud`, triggered by a `vX.Y.Z` tag (never a prerelease tag like `v1.2.3-rc1`
  or a branch push). The release is the one release tag on the run's source commit, and that commit must be on
  `cloud/next`. A commit with no release tag, or with two, releases nothing. Nothing falls back to a recorded release.
- **Preflight** (read-only). It builds the tag in a worktree and runs these gates:
  - `gitleaks`;
  - `own-key-backfill`;
  - `contract-drift`: the tree's own `npm run contract:drift -- check` against the pinned Code snapshot, schemas and
    text rules, exactly as CI runs it;
  - `rollback-floor`.

  It then previews the web and app change sets and runs `change-set-integrity` and `protected` on them. A pushed tag
  older than what the environment runs is refused: a rollback is started by hand.
- **Approve** (production only). A person approves production's run. The message names the release
  (`#{ProductionPreflight.SUMMARY_LINE}`). The promotion summary, gates and change sets are in the preflight's build log.
  Beta has no approval: its deploy starts when its preflight passes. Production's preflight takes beta's *proof* state,
  so production can only run a tag whose beta proof passed in the same execution.
- **Deploy.** It executes exactly the change sets the preflight made (for production, the ones a person approved): same id, same template hash.
  The release check runs around them: while the change sets execute, `CloudUrl` is asked for `/app` and `/v1/web/me`
  every second, and any 5xx or failed connection fails the release.
- **Proof.** `web-live` checks three things:
  - the web stack's `DeployedCloudSha` is the tag's commit;
  - `CloudUrl` answers 200;
  - `/v1/web/me` answers 401 when signed out.

  Then the run is recorded as last good in `/rovara-cloud/<env>/cloud-release/last-good`, an SSM String parameter in
  the pipeline's account. It never reads or writes the old single release pipeline's records under `/release/`.

It runs in the production account, which holds the GitHub connection. Each environment has its own CodeBuild project,
`rovara-cloud-release-pipeline-<env>`. Its role can do only three things:
- assume that environment's CDK bootstrap roles (the production account's for production, the beta account's for beta);
- read and write its own records;
- use the GitHub connection.

It has no administrator access, assumes no release role and is held by the stack's permissions boundary. The pipeline
never deploys itself: the stage CLI names Cloud's web and app stacks only.

### Setting it up (once)

The beta account's bootstrap must trust the production account. Run this once, as the beta account:

```sh
npx cdk bootstrap aws://<beta account>/us-east-1 --trust <production account> --trust-for-lookup <production account> \
  --cloudformation-execution-policies arn:aws:iam::aws:policy/AdministratorAccess
```

Then, as the production account, from a checkout of `cloud/next`:

```sh
npm ci && npx tsc -b infra
npx cdk deploy RovaraCloudRelease --app 'node infra/dist/bin/agentx.js' -c rovaraCloudRelease=on -c agentxRegion=us-east-1 \
  --parameters GitHubConnectionArn=<connection ARN> --parameters BetaAccountId=<beta account>
```

`GitHubConnectionArn` is an authorized CodeConnections GitHub connection that can read `PrepLabsAI/Rovara-cloud`.
No account id is in git. Each environment's settings, which are its Code install's address (`CodeUrl`) and its deploy
switches, come from `ops/pipeline/switches.json`. The pipeline never takes them from a run. Run the command above again
after a change to `cloud-release-pipeline.ts`: the pipeline never deploys itself.

### Releasing

```sh
git tag v<x.y.z> origin/cloud/next && git push origin v<x.y.z>
```

Beta deploys by itself. Check its proof in the CodePipeline console, then approve production.

- **A check-only run** (the first run in each environment, or any time). Start it by hand on the commit of the tag that is
  live, with `PIPELINE_MODE=adopt`. CodePipeline names a source revision by commit only, and the stage CLI releases
  the one release tag on that commit:

  ```sh
  aws codepipeline start-pipeline-execution --name rovara-cloud-release \
    --source-revisions "actionName=GitHub,revisionType=COMMIT_ID,revisionValue=$(git rev-parse '<live tag>^{commit}')" \
    --variables name=PIPELINE_MODE,value=adopt
  ```

  It compares the live stacks with what it would deploy: every change set must be empty, or it stops. It then
  records the live release as last good, changing nothing. A release or rollback run in an environment with no
  last-good record of this pipeline is refused (exit 42) until this has run there.
- **A rollback.** Start the run by hand with the older tag's commit as its source revision and `PIPELINE_MODE=rollback`.
  `node ops/pipeline/stage.ts <env> rollback-plan` (with `ROVARA_EXPECTED_DEPLOY_ACCOUNT` and `AWS_REGION` set)
  prints the exact command. It checks the target against the trunk, what is live, and the rollback
  floors (`ops/pipeline/rollback-floors.json`), which the preflight checks again. A rollback deploys web and app only,
  beta first, then production after its approval.

### Cutover from Code's pipeline (#381)

Until #381, Code's `AgentXProductionRelease` released Cloud and the gateway through Cloud's stage CLI. Rovara Code
PR #1582 took Cloud out of it: Code's pipeline now has Code as its only source and releases the gateway with its own
scripts. Do these steps in order, so that two pipelines never deploy Cloud's stacks:

1. **Code's pipeline no longer runs Cloud's steps.** Code PR #1582 is merged, and `AgentXProductionRelease` is
   redeployed with it: it has no `CloudGitHub` source any more. Check before anything below:

   ```sh
   aws codepipeline get-pipeline --name AgentXProductionRelease --region us-east-1 \
     --query 'pipeline.stages[0].actions[].configuration.FullRepositoryId'
   ```

2. **Drain the old Cloud pipelines.** Reject every waiting run in `rovara-cloud-beta-release` and
   `rovara-cloud-production-release`, and every Cloud run still waiting in `AgentXProductionRelease`. Then delete the old
   pipelines' stacks, `rovara-cloud-beta-pipeline` and `rovara-cloud-production-pipeline`, and the release actions stack,
   `rovara-cloud-release-actions`. Done on 2026-11-27, with their retained buckets and log groups and the beta role
   `rovara-cloud-beta-release`. The beta gateway repository's policy still holds a `ProductionReleasePull` statement that
   names the deleted production build role and grants nothing; remove it the next time that policy is edited.
3. **Deploy `rovara-cloud-release`** (above). Run it once in check-only mode on the tag that is live. Beta first:
   it runs without an approval; check its proof. Then approve production.
4. **Tag the first release through it.** Beta deploys by itself; check the proof, then decide on production.

Keep the old pipeline's records, `/rovara-cloud/<env>/release/last-good`. Code's gateway release reads them once,
read-only, as its handover check. This pipeline never reads or writes them.

### Web stack parameters a release keeps

**Which company:** Cloud takes each person's company and company role only from Rovara Code's access check (DEC 253z).
A person Code names no company for is refused on every company route ("You're not in a company yet."). The web stack has
no company setting.

*Upgrading from a stack that had the `CompanyId` parameter:* the template no longer has it, so the deploy must not pass
`CompanyId` any more (CloudFormation refuses a parameter the template doesn't declare: remove it from your parameter
list or `--parameters` overrides). On staging the old stopgap value was `org_jckf8av6ri11rszcdjsa` (DEC 254), which is
exactly the company Code's access check now names for the founders, so no company data moves. Code must answer
`companyId` and `companyRole` (Code PR #820) before this Cloud is deployed, or every company route refuses.

The web stack takes `GatewayMeterTableName` (default empty: an install with no model gateway, where People and limits says "not connected yet"):
pass the gateway stack's **Meter** resource's physical table name on the first update that enables People and limits. Compare the gateway's `Issuer` output with `CodeUrl` plus `/v1/auth` before that update; they must match
exactly. The web role gets only conditioned item reads on that table. Subsequent release deploys keep the parameter, as for the product key settings.

The web stack also takes `GatewayProductMeterTableName` (default empty): the gateway stack's **ProductMeter** resource's physical table name. With it, the AI for this app page says when the company's monthly app-AI limit (the ceiling an admin set) is reached; without it the page says the limit and nothing about reaching it. The web role gets exactly `dynamodb:GetItem` on that one table, on company keys, in its policy and its permission boundary. Pass it with the Meter table name; later release deploys keep it.

"Your own Bedrock" (`docs/bedrock-byo.md`) has no switch and no parameter to set (DEC 254zzz520). The gateway stack with product AI
always carries the retained broker role and the external-id key, and the web stack gives the server the role template's address
(`BEDROCK_ROLE_TEMPLATE_URL` in `infra/lib/cloud-web.ts`: the file on the public repo's mainline) whenever `ModelGatewayUrl` is set. The
set-up command checks the downloaded file against the SHA-256 the gateway pins, so a file that differs from this release's template stops
before any role is made. A company's saved, sealed role is what turns it on for that company; none saved: `404 not_set_up`. With
`ModelGatewayUrl` empty the Bedrock routes answer 501.

The smart Just answer (the Ask boxes and the start box's suggestion) has no switch: it is always on, and Code decides who may ask. A Code that does not serve its routes answers "not available on this Rovara yet", which the app says as it is.

## Release order with Code: Cloud's text parsers ship first

Cloud and Code are released separately, so for a while a newer one runs against an older other. Cloud used to be strict about the **text** Code sends (the "Setup needs repair" sentence, the wiki build's sentences and
many of Code's refusals were matched word for word), so a reworded Code sentence blanked a card. It no longer is: see the rule below. The only exact matches left pick Cloud's OWN words for a 404 (a member or feature that is
not there) and the routes' "not available yet" answers; a reworded Code message there falls to the status-based words and never blanks a card.

**Rule (2026-12-03): the website shows whatever user-facing text the engine sends.** Cloud keeps no list of Code's sentences or end words and parses no Code prose strictly, so rewording a Code sentence can no longer blank
a card or panel and Cloud does not have to be released before Code for it. Cloud reads a sentence's SHAPE only (a string, no control character, at most 400 characters) and draws it as plain text; a word it does not know
reads as a generic state ("The wiki build stopped.") beside Code's own sentence. Values that decide permission, money or role stay strict enums (see the Batch show-engine-text PR). A refusal route shows Code's own sentence for its 400, 402, 403, 409, 429 and 503 with Code's status and code (`engineRefusal`); a 401, a 404 and any other 5xx stay Cloud's fixed words (a sign-in matter, anti-enumeration, fault hiding), as do sign-in, step-up and token codes.

- **Check it before every Code install:** `npm run contract:drift -- check --code-ref <the Code release ref> --code-repo <a Code clone>`. The SCHEMA drifts still fail the check. The text rules
  (`scripts/contract-drift/text-rules.ts`) are ADVISORY notes about the few places where Cloud picks one of its own sentences by an exact match of Code's refusal message; a note never fails the check and needs no re-pin to ship.
- **Do not add a strict parser of Code prose.** Show the sentence Code sent (`packages/cloud-server/src/engine-text.ts`) and key behaviour on codes and facts, never on a sentence.

## Registering Cloud with Code (once)

After the first deploy, the web stack's outputs give you everything:

| Output | What it is |
|---|---|
| `CloudUrl` | Cloud's web app |
| `CallbackUrl` | The redirect Code must allow for Cloud |
| `RegisterWithCode` | The registration command, with that redirect filled in |
| `ClientSecretName` | Where Cloud reads its secret |

1. As a Rovara Code administrator (`npx @preplabsai/rovara-code login --admin` against Code), run
   `RegisterWithCode`. It registers the confidential sign-in client `rovara-cloud` with full access, and
   writes its secret, shown only once, to `rovara-cloud-secret.txt`.
2. Put the secret into Cloud, then delete the file:

   ```sh
   aws secretsmanager put-secret-value --region us-east-1 --secret-id rovara-cloud/<env>/code-client-secret \
     --secret-string "$(cat rovara-cloud-secret.txt)" && rm rovara-cloud-secret.txt
   ```

3. Within five minutes, open `CloudUrl` and sign in. You go through Code's sign-in and come back to Cloud.

A later release keeps the secret. To rotate it, run `admin sign-in-client update rovara-cloud --rotate-secret
--secret-file <file>` on Code, then repeat steps 2 and 3.

## Running it

- **Who can sign in:** whoever Code's sign-in admits. Change that on Code (its user pool groups, Slack or
  OIDC settings), not on Cloud.
- **Logs:** the web stack's log group (the function's).
- **Sign everyone out:** delete the `SIGNIN#` items in the table. Their tokens stay valid at Code until they
  expire there; ending them at Code is Code's "end all sessions".

## Running it on your computer

```sh
npm run build:web
ROVARA_CODE_URL=https://<code api> ROVARA_CLIENT_SECRET_FILE=<file> npm run cloud:local
```

This needs the client registered with `--loopback`. See `packages/cloud-server/README.md`.

## Removing it

Delete `rovara-cloud-<env>-app` and `rovara-cloud-<env>-web`, and `rovara-cloud-release-pipeline` once no
environment is released any more. Some resources are kept on delete; remove them by hand once you're sure:
- the table and its KMS key;
- the assets bucket;
- the client secret;
- the log groups;
- anything the Fargate app left behind (above).

On Code, remove the client with `admin sign-in-client remove rovara-cloud`.

## Required own-key backfill before the AI-default release

Existing companies with a connected Anthropic key or company Bedrock connection and no saved agent source must keep that source. Run this migration before deploying either the gateway default change or Cloud. New companies without a connection keep the billed Rovara AI default. Existing saved choices, including fallback order and damaged rows, are never overwritten.

The controller runs this with staging-aws.sh on staging first, then with the approved production operator session before rollout. Builders do not run AWS. Use the installed issuer (`CodeUrl` plus `/v1/auth`) and the exact company/product-key tables from that environment's Cloud web stack (CompanyTableName output, CodeUrl and ProductKeysTableName parameters). Do not substitute another environment's table or issuer.

Build the operator code locally:

```sh
npx tsc -b packages/cloud-server
```

Required sequence, with local operator credentials provided by the controller's existing wrapper:

```sh
node scripts/agent-own-key-backfill.mjs --dry-run --region "$AWS_REGION" --issuer "$CODE_ISSUER" --company-table "$COMPANY_TABLE" --product-table "$PRODUCT_KEYS_TABLE"
node scripts/agent-own-key-backfill.mjs --apply --region "$AWS_REGION" --issuer "$CODE_ISSUER" --company-table "$COMPANY_TABLE" --product-table "$PRODUCT_KEYS_TABLE"
node scripts/agent-own-key-backfill.mjs --dry-run --region "$AWS_REGION" --issuer "$CODE_ISSUER" --company-table "$COMPANY_TABLE" --product-table "$PRODUCT_KEYS_TABLE"
node scripts/agent-own-key-backfill.mjs --check --region "$AWS_REGION" --issuer "$CODE_ISSUER" --company-table "$COMPANY_TABLE" --product-table "$PRODUCT_KEYS_TABLE" \
  --record "/rovara-cloud/$ROVARA_ENV/release-checks/agent-own-key-backfill"
```

1. Review and retain the dry-run count and company/source list. Dry-run is also the default; it performs no writes.
2. Apply prints a complete read-only preview before the first write. Each candidate uses a transaction: its connection document revisions must still match and its AGENT_AI row must still be absent. Anthropic precedes Bedrock when both are connected, matching former own-key precedence. Only an existing AGENT_AI record kind is written, with source, version 1, timestamp and `updatedBy: backfill:DEC254zzz279`. No fallback is invented.
3. A concurrent choice or connection change refuses that company's transaction and exits unsuccessfully. Rerun dry-run and review the fresh list; do not force an overwrite. Uncertain writes or unreadable metadata also fail the run; a rerun safely discovers any write that already committed.
4. The final dry-run must show count 0. A rerun makes no write attempts and preserves saved versions/timestamps. Retain the apply and zero-candidate logs with release evidence. Run the `--check` command above again against the target environment immediately before the gateway rollout; a nonzero exit stops that rollout. A key connected after the backfill with no saved choice is preserved by gateway admission (Anthropic first, then Bedrock); only a company with neither defaults to company-billed Rovara AI. An explicit saved Rovara choice still wins. Connection-read failures refuse before any hold or send.

The command scans every page of both tables with consistent reads. Companies contributes company identifiers; ProductKeys contributes only partition/sort-key identifiers for `_learning` and `_company` metadata under the exact installed issuer. This includes connected companies with no Companies rows. It then reads only the two relevant parsed connection documents. Discovery errors abort the complete preview before any write. It never reads sealed key contents, decrypts a key, calls a provider or creates a feature switch. Operator apply requires the controller's existing DynamoDB transaction authority for these tables; no grant is added by this change.

**The release pipeline reads the recorded result, not the tables** (Rovara-cloud#313). Its preflight's `own-key-backfill` gate runs `--check --release-stack rovara-cloud-<env>-web --lookup-role <deploy account's CDK lookup role> --marker /rovara-cloud/<env>/release-checks/agent-own-key-backfill` before any change set is made. The CDK lookup role is denied `kms:Decrypt`, so it can't scan the Companies or ProductKeys tables (both encrypted with KMS keys); it reads the web stack (`CodeUrl` plus `/v1/auth`, `CompanyTableName`, `ProductKeysTableName`) and the SSM String parameter the operator's last `--check ... --record` wrote. The release passes only if that record names this stack's own issuer and both tables, zero pending companies and a valid time; a missing, other-install, pending or malformed record blocks it. `--record` writes only after a run with zero candidates, and holds identifiers and counts only (issuer, table names, companies scanned, time), never company ids. Re-run the `--check ... --record` line after the backfill and before the first release of each environment; it needs an operator session that can read both tables. For cross-account beta, the parameter and the lookup role are in the deploy account.

After installation, prove on staging that a backfilled own-key company still uses that source, an explicit choice is unchanged, and an unconnected company defaults to company-billed Rovara AI under its caps. Sol and lead 4 Opus review the exact committed SHA before rollout.
