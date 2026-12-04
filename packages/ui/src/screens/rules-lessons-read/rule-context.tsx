import { createContext, useContext } from "react";

/**
 * What a rule row needs to know about the viewer and the project: whether this person may change the rules kept in Rovara (the project's administrator, or a company owner or admin: Code decides when they save),
 * whether the project has more than one repository (then a rule says which one it is for), and how to open the editor. The repository's file is never edited here.
 */
export type RuleViewer = { canEdit: boolean; multiRepo: boolean; edit: () => void };
const Context = createContext<RuleViewer>({ canEdit: false, multiRepo: false, edit: () => undefined });
export const RuleViewerProvider = Context.Provider;
export const useRuleViewer = () => useContext(Context);
