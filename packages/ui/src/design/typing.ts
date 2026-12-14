// RR1214-7: a key typed into a text field (or while one is being filled in) is text, never a shortcut. One rule for every single-key shortcut of the app: a text box, a select, a search or combobox, anything editable,
// and any key press of an input method that is still composing. Buttons, links and rows are not text fields: a shortcut may act on a focused row.
const TEXT_ENTRY = "textarea, select, [contenteditable]:not([contenteditable='false']), [role='textbox'], [role='combobox'], [role='searchbox'], input:not([type='button']):not([type='submit']):not([type='reset']):not([type='checkbox']):not([type='radio']):not([type='image']):not([type='file'])";

/** Whether the event's target is a place a person types text into. */
export function isTextEntry(target: EventTarget | null): boolean {
 return target instanceof Element && target.closest(TEXT_ENTRY) !== null;
}

/** Whether a key event must not be read as a shortcut: typed into a text field, composing text, or held with a modifier. */
export function isTypingKey(event: { target: EventTarget | null; metaKey?: boolean; ctrlKey?: boolean; altKey?: boolean; isComposing?: boolean; nativeEvent?: { isComposing?: boolean } }): boolean {
 return isTextEntry(event.target) || event.metaKey === true || event.ctrlKey === true || event.altKey === true || event.isComposing === true || event.nativeEvent?.isComposing === true;
}
