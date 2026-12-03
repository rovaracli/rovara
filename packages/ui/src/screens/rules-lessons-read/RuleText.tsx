import { List, Spoiler, Stack, Text } from "@mantine/core";
import { visibleText } from "../../design/VisibleText.js";

type Line = { kind: "text" | "item"; text: string };
// A run-on rule such as "Plan the work. - Input: say which values... - Tests: list each case..." names each bullet with a short label and a colon.
const INLINE_ITEM = /\s+-\s+(?=[A-Z][A-Za-z ]{0,24}:)/u;
const ITEM = /^[-*•]\s+/u;
/** Rule text as lines: real line breaks are kept, "- " lines become list items, and an inline " - Label: ..." run is split into items. Plain text only, never markup. */
export function ruleLines(text: string): Line[] {
 const raw = visibleText(text).split(/\r?\n/u).map(line => line.trim()).filter(line => line !== "");
 const parts = raw.length === 1 && INLINE_ITEM.test(raw[0]!) ? raw[0]!.split(INLINE_ITEM).map((part, index) => index === 0 ? part : "- " + part) : raw;
 return parts.map(part => ITEM.test(part) ? { kind: "item" as const, text: part.replace(ITEM, "") } : { kind: "text" as const, text: part });
}
/** One rule's text on the project's How we work page: paragraphs and a proper list, folded to about four lines with "Show all". */
export function RuleText({ text }: { text: string }) {
 const lines = ruleLines(text), groups: (Line & { items?: string[] })[] = [];
 for (const line of lines) {
  const last = groups[groups.length - 1];
  if (line.kind === "item" && last?.items !== undefined) last.items.push(line.text);
  else groups.push(line.kind === "item" ? { kind: "item", text: "", items: [line.text] } : line);
 }
 return <Spoiler maxHeight={96} showLabel="Show all" hideLabel="Show less"><Stack gap={6}>{groups.map((group, index) => group.items === undefined ? <Text key={index} fz="inherit" m={0}>{group.text}</Text> : <List key={index} fz="inherit" spacing={4}>{group.items.map((item, at) => <List.Item key={at}>{item}</List.Item>)}</List>)}</Stack></Spoiler>;
}
