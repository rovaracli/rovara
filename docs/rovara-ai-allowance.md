# Rovara AI allowance for new companies (AI-ALLOWANCE 1214)

A company created through `POST /v1/app/companies` gets a **one-time** allowance of Rovara's own AI (the default "Rovara" source billed to the company). It is a total and is never reset. The install's default is `CLOUD_ROVARA_AI_ALLOWANCE_USD`: whole dollars, `50` when unset, `off` for none. Companies created before this change have no allowance and are unaffected. Nothing backfills one.

## Where it lives and who enforces it

There is one item per company in the Companies table: `pk=COMPANY#<org>`, `sk=ROVARA_AI_ALLOWANCE`, `{companyId, allowanceUsdMicros, version, updatedAt, updatedBy}`.

The model gateway (Rovara Code) reads the item strongly consistent on every call that Rovara bills to the company, and holds the call to the allowance. That check is the meter's lifetime row `ROW#["allowance","rovara_ai"]`, taken in the same transaction as the other spending rows. Calls on the company's own key never count against it. A used-up allowance pauses tasks with their work kept. Once the company connects its own AI key in Admin > Models and spending, Continue resumes them.

Cloud only reports the allowance, through `GET /v1/app/org/ai-allowance` (owners and admins see the figures; members see only whether the warning or the used-up state applies, and which own AI the agents now use once they no longer run on Rovara's AI). The app shows it in the setup checklist, a banner and Admin > Models. No app route writes the item.

## A company with no allowance item (fail closed)

The item is saved right after Code makes the company, and that save can be missed: Code's answer may never come back (the person retries and is told they already have a company), or the save itself can fail. Cloud tries the save once more and then logs `cloud.company_ai_allowance_failed` at error level (alarm on it). Either way the company is still held to the default:

- Cloud stamps the company's settings item (`COMPANY#<org>` / `SETTINGS`) with `createdAt` on its FIRST save (at creation, or the first lazy save). Every later save keeps it, and an item saved before this change never gains one.
- The gateway, for a call Rovara bills to a company with no allowance item, reads that `createdAt`. At or after the install's cutoff (`GATEWAY_ROVARA_AI_ALLOWANCE_SINCE`, default `2026-12-14T00:00:00.000Z`), the company is held to the install's default (`GATEWAY_ROVARA_AI_ALLOWANCE_DEFAULT_USD`, default `50`, `off` for none; keep it equal to `CLOUD_ROVARA_AI_ALLOWANCE_USD`). With no `createdAt`, or one before the cutoff, the company was set up before the allowance and has none. A `createdAt` that does not read refuses the call (503).
- `GET /v1/app/org/ai-allowance` reports the same default for such a company.

## Operator: show or change one company's allowance

Build with `npx tsc -b packages/cloud-server`. Then run with explicit local operator credentials:

```sh
node scripts/rovara-ai-allowance.mjs show org_xxxxxxxxxxxxxxxxxxxx --region us-west-2 --companies-table COMPANIES_TABLE
node scripts/rovara-ai-allowance.mjs set  org_xxxxxxxxxxxxxxxxxxxx --usd 100 --region us-west-2 \
  --companies-table COMPANIES_TABLE --audit-table CLOUD_STATE_TABLE
```

The tool has no HTTP route, UI, server-index export or serving-role write grant. It needs an interactive terminal, shows the operator's STS ARN and asks you to type the displayed phrase. It then writes the item, conditional on the version it just read, and the audit record `company.rovara_ai_allowance.changed` (actor type `operator`) in one transaction. Both apply or neither does. The gateway applies the new amount to the next call.
