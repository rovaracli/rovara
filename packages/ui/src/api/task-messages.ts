import { useMemo } from "react";
import { z } from "zod";
import { useQuery } from "@tanstack/react-query";
import { TaskMessageViewSchema, type TaskMessageView } from "@agentx/contracts/web";
import { ApiError } from "./errors.js";
import { createApiClient } from "./client.js";
import { sessionWriteHost } from "./session-safety.js";
import { useAppHost, type AppHost } from "../host.js";

/**
 * A person's message to Rovara while it builds (Batch 1204AE): Cloud forwards it to Rovara Code's task-keyed messages route. The answer's `message` is read tolerantly (a value that does not read is no message:
 * the next read of the task lists it anyway).
 */
const SentSchema = z.object({ message: TaskMessageViewSchema.optional().catch(undefined) });
const SupportSchema = z.object({ supported: z.literal(true) });
const path = (id: string): string => "/v1/app/sessions/" + encodeURIComponent(id) + "/task-messages";

export function createTaskMessageApi(host: AppHost) {
 const write = createApiClient(sessionWriteHost(host)), read = createApiClient(host);
 return {
  /** Sends the text (the same `requestId` again is the same message: a retry never says it twice). */
  async send(id: string, input: { requestId: string; text: string }): Promise<TaskMessageView | undefined> {
   const sent = await write.send("POST", path(id), input, SentSchema, { retry: "never" });
   return sent.kind === "done" ? sent.value.message : undefined;
  },
  /** Whether this Rovara Code takes messages: its route answers. A Code with no such route (404/405/501, NOT_ON_CODE_YET) is "no"; any other failure is not an answer and says nothing. */
  async supported(id: string): Promise<boolean> {
   try { await read.get(path(id), SupportSchema, undefined, { retry: "never" });return true; }
   catch (error) { if (error instanceof ApiError && [404, 405, 501].includes(error.status)) return false;throw error; }
  },
 };
}

/** Whether a message box may be offered for a task whose read carries no `messages` (Code leaves the field out until a task has one): asks Cloud once, and a failure to ask reads as "no". */
export function useTaskMessagesSupported(id: string, enabled: boolean): boolean {
 const host = useAppHost(), api = useMemo(() => createTaskMessageApi(host), [host]);
 const asked = useQuery({ queryKey: ["session", id, "task-messages-supported"], enabled, retry: false, staleTime: 5 * 60_000, queryFn: () => api.supported(id) });
 return enabled && asked.data === true;
}
