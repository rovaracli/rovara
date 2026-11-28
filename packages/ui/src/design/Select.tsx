import { useId } from "react";
import { visibleText } from "./VisibleText.js";
import { useDesktopControls } from "./desktop-controls.js";
export interface SelectOption { value: string; label: string; disabled?: boolean }
export function Select({ label, value, onValueChange, options, placeholder = "Choose", disabled = false }: { label: string; value?: string; onValueChange?: (value: string) => void; options: readonly SelectOption[]; placeholder?: string; disabled?: boolean }) {
 const id = useId(), { Select: Control } = useDesktopControls();
 return <div className="rv-field"><label htmlFor={id}>{visibleText(label)}</label><Control id={id} className="rv-input rv-select-trigger" {...(value === undefined ? { defaultValue: "" } : { value })} onChange={event => onValueChange?.(event.target.value)} disabled={disabled}><option value="" disabled>{visibleText(placeholder)}</option>{options.map(option => <option key={option.value} value={option.value} disabled={Boolean(option.disabled)}>{visibleText(option.label)}</option>)}</Control></div>;
}
