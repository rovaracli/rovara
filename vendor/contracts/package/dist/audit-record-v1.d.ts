import { z } from "zod";
/** No undefined, surrogate replacement, sparse arrays or lossy numbers in evidence. */
export declare function auditCanonicalV1(value: unknown): string;
export declare const AuditHexV1Schema: z.ZodString;
export declare const AuditIdV1Schema: z.ZodString;
export declare const AuditTimeV1Schema: z.ZodString;
export declare const AuditSourceV1Schema: z.ZodObject<{
    installId: z.ZodString;
    companyId: z.ZodString;
    sourceKind: z.ZodEnum<{
        code: "code";
        cloud: "cloud";
    }>;
    eventId: z.ZodString;
}, z.core.$strict>;
export type AuditSourceV1 = z.infer<typeof AuditSourceV1Schema>;
/** The tuple is unambiguous, reversible and safe inside IAM/key delimiters. */
export declare function encodeAuditEventIdV1(value: AuditSourceV1): string;
export declare function decodeAuditEventIdV1(value: string): AuditSourceV1;
/** Existing v1 record hash domain, over ALL own fields except hash. */
export declare function auditRecordDigestV1(record: object): string;
export declare function auditGenesisHashV1(companyId: string): string;
/** Existing commitment domain: salt || canonical({subject, fields}).
 * Supply a stable random per-event salt kept with the erasable source, never in
 * evidence/pending/receipts. Capture it once; a retry must reuse it. This function
 * does not generate, store or authenticate that salt.
 */
export declare function auditDetailCommitmentV1(salt: Uint8Array, subject: string, fields: object): string;
export declare const AuditRecordContentV1Schema: z.ZodObject<{
    v: z.ZodLiteral<1>;
    orgId: z.ZodString;
    eventId: z.ZodString;
    action: z.ZodString;
    actor: z.ZodObject<{
        kind: z.ZodEnum<{
            system: "system";
            agent: "agent";
            person: "person";
        }>;
        id: z.ZodString;
    }, z.core.$strict>;
    target: z.ZodUnion<readonly [z.ZodObject<{
        kind: z.ZodLiteral<"none">;
        id: z.ZodLiteral<"none">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"commitment">;
        id: z.ZodString;
    }, z.core.$strict>]>;
    occurredAt: z.ZodString;
    related: z.ZodArray<z.ZodString>;
    facts: z.ZodObject<{
        sourceKind: z.ZodEnum<{
            code: "code";
            cloud: "cloud";
        }>;
        sourceInstall: z.ZodString;
    }, z.core.$strict>;
    details: z.ZodTuple<[z.ZodObject<{
        subject: z.ZodLiteral<"source">;
        commit: z.ZodString;
    }, z.core.$strict>], null>;
}, z.core.$strict>;
export type AuditRecordContentV1 = z.infer<typeof AuditRecordContentV1Schema>;
export declare const AuditRecordBodyV1Schema: z.ZodObject<{
    v: z.ZodLiteral<1>;
    orgId: z.ZodString;
    eventId: z.ZodString;
    action: z.ZodString;
    actor: z.ZodObject<{
        kind: z.ZodEnum<{
            system: "system";
            agent: "agent";
            person: "person";
        }>;
        id: z.ZodString;
    }, z.core.$strict>;
    target: z.ZodUnion<readonly [z.ZodObject<{
        kind: z.ZodLiteral<"none">;
        id: z.ZodLiteral<"none">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"commitment">;
        id: z.ZodString;
    }, z.core.$strict>]>;
    occurredAt: z.ZodString;
    related: z.ZodArray<z.ZodString>;
    facts: z.ZodObject<{
        sourceKind: z.ZodEnum<{
            code: "code";
            cloud: "cloud";
        }>;
        sourceInstall: z.ZodString;
    }, z.core.$strict>;
    details: z.ZodTuple<[z.ZodObject<{
        subject: z.ZodLiteral<"source">;
        commit: z.ZodString;
    }, z.core.$strict>], null>;
    seq: z.ZodNumber;
    recordedAt: z.ZodString;
    prevHash: z.ZodString;
}, z.core.$strict>;
export declare const AuditRecordV1Schema: z.ZodObject<{
    v: z.ZodLiteral<1>;
    orgId: z.ZodString;
    eventId: z.ZodString;
    action: z.ZodString;
    actor: z.ZodObject<{
        kind: z.ZodEnum<{
            system: "system";
            agent: "agent";
            person: "person";
        }>;
        id: z.ZodString;
    }, z.core.$strict>;
    target: z.ZodUnion<readonly [z.ZodObject<{
        kind: z.ZodLiteral<"none">;
        id: z.ZodLiteral<"none">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"commitment">;
        id: z.ZodString;
    }, z.core.$strict>]>;
    occurredAt: z.ZodString;
    related: z.ZodArray<z.ZodString>;
    facts: z.ZodObject<{
        sourceKind: z.ZodEnum<{
            code: "code";
            cloud: "cloud";
        }>;
        sourceInstall: z.ZodString;
    }, z.core.$strict>;
    details: z.ZodTuple<[z.ZodObject<{
        subject: z.ZodLiteral<"source">;
        commit: z.ZodString;
    }, z.core.$strict>], null>;
    seq: z.ZodNumber;
    recordedAt: z.ZodString;
    prevHash: z.ZodString;
    hash: z.ZodString;
}, z.core.$strict>;
export type AuditRecordV1 = z.infer<typeof AuditRecordV1Schema>;
