import { useId } from "react";
import { Checkbox as R } from "radix-ui";
import { useDesktopControls } from "./desktop-controls.js";
export interface CheckboxProps { label: string; checked: boolean | "indeterminate"; onCheckedChange: (checked: boolean | "indeterminate") => void; disabled?: boolean }
export function Checkbox(props: CheckboxProps) {
 const { Checkbox: Control } = useDesktopControls(), id = useId();
 if (Control !== null) return <Control {...props} />;
 const { label, checked, onCheckedChange, disabled = false } = props;
 return <div className="rv-check-row"><R.Root id={id} checked={checked} onCheckedChange={onCheckedChange} disabled={disabled} className="rv-checkbox"><R.Indicator aria-hidden="true">{checked === "indeterminate" ? "−" : "✓"}</R.Indicator></R.Root><label htmlFor={id}>{label}</label></div>;
}
