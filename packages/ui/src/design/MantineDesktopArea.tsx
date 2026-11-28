import { Button, Input, Paper, Table, Title } from "@mantine/core";
import type { ComponentProps, ReactNode } from "react";
import { DesktopControls } from "./desktop-controls.js";
import { MantineAppearance } from "./MantineAppearance.js";

function MantineButton({ className, color, disabled, ...props }: ComponentProps<"button">) {
 return <Button {...props} disabled={Boolean(disabled)} {...(color === undefined ? {} : { color })} className={`rv-mantine-control ${className ?? ""}`} />;
}

function MantineHeading(props: ComponentProps<"h1">) {
 return <Title order={1} {...props} className="rv-mantine-heading" />;
}

function MantineInput({ id, className, disabled, required, ref, ...props }: ComponentProps<"input">) {
 return <Input {...(id === undefined ? {} : { id })} disabled={Boolean(disabled)} required={Boolean(required)} ref={ref}
  classNames={{ input: className ?? "" }} renderRoot={inputProps => <input {...inputProps} {...props} />} />;
}

function MantinePanel({ className, ...props }: ComponentProps<"section">) {
 return <Paper component="section" withBorder {...props} className={`rv-mantine-panel ${className ?? ""}`} />;
}

function MantineTable(props: ComponentProps<"table">) {
 return <Table {...props} highlightOnHover />;
}

const controls = { Button: MantineButton, Heading: MantineHeading, Input: MantineInput, Panel: MantinePanel, Table: MantineTable };

/** Share Mantine controls through nested pages and portals in the migrated area. */
export function MantineDesktopArea({ children }: { children: ReactNode }) {
 return <MantineAppearance><DesktopControls.Provider value={controls}>{children}</DesktopControls.Provider></MantineAppearance>;
}
