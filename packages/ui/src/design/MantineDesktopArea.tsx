import { Button, Input, Paper, Table, Tabs, Title } from "@mantine/core";
import type { ComponentProps, ReactNode } from "react";
import type { TabsProps } from "./Tabs.js";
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

function MantineArticle({ className, ...props }: ComponentProps<"article">) {
 return <Paper component="article" withBorder {...props} className={`rv-mantine-panel ${className ?? ""}`} />;
}

function MantineTabs({ label, value, defaultValue, onValueChange, items }: TabsProps) {
 return <Tabs {...(value === undefined ? {} : { value })} {...(defaultValue === undefined ? {} : { defaultValue })}
  onChange={next => { if (next !== null) onValueChange?.(next); }} keepMounted={false}>
  <Tabs.List aria-label={label} className="rv-mantine-tabs">
   {items.map(item => <Tabs.Tab key={item.value} value={item.value} disabled={Boolean(item.disabled)}>{item.label}</Tabs.Tab>)}
  </Tabs.List>
  {items.map(item => <Tabs.Panel key={item.value} value={item.value} className="rv-tab-panel">{item.content}</Tabs.Panel>)}
 </Tabs>;
}

function MantineTable(props: ComponentProps<"table">) {
 return <Table {...props} highlightOnHover />;
}

const controls = { Article: MantineArticle, Button: MantineButton, Heading: MantineHeading, Input: MantineInput, Panel: MantinePanel, Table: MantineTable };
const workspaceControls = { ...controls, Tabs: MantineTabs };
const adminControls = { ...controls, Tabs: null };

/** Share Mantine controls through nested pages and portals in the migrated area. */
export function MantineDesktopArea({ children, workspace = false }: { children: ReactNode; workspace?: boolean }) {
 return <MantineAppearance><DesktopControls.Provider value={workspace ? workspaceControls : adminControls}>{children}</DesktopControls.Provider></MantineAppearance>;
}
