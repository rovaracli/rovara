import type { ComponentProps } from "react";
import { useDesktopControls } from "./desktop-controls.js";
export function Card({ className = "", ...props }: ComponentProps<"section">) {
 const { Panel } = useDesktopControls();
 return <Panel {...props} className={`rv-surface ${className}`} />;
}
