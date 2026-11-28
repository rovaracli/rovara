import type { TabsProps } from "./Tabs.js";
import type { CheckboxProps } from "./Checkbox.js";
import type { SwitchProps } from "./Switch.js";
import { createContext, useContext, type ComponentProps, type ComponentType } from "react";
import { Link } from "react-router";

export type DesktopNavLinkProps = Pick<ComponentProps<typeof Link>, "to" | "replace" | "aria-current" | "children">;

export type DesktopButtonVariant = "primary" | "secondary" | "quiet" | "danger";
export type DesktopButtonProps = ComponentProps<"button"> & { "data-rv-button-variant"?: DesktopButtonVariant };

export const DesktopControls = createContext<{
 Article: "article" | ComponentType<ComponentProps<"article">>;
 Button: "button" | ComponentType<DesktopButtonProps>;
 Checkbox: ComponentType<CheckboxProps> | null;
 Header: "header" | ComponentType<Omit<ComponentProps<"header">, "ref">>;
 Heading: "h1" | ComponentType<ComponentProps<"h1">>;
 Input: "input" | ComponentType<ComponentProps<"input">>;
 List: "ul" | ComponentType<ComponentProps<"ul">>;
 NavLink: ComponentType<DesktopNavLinkProps>;
 Panel: "section" | ComponentType<ComponentProps<"section">>;
 Select: "select" | ComponentType<Omit<ComponentProps<"select">, "size">>;
 Switch: ComponentType<SwitchProps> | null;
 Table: "table" | ComponentType<ComponentProps<"table">>;
 Tabs: ComponentType<TabsProps> | null;
 Textarea: "textarea" | ComponentType<Omit<ComponentProps<"textarea">, "size">>;
}>({ Article: "article", Button: "button", Checkbox: null, Header: "header", Heading: "h1", Input: "input", List: "ul", NavLink: Link, Panel: "section", Select: "select", Switch: null, Table: "table", Tabs: null, Textarea: "textarea" });

export function useDesktopControls() { return useContext(DesktopControls); }
