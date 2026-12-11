import { List, Stack, Text } from "@mantine/core";
import { VisibleText } from "../../../design/VisibleText.js";
import type { PlanSectionsData } from "./plan-sections.js";

/** The files the plan points at, less those already listed under "Files that change": one file is shown once, under the list that matters more. */
export function onlyCited(changed: readonly string[] | undefined, cited: readonly string[] | undefined): readonly string[] {
 const shown = new Set(changed ?? []);
 return (cited ?? []).filter(item => !shown.has(item));
}

export function PlanSection({ title, items, testId }: { title: string; items: readonly string[]; testId?: string }) {
 if (items.length === 0) return null;
 return <Stack gap={2} data-testid={testId}><Text size="xs" c="dimmed">{title}</Text><List size="xs" spacing={2} aria-label={title}>{items.map((item, index) => <List.Item key={index}><VisibleText text={item} /></List.Item>)}</List></Stack>;
}

/**
 * A design or a plan as readable sections (the same ones on the details view and the Plan panel): its claims with how each works, then the files it changes, what it leaves alone,
 * what could go wrong, the code it points at and the checks planned. Nothing is shown for a part the document does not have.
 */
export function PlanSections({ data, claimsTitle = "What it says" }: { data: PlanSectionsData; claimsTitle?: string }) {
 return <Stack gap="sm" data-testid="plan-sections">
  {data.title !== undefined && <Text size="sm" fw={600}><VisibleText text={data.title} /></Text>}
  {data.claims.length > 0 && <Stack gap="xs"><Text size="xs" c="dimmed">{claimsTitle}</Text>
   {data.claims.map((claim, at) => <Stack key={String(at) + ":" + claim.id} gap={2}>
    <Text size="sm" fw={500}><VisibleText text={claim.text} /></Text>
    {claim.how.length > 0 && <List size="xs" spacing={2} aria-label={"How " + claim.text}>{claim.how.map((line, index) => <List.Item key={index}><VisibleText text={line} /></List.Item>)}</List>}
   </Stack>)}</Stack>}
  <PlanSection title="Files that change" items={data.files} testId="plan-files" />
  <PlanSection title="Not changing" items={data.notChanging} testId="plan-not-changing" />
  <PlanSection title="Risks to know" items={data.risks} testId="plan-risks" />
  <PlanSection title="Files it touches" items={onlyCited(data.files, data.cited)} testId="plan-cited" />
  <PlanSection title="Checks planned" items={data.checks} testId="plan-checks" />
 </Stack>;
}
