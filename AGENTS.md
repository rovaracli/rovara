# Rovara Cloud: notes for coding agents

Read this first. It is short on purpose. `CLAUDE.md` imports this file, so Claude Code and Codex read the same text.

## What Cloud is

Rovara Cloud is an API layer: its own server (`packages/cloud-server`) and web app (`packages/web`, `packages/ui`)
in front of a separate Rovara Code install. People sign in through Code, and every route the app calls is answered
from Code's HTTP API as that person. Cloud runs no engine: no broker, worker, CLI or user pool of its own. Its infrastructure (`infra/`) is its stacks and their
release pipeline; the model gateway is Rovara Code's. A
feature the app needs that Code's API cannot do yet starts as a Rovara Code issue, not as engine code here.

## Names

- Packages are `@agentx/*` (for example `@agentx/contracts`) except `@rovara/cloud-server` and `@rovara/audit-verifier`.
- `packages/contracts` still holds schemas of the Code engine it was copied from. Leave them until contracts is trimmed. The modules that are exactly Code's are one-line shims (`export * from "@preplabsai/rovara-contracts/<name>"`) of Code's package, vendored as an unpacked tree in `vendor/contracts/package/` (never an archive; `docs/contracts-from-code.md`, `npm run contracts:check`). Never edit a shim or the tree: change Code's module, then `npm run contracts:vendor`.

## Layout

| Path | What it is |
|---|---|
| `packages/cloud-server` | Sign-in through Code, sessions, CSRF, and the route table `src/routes.ts`. See its README. The model gateway's client side (the product key store Cloud writes and the gateway reads, the signed calls Cloud asks it, the own-key backfill) is NOT source here: it is Rovara Code's package `@preplabsai/rovara-gateway-client`, vendored as an unpacked tree in `vendor/gateway-client/package/` (never an archive) (`docs/gateway-client.md`; `npm run gateway-client:check`). The gateway itself is Rovara Code's (#385). |
| `packages/web`, `packages/ui` | The web app (`/app`): `web` is the shell, build and page handler, `ui` holds the pages and components. |
| `packages/contracts` | Shared types and schemas (zod). Browser code imports `@agentx/contracts/web` only. |
| `packages/design-tokens`, `packages/audit-verifier` | The app's design tokens; the audit ledger's verifier (used by contracts). |
| `infra/` | CDK: `lib/cloud-web.ts` (Cloud: CloudFront, Lambda running `scripts/cloud-lambda.ts`, DynamoDB), `lib/cloud-app.ts` (Cloud's first address, a redirect, and the client secret), `lib/cloud-release-pipeline.ts` (Cloud's release pipeline, `CloudReleaseStack`, #381: a `vX.Y.Z` tag on `cloud/next` releases web and app to beta, then production (production waits for a person's approval; beta does not), through the stage CLI `ops/pipeline/stage.ts`, which reads nothing of Code's and deploys no gateway), `lib/app.ts` (`-c rovaraCloudApp=<env>` makes both stacks, `-c rovaraCloudRelease=on` the pipeline). The model gateway's stacks are Rovara Code's (#385). Deploy guide: `docs/rovara-cloud-install.md`. |
| `scripts/` | `cloud-server.ts` (Cloud's server entry, also `npm run cloud:local`), the web build helpers, lint shards, the typecheck baseline and CI helpers. |
| `tests/` | `unit` (cloud-server is `tests/unit/cloud-server.test.ts`), `contract` and `web`. |

## Commands

The Node version is pinned in `.node-version`.

```sh
npm run build                                       # tsc -b and the web app (tests read built declarations)
npm run typecheck:changed                           # typecheck baseline, only files you changed
npx vitest run <test files>                         # focused tests; run the files your change touches
npx eslint <changed files>                          # lint only what you changed
npm run infra:synth                                 # synthesize the Cloud stack and its pipeline
ROVARA_CODE_URL=<code api> ROVARA_CLIENT_SECRET_FILE=<file> npm run cloud:local
npm run fake-code                                   # a fake Rovara Code with canned data (contract v0), for building screens before Code serves a route
npm run contract:table                              # contract v0 (packages/contracts/src/code-contract-v0.ts) as markdown tables
npm run contract:drift -- check                     # Code's pinned contract snapshot against Cloud's strict schemas (refresh and rules: scripts/contract-drift.ts; text rules in `scripts/contract-drift/text-rules.ts` are advisory notes only: Cloud shows Code's own sentences as sent (`packages/cloud-server/src/engine-text.ts`), never add a strict parser or list of Code prose, `docs/rovara-cloud-install.md`)
npm run build && npm run test:browser              # browser tests (Playwright, chromium) on the fake Code; first time: npx playwright install chromium; selectors live in tests/web/browser/pages
```

- If vitest can't resolve `@agentx/contracts`, its `dist` is stale: run `npx tsc -b packages/contracts`.

## Shell traps (macOS, zsh)

- **Quote globs.** zsh aborts `grep -rn foo --include=*.ts` with `no matches found`. Write `--include='*.ts'`, or use
  `git grep -n foo -- '*.ts'`.
- macOS `sed -i` needs an argument: `sed -i '' 's/a/b/' file`. There is no `timeout` command on macOS by default.

## Keep this file true

If something here is wrong, fix it in the same change that proves it wrong.
