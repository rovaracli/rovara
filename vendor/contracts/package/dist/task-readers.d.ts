import { z } from "zod";
/** The most readers one task has. */
export declare const TASK_READERS_MAX = 50;
/** What a reader may do. One value for now; commenter can be added without a new route. */
export declare const TaskReaderRoleSchema: z.ZodEnum<{
    viewer: "viewer";
}>;
export type TaskReaderRole = z.infer<typeof TaskReaderRoleSchema>;
/** `PUT /v1/dev/tasks/{taskId}/readers/{developerId}`. */
export declare const TaskReaderPutRequestSchema: z.ZodObject<{
    requestId: z.ZodString;
    role: z.ZodEnum<{
        viewer: "viewer";
    }>;
}, z.core.$strict>;
export type TaskReaderPutRequest = z.infer<typeof TaskReaderPutRequestSchema>;
/** One reader as the owner sees them. `name` is the person's name now; `projectMember` is false once they lost the project, and then they read nothing. */
export declare const TaskReaderSchema: z.ZodObject<{
    developerId: z.ZodString;
    name: z.ZodString;
    role: z.ZodEnum<{
        viewer: "viewer";
    }>;
    projectMember: z.ZodBoolean;
    grantedAt: z.ZodString;
}, z.core.$strict>;
export type TaskReader = z.infer<typeof TaskReaderSchema>;
/** `GET /v1/dev/tasks/{taskId}/readers`, oldest grant first. */
export declare const TaskReadersResponseSchema: z.ZodObject<{
    readers: z.ZodArray<z.ZodObject<{
        developerId: z.ZodString;
        name: z.ZodString;
        role: z.ZodEnum<{
            viewer: "viewer";
        }>;
        projectMember: z.ZodBoolean;
        grantedAt: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type TaskReadersResponse = z.infer<typeof TaskReadersResponseSchema>;
/** The PUT's answer: the reader, and whether they were one already. */
export declare const TaskReaderPutResponseSchema: z.ZodObject<{
    reader: z.ZodObject<{
        developerId: z.ZodString;
        name: z.ZodString;
        role: z.ZodEnum<{
            viewer: "viewer";
        }>;
        projectMember: z.ZodBoolean;
        grantedAt: z.ZodString;
    }, z.core.$strict>;
    already: z.ZodBoolean;
}, z.core.$strict>;
export type TaskReaderPutResponse = z.infer<typeof TaskReaderPutResponseSchema>;
/** `DELETE /v1/dev/tasks/{taskId}/readers/{developerId}`: whether a reader was removed (false when they weren't one). */
export declare const TaskReaderDeleteResponseSchema: z.ZodObject<{
    developerId: z.ZodString;
    removed: z.ZodBoolean;
}, z.core.$strict>;
export type TaskReaderDeleteResponse = z.infer<typeof TaskReaderDeleteResponseSchema>;
