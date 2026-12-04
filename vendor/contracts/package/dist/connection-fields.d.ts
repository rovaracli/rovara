import { z } from "zod";
export declare const CONNECTION_LABEL_MAX = 64;
export declare const ConnectionLabelSchema: z.ZodString;
/** A key or token goes in an HTTP header, so it is printable ASCII with no space or line break. */
export declare const ConnectionSecretText: z.ZodString;
