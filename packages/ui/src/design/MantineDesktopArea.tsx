import { Button, Checkbox, Flex, Input, NativeSelect, NavLink, Paper, Switch, Table, Tabs, Textarea, Title } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import type { ComponentProps, ReactNode } from "react";
import { Link } from "react-router";
import type { CheckboxProps } from "./Checkbox.js";
import type { SwitchProps } from "./Switch.js";
import type { TabsProps } from "./Tabs.js";
import { DesktopControls, type DesktopNavLinkProps } from "./desktop-controls.js";
import { MantineAppearance } from "./MantineAppearance.js";

function MantineButton({ className, color, disabled, ...props }: ComponentProps<"button">) {
 return <Button {...props} disabled={Boolean(disabled)} {...(color === undefined ? {} : { color })} className={`rv-mantine-control ${className ?? ""}`} />;
}

function MantineHeading(props: ComponentProps<"h1">) {
 return <Title order={1} {...props} className="rv-mantine-heading" />;
}

function MantineHeader(props: Omit<ComponentProps<"header">, "ref">) {
 const wide = useMediaQuery("(min-width: 640px)", true, { getInitialValueInEffect: false });
 return <Flex component="header" direction={wide ? "row" : "column"} wrap="wrap" justify="space-between" align="flex-start" gap="md" {...props} />;
}

function MantineInput({ id, className, disabled, required, ref, ...props }: ComponentProps<"input">) {
 return <Input {...(id === undefined ? {} : { id })} disabled={Boolean(disabled)} required={Boolean(required)} ref={ref}
  classNames={{ input: className ?? "" }} renderRoot={inputProps => <input {...inputProps} {...props} />} />;
}

function MantineSelect({ id, className, disabled, required, ...props }: Omit<ComponentProps<"select">, "size">) {
 return <NativeSelect {...props} {...(id === undefined ? {} : { id })} disabled={Boolean(disabled)} required={Boolean(required)} classNames={{ input: className ?? "" }} />;
}

function MantineTextarea({ id, className, disabled, required, ...props }: ComponentProps<"textarea">) {
 return <Textarea {...props} {...(id === undefined ? {} : { id })} disabled={Boolean(disabled)} required={Boolean(required)} resize="vertical" classNames={{ input: className ?? "" }} />;
}

function MantineCheckbox({ label, checked, onCheckedChange, disabled = false }: CheckboxProps) {
 return <Checkbox className="rv-check-row" label={label} checked={checked === true} indeterminate={checked === "indeterminate"}
  aria-checked={checked === "indeterminate" ? "mixed" : checked} disabled={disabled}
  onChange={event => { if (!event.currentTarget.disabled) onCheckedChange(event.currentTarget.checked); }} />;
}

function MantineSwitch({ label, checked, onCheckedChange, disabled = false, help }: SwitchProps) {
 return <Switch className="rv-check-row" label={label} aria-label={label} checked={checked} aria-checked={checked}
  {...(help === undefined ? {} : { description: help })} disabled={disabled}
  onChange={event => { if (!event.currentTarget.disabled) onCheckedChange(event.currentTarget.checked); }} />;
}

function MantinePanel({ className, ...props }: ComponentProps<"section">) {
 return <Paper component="section" withBorder {...props} className={`rv-mantine-panel ${className ?? ""}`} />;
}

function MantineList({ className, ...props }: ComponentProps<"ul">) {
 return <Paper component="ul" withBorder {...props} className={`rv-mantine-panel ${className ?? ""}`} />;
}

function MantineNavLink({ children, to, replace = false, "aria-current": current }: DesktopNavLinkProps) {
 return <NavLink component={Link} to={to} replace={replace} aria-current={current} active={current === "page"} label={children} />;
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

const controls = {
 Article: MantineArticle, Button: MantineButton, Checkbox: MantineCheckbox, Header: MantineHeader, Heading: MantineHeading, Input: MantineInput,
 List: MantineList, NavLink: MantineNavLink, Panel: MantinePanel, Select: MantineSelect, Switch: MantineSwitch,
 Table: MantineTable, Tabs: MantineTabs, Textarea: MantineTextarea,
};

/** Share Mantine controls through nested pages and portals in the migrated area. */
export function MantineDesktopArea({ children }: { children: ReactNode }) {
 return <MantineAppearance><DesktopControls.Provider value={controls}>{children}</DesktopControls.Provider></MantineAppearance>;
}
