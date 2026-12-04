import type { BuiltinAgentId } from "./agent.js";
import type { EventTriggerSpec, ScheduleTriggerSpec } from "./trigger-specs.js";
export type BuiltinTriggerSpec = EventTriggerSpec | ScheduleTriggerSpec;
export declare const BUILTIN_TRIGGER_SUGGESTIONS: Record<BuiltinAgentId, ReadonlyArray<BuiltinTriggerSpec>>;
