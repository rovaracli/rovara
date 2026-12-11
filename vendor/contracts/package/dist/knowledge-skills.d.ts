import { z } from "zod";
/** The most meta-repo skills one stage lists. */
export declare const MAX_META_SKILLS = 32;
export declare const MetaSkillSnapshotSchema: z.ZodObject<{
    source: z.ZodLiteral<"meta">;
    repo: z.ZodString;
    path: z.ZodString;
    commit: z.ZodString;
    digest: z.ZodString;
}, z.core.$strict>;
export type MetaSkillSnapshot = z.infer<typeof MetaSkillSnapshotSchema>;
/** What the broker may send to pin skills: the folder and the digest it expects there. A mismatch leaves that skill out. */
export declare const MetaSkillPinSchema: z.ZodObject<{
    path: z.ZodString;
    digest: z.ZodString;
}, z.core.$strict>;
export type MetaSkillPin = z.infer<typeof MetaSkillPinSchema>;
export declare const MetaSkillSkipReasonSchema: z.ZodEnum<{
    too_large: "too_large";
    digest_mismatch: "digest_mismatch";
    unreadable: "unreadable";
    not_pinned: "not_pinned";
    over_cap: "over_cap";
    symlink: "symlink";
    bad_front_matter: "bad_front_matter";
    bad_name: "bad_name";
    duplicate_name: "duplicate_name";
}>;
export type MetaSkillSkipReason = z.infer<typeof MetaSkillSkipReasonSchema>;
