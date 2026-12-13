// JOURNEY-CLOUD 1213 (Fable review J13): the ONE generic form of the task page. It draws whatever fields Code sent with an action (`form-spec.ts`): a line of words, a box to tick, a choice, a list to tick from, one answer per item (a review
// finding: Fix or Accept, and why). It knows no action id, so a new input Code adds is drawn the day Code sends it. The card, form and reason-box parts are the page's own (Mantine Textarea, Checkbox, Fieldset), nothing new.
import { useId } from "react";
import { Checkbox, Fieldset, Group, List, NativeSelect, Radio, Stack, Text, Textarea } from "@mantine/core";
import { VisibleText } from "../../design/VisibleText.js";
import type { FormAnswers, FormField } from "./form-spec.js";

/** The longest a typed answer may be when the spec names no limit (Code's `ActionValues` bound). */
const TEXT_MAX = 3_000;
/** Up to this many options are drawn as buttons to pick from; more become a menu. */
const RADIOS_MAX = 6;

const Required = ({ show }: { show: boolean }) => <Text span inherit c="dimmed"> ({show ? "required" : "optional"})</Text>;
const Lines = ({ lines }: { lines: readonly string[] }) => (lines.length === 0 ? null : <List size="xs" withPadding mt={4} spacing={4}>{lines.map((line, index) => <List.Item key={index}><VisibleText text={line} /></List.Item>)}</List>);

export interface FormFieldsProps {
  fields: readonly FormField[];
  answers: FormAnswers;
  /** `settled`: a choice or a tick is a finished answer (the held confirm may be asked again at once); a text is finished when the person leaves it. */
  onChange: (id: string, value: string | string[], settled: boolean) => void;
  /** The test hook of each field's wrapper. */
  testId: (id: string) => string;
  /** The first text box takes focus (a form opened by a press). */
  autoFocus?: boolean;
  /** A text box of the decision column is two rows; elsewhere three. */
  compact?: boolean;
  /** Each text box's longest answer when its spec says none. */
  textMax?: (field: FormField) => number | undefined;
}

/** One field of the form. */
function Field({ field, answers, onChange, testId, focus, compact, textMax }: { field: FormField; answers: FormAnswers; onChange: FormFieldsProps["onChange"]; testId: string; focus: boolean; compact: boolean; textMax: number }) {
  const uid = useId(), text = (id: string): string => { const said = answers[id]; return typeof said === "string" ? said : ""; };
  switch (field.kind) {
    case "text":
      return <Stack gap={4} data-testid={testId}>
        {field.lines.length > 0 && <Lines lines={field.lines} />}
        <Textarea id={`${uid}-${field.id}`} label={<>{field.label}<Required show={field.required} /></>} rows={field.multiline === true ? 3 : compact ? 2 : 3} maxLength={field.max ?? textMax} value={text(field.id)} autoFocus={focus}
          onChange={event => { onChange(field.id, event.target.value, false); }} onBlur={event => { onChange(field.id, event.target.value, true); }} />
      </Stack>;
    case "tick":
      return <Fieldset variant="unstyled" p={0} data-testid={testId} {...(field.heading === undefined ? {} : { legend: field.heading })}>
        {field.lines.length > 0 && <Lines lines={field.lines} />}
        <Checkbox checked={answers[field.id] === "ticked"} onChange={event => { onChange(field.id, event.currentTarget.checked ? "ticked" : "", true); }} label={<><VisibleText text={field.label} /><Required show={field.required} /></>} />
      </Fieldset>;
    case "choice":
      if (field.options.length > RADIOS_MAX) {
        return <Stack gap={4} data-testid={testId}>
          {field.lines.length > 0 && <Lines lines={field.lines} />}
          <NativeSelect label={<>{field.label}<Required show={field.required} /></>} value={text(field.id)} onChange={event => { onChange(field.id, event.currentTarget.value, true); }}
            data={[{ value: "", label: field.required ? "Choose one" : "No choice" }, ...field.options.map(option => ({ value: option.value, label: option.label }))]} />
        </Stack>;
      }
      return <Stack gap={4} data-testid={testId}>
        {field.lines.length > 0 && <Lines lines={field.lines} />}
        <Radio.Group label={<><VisibleText text={field.label} /><Required show={field.required} /></>} value={text(field.id)} onChange={value => { onChange(field.id, value, true); }}>
          <Stack gap={4} mt={4}>{field.options.map(option => <Radio key={option.value} value={option.value} label={<VisibleText text={option.label} />} />)}</Stack>
        </Radio.Group>
      </Stack>;
    case "pick-many": {
      const picked = Array.isArray(answers[field.id]) ? answers[field.id] as string[] : [];
      return <Fieldset variant="unstyled" p={0} legend={<><VisibleText text={field.label} />{field.min > 0 && <Required show />}</>} data-testid={testId}><Stack gap={4}>
        {field.options.map(option => <Checkbox key={option.value} checked={picked.includes(option.value)} disabled={!picked.includes(option.value) && picked.length >= field.max} label={<VisibleText text={option.label} />}
          onChange={event => { onChange(field.id, event.currentTarget.checked ? [...picked, option.value] : picked.filter(value => value !== option.value), true); }} />)}
      </Stack></Fieldset>;
    }
    case "per-item":
      return <Fieldset variant="unstyled" p={0} legend={<VisibleText text={field.label} />} data-testid={testId}><Stack gap={12}>
        {field.items.map(item => {
          const choice = text(item.id), noted = field.noteRequiredFor !== undefined && choice === field.noteRequiredFor;
          return <Stack key={item.id} gap={4} data-testid={`${testId}-${item.id}`}>
            <Text size="sm"><VisibleText text={item.text} /></Text>
            <Radio.Group value={choice} aria-label={item.text} onChange={value => { onChange(item.id, value, true); }}>
              <Group gap={16} mt={2}>{field.choices.map(option => <Radio key={option.value} value={option.value} label={<VisibleText text={option.label} />} />)}</Group>
            </Radio.Group>
            {noted && <Textarea label={<>Why<Required show /></>} rows={2} maxLength={field.noteMax} value={text(`${item.id}#note`)} onChange={event => { onChange(`${item.id}#note`, event.target.value, false); }} onBlur={event => { onChange(`${item.id}#note`, event.target.value, true); }} />}
          </Stack>;
        })}
      </Stack></Fieldset>;
  }
}

/** The fields of a form, one under the other, in the order Code sent them. */
export function FormFields({ fields, answers, onChange, testId, autoFocus = false, compact = false, textMax }: FormFieldsProps) {
  const firstText = fields.find(field => field.kind === "text")?.id;
  return <>{fields.map(field => <Field key={field.id} field={field} answers={answers} onChange={onChange} testId={testId(field.id)} focus={autoFocus && field.id === firstText} compact={compact} textMax={textMax?.(field) ?? TEXT_MAX} />)}</>;
}
