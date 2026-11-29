import type { ReactNode } from "react";
import { Text } from "@mantine/core";
import { PageHeader } from "../../design/PageHeader.js";
/** A tab the mock has and no page backs yet: it says so plainly and claims nothing about the feature. */
export function AdminComingLater({ title, children }: { title: string; children?: ReactNode }) {
 return <section><PageHeader focusOnMount title={title} />{children !== undefined && <Text maw="85ch">{children}</Text>}<Text c="dimmed" mt="xs">This part of Administration is coming in a later update.</Text></section>;
}
