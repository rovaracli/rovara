import { Badge } from "@mantine/core";
import { VisibleText } from "./VisibleText.js";

/** A number with its meaning beside it ("3 things need you"): visible on every screen, with no hover needed (G1204-114). The words come from shell/count-words.ts, the same ones the sidebar badge carries as its accessible name. */
export function CountChip({ words, testId }: { words: string; testId: string }) {
 return <Badge variant="light" size="lg" tt="none" fw={600} data-testid={testId}><VisibleText text={words} /></Badge>;
}
