/** A valid environment name no real environment can use (EnvironmentNameSchema refuses "qqenv"). */
export declare const ENVIRONMENT_PLACEHOLDER = "qqenv-placeholderqq";
/** Turns a published template (synthesized for the placeholder) into the template for env. */
export declare function renderTemplate(text: string, env: string): string;
