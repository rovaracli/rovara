import type { ReactNode } from "react";
import { Tabs as R } from "radix-ui";
import { useDesktopControls } from "./desktop-controls.js";
export interface TabItem { value: string; label: string; content: ReactNode; disabled?: boolean }
export interface TabsProps { label: string; value?: string; defaultValue?: string; onValueChange?: (value: string) => void; items: readonly TabItem[] }
export function Tabs(props: TabsProps) {
 const { Tabs: Control } = useDesktopControls();
 if (Control !== null) return <Control {...props} />;
 const { label, value, defaultValue, onValueChange, items } = props;
 return <R.Root {...(value !== undefined ? { value } : {})} {...(defaultValue !== undefined ? { defaultValue } : {})} {...(onValueChange ? { onValueChange } : {})}><R.List aria-label={label} className="rv-tabs">{items.map(item => <R.Trigger key={item.value} value={item.value} disabled={Boolean(item.disabled)} className="rv-tab">{item.label}</R.Trigger>)}</R.List>{items.map(item => <R.Content key={item.value} value={item.value} className="rv-tab-panel">{item.content}</R.Content>)}</R.Root>;
}
