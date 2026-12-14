// The list of findings both the findings card and the read-only growth list draw: each finding once, grouped by review (security first), numbered, with where it is. A leaf module (no card, no press), so a card and the action box can both import it.
import { Box, Stack, Text } from "@mantine/core";
import { VisibleText } from "../../design/VisibleText.js";
import { FINDINGS_WORDS } from "./side-panel-words.js";

/** One finding as the card says it: its review, its words and where it is. */
export interface Finding { id: string; review: "security" | "code" | "other"; text: string; where?: string | undefined }
const WHERE = /^(.*\S)\s+\(([^()\s]*[./][^()\s]*)\)$/su;
/** A finding's one line split into its words and where it is (`(file:line)` at the end); the words are never rewritten. */
export const splitWhere = (text: string): { text: string; where?: string } => { const found = WHERE.exec(text);return { text: found?.[1] ?? text, ...(found?.[2] === undefined ? {} : { where: found[2] }) }; };
export const REVIEW_ORDER = ["security", "code", "other"] as const;
export const REVIEW_NAME = { security: FINDINGS_WORDS.security, code: FINDINGS_WORDS.code, other: FINDINGS_WORDS.other } as const;

/** The evidence: each finding once, grouped by review, with its number and where it is. */
export function FindingsList({ findings }: { findings: Finding[] }) {
 return <Stack gap={12} data-testid="findings-list">
  {REVIEW_ORDER.map(review => { const group = findings.filter(finding => finding.review === review);
   return group.length === 0 ? null : <Stack key={review} gap={6} component="section" aria-label={REVIEW_NAME[review]} data-review={review}>
    <Text component="h3" size="xs" fw={600} tt="uppercase" c="dimmed" style={{ letterSpacing: ".06em" }}>{REVIEW_NAME[review]}</Text>
    <Stack component="ol" gap={10} m={0} p={0} style={{ listStyle: "none" }}>{group.map(finding => { const number = findings.indexOf(finding) + 1;
     return <Box component="li" key={finding.id} data-testid="finding" data-finding={finding.id}>
      <Text size="sm" style={{ overflowWrap: "anywhere" }}><Text span inherit fw={600}>{number}. </Text><VisibleText text={finding.text} /></Text>
      {finding.where !== undefined && <Text size="xs" c="dimmed" ff="monospace" pl={20} style={{ overflowWrap: "anywhere" }}><VisibleText text={finding.where} /></Text>}
     </Box>; })}</Stack>
   </Stack>; })}
 </Stack>;
}
