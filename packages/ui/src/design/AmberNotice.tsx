import type { ReactNode } from "react";
import { TriangleAlert } from "lucide-react";

/**
 * A visible amber notice with a warning icon: something a person should read before going on (a project with nothing Rovara can check, a result that was not verified). Plain markup with Mantine's yellow
 * variables (and fallbacks), so it draws the same in light and dark and needs no provider.
 */
export function AmberNotice({ children, testId }: { children: ReactNode; testId?: string }) {
 return <div role="note" {...(testId === undefined ? {} : { "data-testid": testId })} style={{ display: "flex", alignItems: "flex-start", gap: 10, padding: "10px 12px", borderRadius: 8, border: "1px solid var(--mantine-color-yellow-6, #e0a800)", background: "var(--mantine-color-yellow-light, #fff4d6)", color: "var(--rv-text, inherit)" }}>
  <TriangleAlert size={18} strokeWidth={1.8} aria-hidden="true" style={{ flex: "none", marginTop: 2 }} />
  <div style={{ minWidth: 0 }}>{children}</div>
 </div>;
}
