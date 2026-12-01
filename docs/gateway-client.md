# Cloud and the model gateway

The model gateway is Rovara Code's. Its source is in the Rovara repository, and Code's release deploys it. Cloud deploys nothing of it and keeps no source of its client side (#385). That client side is one package of Code, `packages/gateway-client`, named `@preplabsai/rovara-gateway-client`, and Cloud holds it as ONE VENDORED, UNPACKED TREE (below).

Cloud's server works with the gateway in two ways: it writes data the gateway reads, and it asks the gateway to run checks Cloud's own roles can't. The code for both is that package, imported by subpath (`@preplabsai/rovara-gateway-client/product-keys`, and so on); it runs in Cloud's Lambda with Cloud's own roles.

```
Cloud's server ──seals a company's AI key, writes it──▶ product key table (gateway stack) ──read and opened by──▶ gateway
Cloud's server ──signed "test this connection" call─────────────────────────────────────────────────────────────▶ gateway
Cloud's server ──writes spend limits──▶ Companies table (Cloud's web stack) ──read by──▶ gateway
Cloud's server ◀──reads company spend── Meter table (gateway stack) ◀──written by── gateway
```

## What Cloud writes

- **Product keys** (the package's `product-keys`, `product-seal`, `dynamo-product-keys`). Two stores, one list of seven providers (Bedrock, Anthropic, OpenAI, OpenRouter, Gemini, Vertex, or an OpenAI-compatible address): Coding AI (the company's `_learning` and `_company` documents, shown as one list; Bedrock lives in `_company`) and Project AI (one project's own document). A project never links to or borrows a company source (a company admin alone connects a project's address). Keys are sealed with envelope encryption: a KMS data key and AES-256-GCM, bound to install, company, owner, source and version, under KMS purpose `rovara-product-ai-key`. Fingerprints are HMACs from the gateway stack's MAC key. Each change is one DynamoDB transaction with a request id and an expected revision. The gateway only reads and opens these rows.
- **Spend limits** (Cloud's `company-store.ts`, `spend-limits-routes.ts`; `docs/spend-limits.md`). Per-project and per-person monthly limits, as `SPEND_LIMIT#PROJECT#<project>` and `SPEND_LIMIT#PERSON#<person>` items in Cloud's Companies table. A missing item means the company default.
- **Company settings** (`PUT /org/settings`). The gateway reads `settings.budgets` (the company's caps) and `settings.featureGates.lessons` (lessons' learning calls) from the company's Companies item.
- **The install's Rovara AI stop** (`rovara-ai-stop-operator.ts`; `docs/rovara-ai-stop.md`). One `INSTALL#ROVARA_AI` item in the Companies table, which an operator sets to pause Rovara's AI.
- **The own-key backfill** (the package's `agent-own-key-backfill`, run by `scripts/agent-own-key-backfill.mjs`). An operator-only migration of saved agent sources. The release pipeline's `own-key-backfill` gate checks its recorded result.

## What Cloud asks the gateway

The package's `service-call-client` sends signed calls (the wire constants and the signing types are `service-call-wire`) to the gateway's `/v1/service/vertex-check`, `/v1/service/bedrock-setup` and `/v1/service/bedrock-check`. Only the gateway's role may assume Rovara's Vertex federation role and the Bedrock broker, so the gateway tests a company's Vertex or Bedrock set-up and answers one fixed word. Each call is signed with an HMAC from the product key store's KMS MAC key: Cloud's role may only generate MACs, and the gateway's may only verify them.

The provider key check (`provider-key-check`) asks the provider directly, one free read-only call each, before an OpenAI, OpenRouter, Anthropic or Gemini key is sealed (for a company's coding key and a project's key alike). The gateway isn't involved.

## What Cloud reads

`gateway-meter-read.ts` reads company rows (`CO#*`) of the gateway's Meter table for People and limits. It never writes to that table.

`gateway-meter-read.ts` also reads, by exact key and read only: the stop rows that stop one project (`SOURCESTOP#<source>#product#<project>` and the older company-wide shapes, in the same Meter table) for the "AI is paused for this project" words, and the company-month row of the gateway's ProductMeter table (one `GetItem` of one key) to say that the company's app-AI ceiling is reached (`GatewayProductMeterTableName`, below). Without that parameter the page says the limit ("Company limit for app AI: ...") and nothing about reaching it.

## What the web stack needs

These parameters of `rovara-cloud-<env>-web` come from the gateway stack's outputs (see `docs/rovara-cloud-install.md`, "Web stack parameters a release keeps"):

- `ProductKeysTableName`, `ProductKeysKeyArn`, `ProductKeysMacKeyArn`: the product key table and its two KMS keys.
- `ModelGatewayUrl`: the gateway's address, for the signed calls. When it's empty, the Vertex and Bedrock connects answer unavailable.
- `GatewayMeterTableName`: the Meter table. When it's empty, People and limits says "not connected yet".
- `GatewayProductMeterTableName`: the gateway's **ProductMeter** table (not Meter, LearningMeter or AnswersMeter). Optional; empty: the page never says that the company's app-AI limit is reached. The web role gets one action on it, `dynamodb:GetItem`, on company keys (`CO#*`), in its policy and in the permission boundary, and nothing else (no Query, batch, Scan or write).

The customer role template for "Your own Bedrock" (`docs/bedrock-byo.md`) is `docs/bedrock/rovara-bedrock-role.json`. Its external id is the gateway's `rvb-` scheme (the package's `bedrock-byo`), and its trusted principal is the gateway's broker role, `RovaraBedrockBroker-<env>`.

## The vendored package

- `vendor/gateway-client/` holds exactly three things: `package/`, the package's files as plain files (what `preplabsai-rovara-gateway-client-<version>.tgz` of Code's pack script holds); `gateway-client.json` (its record: the Code commit it was built from, the name, size and sha256 of that tarball, the Node and TypeScript versions); and `gateway-client.sha256` (the sha256 of EVERY file of `package/`, one `<sha256>  package/<path>` line each, so `cd vendor/gateway-client && shasum -a 256 -c gateway-client.sha256` checks it by hand). The hashes are not JSON on purpose: the pipeline's secret scan reads a hash after a path with `key` or `token` in it and a `":` as a leaked key. **No archive is ever committed**: the release pipeline's secret scan (gate `gitleaks`, `ops/pipeline`) refuses a tree that tracks one, because gitleaks does not open archives and a value inside would never be scanned (Cloud #429 failed that gate with the tarball). `packages/cloud-server/package.json` depends on the folder by `file:../../vendor/gateway-client/package`, `package-lock.json` records the link (`resolved: vendor/gateway-client/package`, `link: true`), and `npm ci` links the folder into `node_modules`, so the installed copy IS the committed tree and Cloud's release pipeline needs nothing from Code: the tag is self-contained, and an old tag builds with the package it shipped with (#381). The scan reads every file of `package/` like any other source. (`dist/` is un-ignored for this folder only, in `.gitignore`.)
- **Upgrade (a Cloud change, reviewed like any other):** `npm run gateway-client:update -- --code-ref <40-hex sha> --code-repo <local Code clone>` builds the tarball of that commit with Code's own pack script, unpacks it into `package/` (replacing the old tree), rewrites the record and refreshes the lockfile. The tarball itself is never kept. Say in the pull request what changed in `packages/gateway-client` between the two commits (`git diff --stat old..new -- packages/gateway-client` in Code).
- **Order rule:** Cloud may pin a Code commit only after a Code release containing it is live in every environment Cloud serves (the gateway reads what the package writes).
- **Checks:** `npm run gateway-client:check` (offline; a test runs it): the files of `package/` are exactly the ones `gateway-client.sha256` lists with the sha256 it lists, no other file or archive sits in `vendor/gateway-client/`, and the dependency line, the lockfile link and the installed copy agree. CI's `gateway-client` job runs `npm run gateway-client:verify`: it clones PUBLIC Code at the record's commit (which must be on mainline), rebuilds the tarball, unpacks it, and compares the tarball's sha256 and EVERY file, byte for byte, with `package/` (the one place Cloud's CI reads Code). A test (`tests/contract/no-tracked-archives.test.ts`) runs the pipeline's own archive rule over every tracked file, so an archive anywhere fails CI before it fails the pipeline. A test also fails if any file of Cloud's server repeats 20 lines of the package: Cloud keeps no source copy.
- **Developing both at once:** `npm run gateway-client:link -- <Code clone>` installs the clone's package into node_modules without touching the lockfile. `check` then fails, so a linked build can't be committed or released.

## Changing a format

Everything above is a format the gateway also reads or writes, so a change lands in both repositories. Cloud's tests check what Cloud writes; Rovara Code's tests check what the gateway reads.

- A new field the gateway must accept ships in the gateway first, then in Cloud.
- A field Cloud stops writing is first made optional in the gateway.

Cloud's CI compares the vendored package with Code's source at its commit (the `gateway-client` job); it does not compare it with the gateway that is deployed, which is why the order rule matters.
