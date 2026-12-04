import { z } from "zod";
/** The feature a worker lists when it can take `rovaraSkills` on a step (the broker sends them to no other worker). */
export declare const ROVARA_SKILLS_FEATURE: "task.rovaraSkills.v1";
/** The same slug as every skill's name. */
export declare const ROVARA_SKILL_NAME: RegExp;
/** One skill's text is at most the meta-repo skills' limit (32 KB). Over this, a skill is refused. */
export declare const ROVARA_SKILL_TEXT_MAX_BYTES = 32768;
/** Above this a person is told, gently, that the skill is long (the text is kept, nothing is refused). */
export declare const ROVARA_SKILL_LONG_NOTE_BYTES = 8192;
export declare const ROVARA_SKILL_LONG_NOTE = "This skill is long. Consider splitting it into smaller skills.";
/** Two different people approve a skill before it is used. */
export declare const ROVARA_SKILL_APPROVERS_REQUIRED = 2;
/** At most this many Rovara skills go to one step, and at most this many bytes of skill text in all (a step's payload has a limit): skills past either are not offered, so none is half-sent. */
export declare const ROVARA_SKILLS_PER_STEP_MAX = 8;
export declare const ROVARA_SKILLS_PAYLOAD_BYTES_MAX = 98304;
/** A skill's one-line description (what it is for and when to use it). */
export declare const ROVARA_SKILL_DESCRIPTION_MAX = 200;
/** A skill is offered ("Make this a skill?") only for a procedure lesson that has proved itself: used in at least this many tasks, over at least this many days, never marked wrong, anchors valid, two people or one person and a measured result. Start values. */
export declare const ROVARA_SKILL_PROVEN: {
    readonly tasks: 10;
    readonly days: 30;
};
/** One Rovara skill as the broker sends it to a worker: the text, its version and the digest of exactly that text. */
export declare const RovaraSkillFileSchema: z.ZodObject<{
    name: z.ZodString;
    description: z.ZodString;
    version: z.ZodNumber;
    digest: z.ZodString;
    content: z.ZodString;
}, z.core.$strict>;
export type RovaraSkillFile = z.infer<typeof RovaraSkillFileSchema>;
export declare const RovaraSkillsPayloadSchema: z.ZodArray<z.ZodObject<{
    name: z.ZodString;
    description: z.ZodString;
    version: z.ZodNumber;
    digest: z.ZodString;
    content: z.ZodString;
}, z.core.$strict>>;
