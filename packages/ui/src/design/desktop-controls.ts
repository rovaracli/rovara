import { createContext, useContext, type ComponentProps, type ComponentType } from "react";

export const DesktopControls = createContext<{
 Button: "button" | ComponentType<ComponentProps<"button">>;
 Heading: "h1" | ComponentType<ComponentProps<"h1">>;
 Input: "input" | ComponentType<ComponentProps<"input">>;
 Panel: "section" | ComponentType<ComponentProps<"section">>;
 Table: "table" | ComponentType<ComponentProps<"table">>;
}>({ Button: "button", Heading: "h1", Input: "input", Panel: "section", Table: "table" });

export function useDesktopControls() { return useContext(DesktopControls); }
