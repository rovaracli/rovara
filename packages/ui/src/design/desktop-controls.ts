import type { TabsProps } from "./Tabs.js";
import { createContext, useContext, type ComponentProps, type ComponentType } from "react";

export const DesktopControls = createContext<{
 Article: "article" | ComponentType<ComponentProps<"article">>;
 Button: "button" | ComponentType<ComponentProps<"button">>;
 Heading: "h1" | ComponentType<ComponentProps<"h1">>;
 Input: "input" | ComponentType<ComponentProps<"input">>;
 Panel: "section" | ComponentType<ComponentProps<"section">>;
 Table: "table" | ComponentType<ComponentProps<"table">>;
 Tabs: ComponentType<TabsProps> | null;
}>({ Article: "article", Button: "button", Heading: "h1", Input: "input", Panel: "section", Table: "table", Tabs: null });

export function useDesktopControls() { return useContext(DesktopControls); }
