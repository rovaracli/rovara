import { z } from "zod";
/**
 * Where a proposed value came from: a file and line, a code detector, the setup agent's own reading, or (setup run, SH2) a command the run observed working (`observed:<run>#<n>`),
 * a company recipe (`recipe:<id>@<rev>`) or a person. Replaces: the three-member union; the new members are additions, so every stored proposal still parses.
 */
export declare const TestEnvValueSourceSchema: z.ZodUnion<readonly [z.ZodObject<{
    path: z.ZodString;
    line: z.ZodNumber;
}, z.core.$strict>, z.ZodLiteral<"model">, z.ZodString, z.ZodUnion<readonly [z.ZodString, z.ZodString, z.ZodLiteral<"person">]>]>;
export type TestEnvValueSource = z.infer<typeof TestEnvValueSourceSchema>;
