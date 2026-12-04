import { z } from "zod";
/** A field's or a part's ID: what a submission's values and errors are keyed by. */
export declare const FormPartIdSchema: z.ZodString;
export declare const ChannelFormOptionSchema: z.ZodObject<{
    label: z.ZodString;
    markup: z.ZodOptional<z.ZodBoolean>;
    value: z.ZodString;
    description: z.ZodOptional<z.ZodString>;
    descriptionMarkup: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>;
export type ChannelFormOption = z.infer<typeof ChannelFormOptionSchema>;
export declare const ChannelFormFieldKindSchema: z.ZodEnum<{
    text: "text";
    person: "person";
    select: "select";
    multiline: "multiline";
    multiselect: "multiselect";
    checkboxes: "checkboxes";
    radio: "radio";
}>;
export type ChannelFormFieldKind = z.infer<typeof ChannelFormFieldKindSchema>;
export declare const ChannelFormPartSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    type: z.ZodLiteral<"section">;
    id: z.ZodOptional<z.ZodString>;
    text: z.ZodString;
    literal: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"context">;
    id: z.ZodOptional<z.ZodString>;
    text: z.ZodString;
    literal: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"divider">;
    id: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"field">;
    id: z.ZodString;
    inputId: z.ZodString;
    kind: z.ZodEnum<{
        text: "text";
        person: "person";
        select: "select";
        multiline: "multiline";
        multiselect: "multiselect";
        checkboxes: "checkboxes";
        radio: "radio";
    }>;
    label: z.ZodString;
    optional: z.ZodOptional<z.ZodBoolean>;
    hint: z.ZodOptional<z.ZodString>;
    placeholder: z.ZodOptional<z.ZodString>;
    initial: z.ZodOptional<z.ZodString>;
    initialValues: z.ZodOptional<z.ZodArray<z.ZodString>>;
    maxLength: z.ZodOptional<z.ZodNumber>;
    options: z.ZodOptional<z.ZodArray<z.ZodObject<{
        label: z.ZodString;
        markup: z.ZodOptional<z.ZodBoolean>;
        value: z.ZodString;
        description: z.ZodOptional<z.ZodString>;
        descriptionMarkup: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strict>>>;
}, z.core.$strict>], "type">;
export type ChannelFormPart = z.infer<typeof ChannelFormPartSchema>;
export declare const ChannelFormSchema: z.ZodObject<{
    formId: z.ZodOptional<z.ZodString>;
    title: z.ZodString;
    submitLabel: z.ZodOptional<z.ZodString>;
    closeLabel: z.ZodOptional<z.ZodString>;
    state: z.ZodOptional<z.ZodString>;
    parts: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        type: z.ZodLiteral<"section">;
        id: z.ZodOptional<z.ZodString>;
        text: z.ZodString;
        literal: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strict>, z.ZodObject<{
        type: z.ZodLiteral<"context">;
        id: z.ZodOptional<z.ZodString>;
        text: z.ZodString;
        literal: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strict>, z.ZodObject<{
        type: z.ZodLiteral<"divider">;
        id: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>, z.ZodObject<{
        type: z.ZodLiteral<"field">;
        id: z.ZodString;
        inputId: z.ZodString;
        kind: z.ZodEnum<{
            text: "text";
            person: "person";
            select: "select";
            multiline: "multiline";
            multiselect: "multiselect";
            checkboxes: "checkboxes";
            radio: "radio";
        }>;
        label: z.ZodString;
        optional: z.ZodOptional<z.ZodBoolean>;
        hint: z.ZodOptional<z.ZodString>;
        placeholder: z.ZodOptional<z.ZodString>;
        initial: z.ZodOptional<z.ZodString>;
        initialValues: z.ZodOptional<z.ZodArray<z.ZodString>>;
        maxLength: z.ZodOptional<z.ZodNumber>;
        options: z.ZodOptional<z.ZodArray<z.ZodObject<{
            label: z.ZodString;
            markup: z.ZodOptional<z.ZodBoolean>;
            value: z.ZodString;
            description: z.ZodOptional<z.ZodString>;
            descriptionMarkup: z.ZodOptional<z.ZodBoolean>;
        }, z.core.$strict>>>;
    }, z.core.$strict>], "type">>;
}, z.core.$strict>;
export type ChannelForm = z.infer<typeof ChannelFormSchema>;
/** One field's submitted value: text or one choice in `value`, several choices in `values`, a person's ID in `value`. */
export declare const ChannelFormValueSchema: z.ZodObject<{
    kind: z.ZodEnum<{
        text: "text";
        person: "person";
        select: "select";
        multiline: "multiline";
        multiselect: "multiselect";
        checkboxes: "checkboxes";
        radio: "radio";
    }>;
    value: z.ZodOptional<z.ZodString>;
    values: z.ZodOptional<z.ZodArray<z.ZodString>>;
}, z.core.$strict>;
export type ChannelFormValue = z.infer<typeof ChannelFormValueSchema>;
/**
 * A submitted form: the form as shown (its parts, so the core can name its fields), the core's state, and each
 * field's value keyed by field and input ID. `handle` is the surface's own ID for the open form, for a later update.
 */
export declare const ChannelFormSubmissionSchema: z.ZodObject<{
    form: z.ZodObject<{
        formId: z.ZodOptional<z.ZodString>;
        title: z.ZodString;
        submitLabel: z.ZodOptional<z.ZodString>;
        closeLabel: z.ZodOptional<z.ZodString>;
        state: z.ZodOptional<z.ZodString>;
        parts: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            type: z.ZodLiteral<"section">;
            id: z.ZodOptional<z.ZodString>;
            text: z.ZodString;
            literal: z.ZodOptional<z.ZodBoolean>;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"context">;
            id: z.ZodOptional<z.ZodString>;
            text: z.ZodString;
            literal: z.ZodOptional<z.ZodBoolean>;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"divider">;
            id: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"field">;
            id: z.ZodString;
            inputId: z.ZodString;
            kind: z.ZodEnum<{
                text: "text";
                person: "person";
                select: "select";
                multiline: "multiline";
                multiselect: "multiselect";
                checkboxes: "checkboxes";
                radio: "radio";
            }>;
            label: z.ZodString;
            optional: z.ZodOptional<z.ZodBoolean>;
            hint: z.ZodOptional<z.ZodString>;
            placeholder: z.ZodOptional<z.ZodString>;
            initial: z.ZodOptional<z.ZodString>;
            initialValues: z.ZodOptional<z.ZodArray<z.ZodString>>;
            maxLength: z.ZodOptional<z.ZodNumber>;
            options: z.ZodOptional<z.ZodArray<z.ZodObject<{
                label: z.ZodString;
                markup: z.ZodOptional<z.ZodBoolean>;
                value: z.ZodString;
                description: z.ZodOptional<z.ZodString>;
                descriptionMarkup: z.ZodOptional<z.ZodBoolean>;
            }, z.core.$strict>>>;
        }, z.core.$strict>], "type">>;
    }, z.core.$strict>;
    handle: z.ZodOptional<z.ZodString>;
    values: z.ZodRecord<z.ZodString, z.ZodRecord<z.ZodString, z.ZodObject<{
        kind: z.ZodEnum<{
            text: "text";
            person: "person";
            select: "select";
            multiline: "multiline";
            multiselect: "multiselect";
            checkboxes: "checkboxes";
            radio: "radio";
        }>;
        value: z.ZodOptional<z.ZodString>;
        values: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>>>;
}, z.core.$strict>;
export type ChannelFormSubmission = z.infer<typeof ChannelFormSubmissionSchema>;
/**
 * The core's synchronous answer to a press or a submission (FR-080). `open` is a form to open now. For a submission,
 * `form` closes it, shows errors on its fields, or replaces it.
 */
