import { z } from "zod";
export declare const EditionSchema: z.ZodEnum<{
    enterprise: "enterprise";
    public: "public";
}>;
export type Edition = z.infer<typeof EditionSchema>;
export declare function editionFromEnvironment(env?: {
    ROVARA_EDITION?: string | undefined;
}): Edition | undefined;
/**
 * What the owner is told when a model call was refused because the account behind the route has not enabled the model. An edition that is not known says neither
 * "enable it yourself" nor "Rovara's account".
 */
export declare function modelNotEnabledSentence(model: string | undefined, edition: Edition | undefined): string;
