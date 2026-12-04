/** The CloudFormation output keys. `SavedEnvRegistryReady` is "1" only when the three roles AND the creation template are in the same template. */
export declare const SAVED_ENV_OUTPUT_PUSH_ROLE_ARN = "SavedEnvImgPushRoleArn";
export declare const SAVED_ENV_OUTPUT_PULL_ROLE_ARN = "SavedEnvImgPullRoleArn";
export declare const SAVED_ENV_OUTPUT_MANAGE_ROLE_ARN = "SavedEnvImgManageRoleArn";
export declare const SAVED_ENV_OUTPUT_REPO_PREFIX = "SavedEnvRepoPrefix";
export declare const SAVED_ENV_OUTPUT_REGISTRY_READY = "SavedEnvRegistryReady";
export declare const SAVED_ENV_REGISTRY_OUTPUT_KEYS: readonly ["SavedEnvImgPushRoleArn", "SavedEnvImgPullRoleArn", "SavedEnvImgManageRoleArn", "SavedEnvRepoPrefix", "SavedEnvRegistryReady"];
export declare const SAVED_ENV_REGISTRY_READY_VALUE = "1";
/** The broker's environment variables for the same four values (set by the control plane's template, named environments only). A missing variable means saved environments are not set up on this install. */
export declare const SAVED_ENV_PUSH_ROLE_ARN_VARIABLE = "ROVARA_SAVED_ENV_PUSH_ROLE_ARN";
export declare const SAVED_ENV_PULL_ROLE_ARN_VARIABLE = "ROVARA_SAVED_ENV_PULL_ROLE_ARN";
export declare const SAVED_ENV_MANAGE_ROLE_ARN_VARIABLE = "ROVARA_SAVED_ENV_MANAGE_ROLE_ARN";
export declare const SAVED_ENV_REPO_PREFIX_VARIABLE = "ROVARA_SAVED_ENV_REPO_PREFIX";
