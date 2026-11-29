// A status word with a coloured dot. Code gives the word (or its state); Cloud maps the tone to the dot's colour. The word itself keeps the default text colour so it reads in light and dark. Mantine only.
import { Badge, Box } from "@mantine/core";
import type { Tone } from "./environment-text.js";

const COLOR: Readonly<Record<Tone, string>> = { good: "green", neutral: "gray", warn: "yellow", bad: "red" };
export function ReadinessBadge({ label, tone }: { label: string; tone: Tone }) {
 return <Badge variant="default" size="md" tt="none" styles={{ root: { width: "max-content", maxWidth: "none", overflow: "visible" }, label: { overflow: "visible", textOverflow: "clip" } }} leftSection={<Box w={8} h={8} bg={`var(--mantine-color-${COLOR[tone]}-filled)`} style={{ borderRadius: "50%" }} aria-hidden="true" />}>{label}</Badge>;
}
