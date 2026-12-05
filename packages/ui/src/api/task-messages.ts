import { z } from "zod";
import { TaskMessageViewSchema, type TaskMessageView } from "@agentx/contracts/web";
import { createApiClient } from "./client.js";
import { sessionWriteHost } from "./session-safety.js";
import type { AppHost } from "../host.js";

/**
 * A person's message to Rovara while it builds (Batch 1204AE): Cloud forwards it to Rovara Code's task-keyed messages route. The answer's `message` is read tolerantly (a value that does not read is no message:
 * the next read of the task lists it anyway).
 */
const SentSchema = z.object({ message: TaskMessageViewSchema.optional().catch(undefined) });
const path = (id: string): string => "/v1/app/sessions/" + encodeURIComponent(id) + "/task-messages";

export function createTaskMessageApi(host: AppHost) {
 const write = createApiClient(sessionWriteHost(host));
 return {
  /** Sends the text (the same `requestId` again is the same message: a retry never says it twice). */
  async send(id: string, input: { requestId: string; text: string }): Promise<TaskMessageView | undefined> {
   const sent = await write.send("POST", path(id), input, SentSchema, { retry: "never" });
   return sent.kind === "done" ? sent.value.message : undefined;
  },
 };
}
