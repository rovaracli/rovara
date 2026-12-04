import type { CodeAuditAction } from "../code-api/index.js";
import type { JsonObject } from "./json.js";
import type { PolicySubject } from "./policy.js";
import type { TransactItem } from "./document-store.js";
export interface AuditActor {
    type: "person" | "agent" | "system";
    /** The person's Rovara id, an agent's name, or the name of the system part. Never a provider's raw account handle on its own. */
    id: string;
}
export interface AuditEvent {
    /** Names the event for good; recording the same id twice records it once. */
    eventId: string;
    companyId: string;
    at: string;
    actor: AuditActor;
    /** One of Code's audit actions (the closed list in the Code API package): a name that is not in it does not compile, so no change can be refused at run time for a missing name. */
    action: CodeAuditAction;
    subject?: PolicySubject;
    /** Facts for a reader of the ledger. Never a secret, a token or a key. */
    details?: JsonObject;
}
export interface AuditSink {
    /**
     * The steps to add to the caller's `DocumentStore.transact` call so the record commits with the change, or none when this sink
     * writes somewhere else. The caller adds them as given and does not look inside.
     */
    stage(event: AuditEvent): readonly TransactItem[];
    /** Records an event on its own, for a caller that has no transaction. Resolves when it is durable. */
    record(event: AuditEvent): Promise<void>;
}
