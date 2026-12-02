// "Spending limit for AI checks" (AI-SETTINGS-BUILD-1202): what the project's eval budget limits, in plain words with the real numbers, and the one approved-spend status line.
// The inputs open only when Change is pressed. The long approval form stays one press away ("Approve a run"), where the check asks for it.
import { useState } from "react";
import { Button, Group, Paper, Stack, Text, TextInput, Title } from "@mantine/core";
import { EVAL_APPROVAL_COUNTS_MINUTES, productAiPath, usdToMicros, type ProductAiRead } from "../../../api/admin-product-ai.js";
import { EvalApprovalSection, type ProductAiSend } from "./ProductAiScreen.js";
import { when } from "./when.js";

/** "$4", "$12.50": dollars as a person says them. */
export const dollars = (micros: number): string => { const d = micros / 1_000_000; return `$${Number.isInteger(d) ? d.toLocaleString("en-US") : d.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`; };
/** The limit in words, from the project's own budget (never typed in): up to N AI calls and $X each time the app's AI tests run. */
export const spendingWords = (budget: ProductAiRead["evalBudget"]): string => `Rovara allows up to ${budget.calls.toLocaleString("en-US")} AI calls and ${dollars(budget.costMicros)} each time your app's AI tests run.`;
/** One status line for the approved spend (an approval is not a limit: it lets one run hold money). */
export function approvalWords(approval: ProductAiRead["evalApproval"]): string {
  if (approval === undefined) return "None approved. No spend is approved, so a final check cannot hold money for this project.";
  if (approval.state === "withdrawn") return "The approval was withdrawn because the approver's membership or role changed. Approve it again.";
  if (approval.state === "stale") return `The approval is more than ${String(EVAL_APPROVAL_COUNTS_MINUTES)} minutes old. Approve it again.`;
  return `Approved ${when(approval.approvedAt)}, up to ${approval.maxCalls.toLocaleString("en-US")} calls and ${dollars(approval.maxCostMicros)}. An approval counts for ${String(EVAL_APPROVAL_COUNTS_MINUTES)} minutes and ends if the approver's role changes.`;
}

export function SpendingLimitCard({ settings, busy, send, approveOpen = false }: { settings: ProductAiRead; busy: boolean; send: ProductAiSend; /** Open the approval form at once: a check that asks for an approval links here to make it. */ approveOpen?: boolean }) {
  const path = productAiPath(settings.project), budget = settings.evalBudget;
  const [changing, setChanging] = useState(false), [approving, setApproving] = useState(approveOpen);
  const [calls, setCalls] = useState(String(budget.calls)), [usd, setUsd] = useState(String(budget.costMicros / 1_000_000));
  const micros = usdToMicros(usd), callsOk = /^\d{1,6}$/u.test(calls) && Number(calls) >= 1, usdOk = micros !== undefined && micros > 0;
  return <Paper withBorder p="md" radius="md" aria-label="Spending limit for AI checks" component="section" data-testid="spending-limit">
    <Stack gap="sm">
      <Group justify="space-between"><Title order={3} size="h4">Spending limit for AI checks</Title>{!changing && <Button variant="default" size="xs" onClick={() => { setChanging(true); }}>Change</Button>}</Group>
      <Text size="sm" data-testid="spending-words">{spendingWords(budget)} If a run reaches either amount it stops, so a loop cannot run up a bill.</Text>
      <Text size="sm" c="dimmed">These amounts count toward this project's monthly limit.{settings.projectLimit === undefined ? "" : ` ${settings.projectLimit.message}`}</Text>
      {changing && <Group align="flex-end" gap="sm">
        <TextInput label="AI calls" inputMode="numeric" value={calls} onChange={event => { setCalls(event.currentTarget.value); }} error={callsOk ? undefined : "A whole number, 1 or more."} />
        <TextInput label="Spend (USD)" inputMode="decimal" value={usd} onChange={event => { setUsd(event.currentTarget.value); }} error={usdOk ? undefined : "An amount in dollars, above 0."} />
        <Button loading={busy} disabled={!callsOk || !usdOk} onClick={() => { void send("PUT", `${path}/eval-budget`, { calls: Number(calls), costMicros: micros }, "Spending limit saved.").then(() => { setChanging(false); }); }}>Save</Button>
        <Button variant="subtle" onClick={() => { setChanging(false); setCalls(String(budget.calls)); setUsd(String(budget.costMicros / 1_000_000)); }}>Cancel</Button>
      </Group>}
      <Title order={4} size="h5" mt="xs">Approved spend for a check run</Title>
      <Text size="sm" data-testid="approval-line">{approvalWords(settings.evalApproval)}</Text>
      <Group><Button variant="default" size="xs" aria-expanded={approving} onClick={() => { setApproving(!approving); }}>Approve a run</Button></Group>
      {approving && <EvalApprovalSection settings={settings} busy={busy} send={send} />}
    </Stack>
  </Paper>;
}
