import type { ChannelForm, ChannelFormValue } from "./channel-forms.js";
type Json = Record<string, unknown>;
/** A form as a Slack modal. */
export declare function slackModalOf(form: ChannelForm): Json;
/** A Slack modal as a form that renders back to the same modal, or undefined for one it cannot read. */
export declare function formOfSlackModal(view: unknown): ChannelForm | undefined;
/** A submitted modal's `state.values` as the form's values, keyed by field and input ID. */
export declare function formValuesOfSlackState(stateValues: unknown): Record<string, Record<string, ChannelFormValue>> | undefined;
/** A form's submitted values as a Slack modal's `state.values`, as Slack's own submissions read. */
export declare function slackStateOfFormValues(values: Record<string, Record<string, ChannelFormValue>>): Json;
export {};
