# Cloud and the model gateway

The model gateway is Rovara Code's. Its source is in the Rovara repository, and Code's release deploys it. Cloud deploys nothing of it and keeps none of its code apart from the client side described here (#385).

Cloud's server works with the gateway in two ways: it writes data the gateway reads, and it asks the gateway to run checks Cloud's own roles can't. The code for both is `packages/cloud-server/src/gateway-client/`. It was copied from the gateway's `packages/model-gateway/src/`, unchanged except where a file imported gateway code Cloud doesn't run.

```
Cloud's server ──seals a company's AI key, writes it──▶ product key table (gateway stack) ──read and opened by──▶ gateway
Cloud's server ──signed "test this connection" call─────────────────────────────────────────────────────────────▶ gateway
Cloud's server ──writes spend limits──▶ Companies table (Cloud's web stack) ──read by──▶ gateway
Cloud's server ◀──reads company spend── Meter table (gateway stack) ◀──written by── gateway
```

## What Cloud writes

- **Product keys** (`product-keys.ts`, `product-seal.ts`, `dynamo-product-keys.ts`). Two stores, one list of seven providers (Bedrock, Anthropic, OpenAI, OpenRouter, Gemini, Vertex, or an OpenAI-compatible address): Coding AI (the company's `_learning` and `_company` documents, shown as one list; Bedrock lives in `_company`) and Project AI (one project's own document). A project never links to or borrows a company source (a company admin alone connects a project's address). Keys are sealed with envelope encryption: a KMS data key and AES-256-GCM, bound to install, company, owner, source and version, under KMS purpose `rovara-product-ai-key`. Fingerprints are HMACs from the gateway stack's MAC key. Each change is one DynamoDB transaction with a request id and an expected revision. The gateway only reads and opens these rows.
- **Spend limits** (`company-store.ts`, `spend-limits-routes.ts`; `docs/spend-limits.md`). Per-project and per-person monthly limits, as `SPEND_LIMIT#PROJECT#<project>` and `SPEND_LIMIT#PERSON#<person>` items in Cloud's Companies table. A missing item means the company default.
- **Company settings** (`PUT /org/settings`). The gateway reads `settings.budgets` (the company's caps) and `settings.featureGates.lessons` (lessons' learning calls) from the company's Companies item.
- **The install's Rovara AI stop** (`rovara-ai-stop-operator.ts`; `docs/rovara-ai-stop.md`). One `INSTALL#ROVARA_AI` item in the Companies table, which an operator sets to pause Rovara's AI.
- **The own-key backfill** (`agent-own-key-backfill.ts`, run by `scripts/agent-own-key-backfill.mjs`). An operator-only migration of saved agent sources. The release pipeline's `own-key-backfill` gate checks its recorded result.

## What Cloud asks the gateway

`service-call-client.ts` sends signed calls (the wire constants and the signing types are `service-call-wire.ts`) to the gateway's `/v1/service/vertex-check`, `/v1/service/bedrock-setup` and `/v1/service/bedrock-check`. Only the gateway's role may assume Rovara's Vertex federation role and the Bedrock broker, so the gateway tests a company's Vertex or Bedrock set-up and answers one fixed word. Each call is signed with an HMAC from the product key store's KMS MAC key: Cloud's role may only generate MACs, and the gateway's may only verify them.

The provider key check (`provider-key-check.ts`) asks the provider directly, one free read-only call each, before an OpenAI, OpenRouter, Anthropic or Gemini key is sealed (for a company's coding key and a project's key alike). The gateway isn't involved.

## What Cloud reads

`gateway-meter-read.ts` reads company rows (`CO#*`) of the gateway's Meter table for People and limits. It never writes to that table.

## What the web stack needs

These parameters of `rovara-cloud-<env>-web` come from the gateway stack's outputs (see `docs/rovara-cloud-install.md`, "Web stack parameters a release keeps"):

- `ProductKeysTableName`, `ProductKeysKeyArn`, `ProductKeysMacKeyArn`: the product key table and its two KMS keys.
- `ModelGatewayUrl`: the gateway's address, for the signed calls. When it's empty, the Vertex and Bedrock connects answer unavailable.
- `GatewayMeterTableName`: the Meter table. When it's empty, People and limits says "not connected yet".

The customer role template for "Your own Bedrock" (`docs/bedrock-byo.md`) is `docs/bedrock/rovara-bedrock-role.json`. Its external id is the gateway's `rvb-` scheme (`bedrock-byo.ts`), and its trusted principal is the gateway's broker role, `RovaraBedrockBroker-<env>`.

## Changing a format

Everything above is a format the gateway also reads or writes, so a change lands in both repositories. Cloud's tests check what Cloud writes; Rovara Code's tests check what the gateway reads.

- A new field the gateway must accept ships in the gateway first, then in Cloud.
- A field Cloud stops writing is first made optional in the gateway.

Nothing in Cloud's CI compares this code with the gateway's.
