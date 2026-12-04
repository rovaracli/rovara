export const DEFAULT_CLI_PACKAGE_NAME = "@preplabsai/rovara-code";
export const CLI_PACKAGE_NAME = typeof __AGENTX_NPM_PACKAGE__ === "string"
    ? __AGENTX_NPM_PACKAGE__
    : DEFAULT_CLI_PACKAGE_NAME;
export const CLI_COMMAND_NAME = "rovara";
