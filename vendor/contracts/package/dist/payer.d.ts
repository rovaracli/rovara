import { type Payer, type WorkOrigin } from "./agent-run-node.js";
import { type AgentId } from "./agent.js";
export declare const PAYER_UNRESOLVED = "could not work out who pays for this task";
export interface NamedPerson {
    developerId: string;
}
export interface ResolvePayerInput {
    origin: WorkOrigin;
    project: string;
    /** A missing project AI payer setting means false. */
    projectPays?: boolean;
    agentId?: AgentId;
    chainId?: string;
    chainPayer?: Payer;
    startedBy?: NamedPerson;
    assignedBy?: {
        developerId?: string;
        bot: boolean;
    };
    approvedBy?: NamedPerson;
    acceptedBy?: NamedPerson;
}
/** Existing precedence: own project jobs; trigger chain/agent; chain payer; project setting; assigner/approver; accepter; starter. */
export declare function resolvePayer(value: ResolvePayerInput): Payer;
