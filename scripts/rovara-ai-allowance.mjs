// Operator-only, no HTTP route (AI-ALLOWANCE 1214): show or set ONE company's one-time Rovara AI allowance. Uses explicit local operator credentials, never a serving role.
// Build first: npx tsc -b packages/cloud-server
//   node scripts/rovara-ai-allowance.mjs show <org_…> --region R --companies-table T
//   node scripts/rovara-ai-allowance.mjs set <org_…> --usd N --region R --companies-table T --audit-table A
import { execFileSync } from "node:child_process";
import { createInterface } from "node:readline/promises";
import { parseArgs } from "node:util";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";
import { readCompanyAllowance, writeCompanyAllowance } from "../packages/cloud-server/dist/rovara-ai-allowance-operator.js";

const { values, positionals } = parseArgs({ allowPositionals: true, options: Object.fromEntries(["region", "companies-table", "audit-table", "usd"].map(key => [key, { type: "string" }])) });
const [command, companyId] = positionals;
const usage = "Usage: show <company> --region --companies-table | set <company> --usd <whole dollars 0-1000000> --region --companies-table --audit-table";
if (positionals.length !== 2 || !["show", "set"].includes(command) || !/^org_[a-z0-9]{20}$/u.test(companyId ?? "") || !values.region || !values["companies-table"]) throw new Error(usage);
if (command === "set" && (!values["audit-table"] || !/^[0-9]{1,7}$/u.test(values.usd ?? "") || Number(values.usd) > 1_000_000)) throw new Error(usage);
if (!process.stdin.isTTY || !process.stdout.isTTY) throw new Error("The allowance tool needs an interactive terminal");
if (process.env.AWS_CONTAINER_CREDENTIALS_RELATIVE_URI || process.env.AWS_CONTAINER_CREDENTIALS_FULL_URI || !process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) throw new Error("Export local operator credentials first");
const identity = JSON.parse(execFileSync("aws", ["sts", "get-caller-identity", "--region", values.region, "--output", "json", "--no-cli-pager"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], env: process.env, timeout: 10000 }));
const db = DynamoDBDocumentClient.from(new DynamoDBClient({ region: values.region, credentials: { accessKeyId: process.env.AWS_ACCESS_KEY_ID, secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY, ...(process.env.AWS_SESSION_TOKEN ? { sessionToken: process.env.AWS_SESSION_TOKEN } : {}) } }));
const current = await readCompanyAllowance(db, { companies: values["companies-table"] }, companyId);
const dollars = (micros) => `$${(micros / 1_000_000).toFixed(2)}`;
process.stdout.write(`${JSON.stringify({ region: values.region, companies: values["companies-table"], operator: identity.Arn, company: companyId, allowance: current === undefined ? "none" : dollars(current.allowanceUsdMicros), version: current?.version ?? 0 })}\n`);
if (command === "set") {
  const terminal = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const phrase = `Set ${companyId} Rovara AI allowance to $${values.usd}`;
    if (await terminal.question(`Type exactly: ${phrase}\n> `) === phrase) {
      const version = await writeCompanyAllowance(db, { companies: values["companies-table"], audit: values["audit-table"] }, { companyId, allowanceUsdMicros: Number(values.usd) * 1_000_000, operatorArn: identity.Arn, expectedVersion: current?.version ?? 0 });
      process.stdout.write(`Allowance saved (version ${String(version)}) and audited; the gateway applies it to the next call.\n`);
    } else process.stdout.write("No change.\n");
  } finally { terminal.close(); }
}
