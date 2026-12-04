import { PREFIXED_ID_BODY_LENGTH, prefixedIdPattern } from "./agent.js";
import { randomBytes } from "node:crypto";
import { z } from "zod";
const MIN_RANDOM_BYTES = 16;
/**
 * A server-generated id: the prefix and 20 base36 characters from at least 16 random bytes, reduced modulo 36^20
 * the way org ids are. Ids are never taken from a request.
 */
export function newPrefixedId(prefix, random = () => randomBytes(32)) {
    const bytes = random();
    if (bytes.length < MIN_RANDOM_BYTES)
        throw new Error(`an id needs at least ${MIN_RANDOM_BYTES} random bytes`);
    let value = 0n;
    for (const byte of bytes)
        value = (value << 8n) | BigInt(byte);
    return `${prefix}_${(value % 36n ** BigInt(PREFIXED_ID_BODY_LENGTH)).toString(36).padStart(PREFIXED_ID_BODY_LENGTH, "0")}`;
}
export const ConnectionIdSchema = z.string().regex(prefixedIdPattern("con"));
export { AGENT_NAME_MAX, AGENT_DESCRIPTION_MAX, BUILTIN_AGENT_IDS, ROVARA_CODE_AGENT_ID, PREFIXED_ID_BODY_LENGTH, prefixedIdPattern, BuiltinAgentIdSchema, AgentIdSchema, SkillIdSchema, SpendRequestIdSchema, ApprovalIdSchema, ModelSourceIdSchema, isBuiltinAgentId, MemberOwnerSchema, ProjectOwnerSchema, AgentOwnerSchema, AgentPrincipalSchema, AGENT_ACCESS_LEVELS, AgentAccessLevelSchema, atLeast, AutonomySchema, BaseRefSchema, principalKey, ModelListSchema } from "./agent.js";
