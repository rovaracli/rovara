import { MantineProvider, createTheme, type MantineColorSchemeManager } from "@mantine/core";
import { getNonce } from "get-nonce";
import type { ReactNode } from "react";
import { useTheme } from "../theme.js";
import "@mantine/core/styles.layer.css";
import "./mantine-appearance.css";

const theme = createTheme({
 fontFamily: "var(--rv-font-ui)",
 fontFamilyMonospace: "var(--rv-font-mono)",
 headings: { fontFamily: "var(--rv-font-ui)" },
 primaryColor: "indigo",
 primaryShade: { light: 7, dark: 5 },
 defaultRadius: "md",
 respectReducedMotion: true,
});

// Rovara's appearance preference is authoritative for every migrated screen.
const colorSchemeManager: MantineColorSchemeManager = {
 get: () => "auto",
 set: () => undefined,
 clear: () => undefined,
 subscribe: () => undefined,
 unsubscribe: () => undefined,
};

export function MantineAppearance({ children }: { children: ReactNode }) {
 const { preference } = useTheme();
 // Load the theme overrides from CSS so Trusted Types can stay enabled for the app.
 return <MantineProvider theme={theme} withCssVariables={false} withGlobalClasses={false} colorSchemeManager={colorSchemeManager} defaultColorScheme="auto"
  {...(preference === "system" ? {} : { forceColorScheme: preference })} getStyleNonce={() => getNonce() ?? ""}>
  {children}
 </MantineProvider>;
}