export declare const ChannelActionAnswerSchema: z.ZodObject<{
    status: z.ZodLiteral<"handled">;
    open: z.ZodOptional<z.ZodObject<{
        formId: z.ZodOptional<z.ZodString>;
        title: z.ZodString;
        submitLabel: z.ZodOptional<z.ZodString>;
        closeLabel: z.ZodOptional<z.ZodString>;
        state: z.ZodOptional<z.ZodString>;
        parts: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            type: z.ZodLiteral<"section">;
            id: z.ZodOptional<z.ZodString>;
            text: z.ZodString;
            literal: z.ZodOptional<z.ZodBoolean>;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"context">;
            id: z.ZodOptional<z.ZodString>;
            text: z.ZodString;
            literal: z.ZodOptional<z.ZodBoolean>;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"divider">;
            id: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"field">;
            id: z.ZodString;
            inputId: z.ZodString;
            kind: z.ZodEnum<{
                text: "text";
                person: "person";
                select: "select";
                multiline: "multiline";
                multiselect: "multiselect";
                checkboxes: "checkboxes";
                radio: "radio";
            }>;
            label: z.ZodString;
            optional: z.ZodOptional<z.ZodBoolean>;
            hint: z.ZodOptional<z.ZodString>;
            placeholder: z.ZodOptional<z.ZodString>;
            initial: z.ZodOptional<z.ZodString>;
            initialValues: z.ZodOptional<z.ZodArray<z.ZodString>>;
            maxLength: z.ZodOptional<z.ZodNumber>;
            options: z.ZodOptional<z.ZodArray<z.ZodObject<{
                label: z.ZodString;
                markup: z.ZodOptional<z.ZodBoolean>;
                value: z.ZodString;
                description: z.ZodOptional<z.ZodString>;
                descriptionMarkup: z.ZodOptional<z.ZodBoolean>;
            }, z.core.$strict>>>;
        }, z.core.$strict>], "type">>;
    }, z.core.$strict>>;
    form: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"close">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"errors">;
        errors: z.ZodRecord<z.ZodString, z.ZodString>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"update">;
        form: z.ZodObject<{
            formId: z.ZodOptional<z.ZodString>;
            title: z.ZodString;
            submitLabel: z.ZodOptional<z.ZodString>;
            closeLabel: z.ZodOptional<z.ZodString>;
            state: z.ZodOptional<z.ZodString>;
            parts: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
                type: z.ZodLiteral<"section">;
                id: z.ZodOptional<z.ZodString>;
                text: z.ZodString;
                literal: z.ZodOptional<z.ZodBoolean>;
            }, z.core.$strict>, z.ZodObject<{
                type: z.ZodLiteral<"context">;
                id: z.ZodOptional<z.ZodString>;
                text: z.ZodString;
                literal: z.ZodOptional<z.ZodBoolean>;
            }, z.core.$strict>, z.ZodObject<{
                type: z.ZodLiteral<"divider">;
                id: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>, z.ZodObject<{
                type: z.ZodLiteral<"field">;
                id: z.ZodString;
                inputId: z.ZodString;
                kind: z.ZodEnum<{
                    text: "text";
                    person: "person";
                    select: "select";
                    multiline: "multiline";
                    multiselect: "multiselect";
                    checkboxes: "checkboxes";
                    radio: "radio";
                }>;
                label: z.ZodString;
                optional: z.ZodOptional<z.ZodBoolean>;
                hint: z.ZodOptional<z.ZodString>;
                placeholder: z.ZodOptional<z.ZodString>;
                initial: z.ZodOptional<z.ZodString>;
                initialValues: z.ZodOptional<z.ZodArray<z.ZodString>>;
                maxLength: z.ZodOptional<z.ZodNumber>;
                options: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    label: z.ZodString;
                    markup: z.ZodOptional<z.ZodBoolean>;
                    value: z.ZodString;
                    description: z.ZodOptional<z.ZodString>;
                    descriptionMarkup: z.ZodOptional<z.ZodBoolean>;
                }, z.core.$strict>>>;
            }, z.core.$strict>], "type">>;
        }, z.core.$strict>;
    }, z.core.$strict>], "kind">>;
}, z.core.$strict>;
export type ChannelActionAnswer = z.infer<typeof ChannelActionAnswerSchema>;
