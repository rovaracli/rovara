import { CONFIG_ONLY_ROWS, INSTALL_ROWS } from "./install-rows.js";
export { CONFIG_ONLY_ROWS, INSTALL_ROWS } from "./install-rows.js";
export const CODE_SETTING_ROWS = [...INSTALL_ROWS, ...CONFIG_ONLY_ROWS];
/** The keys of Code's rows: all of Code's rows the Cloud repository needs for its no-key-in-both test. */
export const SETTING_KEYS = CODE_SETTING_ROWS.map((row) => row.key);
