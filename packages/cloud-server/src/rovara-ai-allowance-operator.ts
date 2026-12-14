// Operator tooling only (AI-ALLOWANCE 1214): deliberately not exported by the server index or mounted on any route. Rovara's operator raises or changes one company's one-time Rovara AI allowance;
// a company's own owner or admin cannot (no app route writes the item, and the gateway's role only reads it). Run through scripts/rovara-ai-allowance.mjs with local operator credentials.
import { GetCommand, TransactWriteCommand, type DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";
import { buildAuditRecord } from "./audit-log.js";
import { allowanceOfItem, COMPANY_ID, ROVARA_AI_ALLOWANCE_SORT_KEY, validAllowanceMicros, type RovaraAiAllowance } from "./company-store.js";
import { auditAppendItems } from "./dynamo-stores.js";

type Db = Pick<DynamoDBDocumentClient, "send">;
/** An operator's identity is its STS ARN (`aws sts get-caller-identity`), never a name typed on the command line. */
export const OPERATOR_ARN = /^arn:aws(?:-us-gov|-cn)?:[a-z]+::\d{12}:(?:user|assumed-role|role)\/[^\s]{1,150}$/u;
const keyOf = (companyId: string) => ({ pk: `COMPANY#${companyId}`, sk: ROVARA_AI_ALLOWANCE_SORT_KEY });

/** The company's allowance as stored: undefined when it has none. Throws when the item does not read. */
export async function readCompanyAllowance(db: Db, tables: { companies: string }, companyId: string): Promise<RovaraAiAllowance | undefined> {
  if (!COMPANY_ID.test(companyId)) throw new Error("operator setting refused");
  const read = allowanceOfItem((await db.send(new GetCommand({ TableName: tables.companies, Key: keyOf(companyId), ConsistentRead: true }))).Item, companyId);
  if (read === null) throw new Error("company allowance unreadable");
  return read;
}

/**
 * Sets one company's allowance (micro-dollars, 0 to the backend's ceiling) and appends its audit record, in ONE transaction: both apply or neither. Conditional on the version read just before (a concurrent change
 * makes the operator read again). Gives a company that had none its first allowance too (an existing company then has one from now on).
 */
export async function writeCompanyAllowance(
  db: Db, tables: { companies: string; audit: string },
  input: { companyId: string; allowanceUsdMicros: number; operatorArn: string; expectedVersion: number }, now: () => Date = () => new Date(),
): Promise<number> {
  if (!COMPANY_ID.test(input.companyId) || !validAllowanceMicros(input.allowanceUsdMicros) || !OPERATOR_ARN.test(input.operatorArn) || !Number.isSafeInteger(input.expectedVersion) || input.expectedVersion < 0) throw new Error("operator setting refused");
  const record = buildAuditRecord({
    companyId: input.companyId, actor: { developerId: "operator", name: input.operatorArn, type: "operator" }, action: "company.rovara_ai_allowance.changed", via: "operator",
    subject: "company:rovara_ai_allowance", detail: `allowance ${String(input.allowanceUsdMicros)} micro-dollars`,
  }, now());
  const version = input.expectedVersion + 1;
  await db.send(new TransactWriteCommand({ TransactItems: [
    { Put: { TableName: tables.companies, Item: { ...keyOf(input.companyId), companyId: input.companyId, allowanceUsdMicros: input.allowanceUsdMicros, version, updatedAt: record.at, updatedBy: input.operatorArn },
      ...(input.expectedVersion === 0 ? { ConditionExpression: "attribute_not_exists(pk)" } : { ConditionExpression: "#version = :version", ExpressionAttributeNames: { "#version": "version" }, ExpressionAttributeValues: { ":version": input.expectedVersion } }) } },
    ...auditAppendItems(tables.audit, record),
  ] }));
  return version;
}
