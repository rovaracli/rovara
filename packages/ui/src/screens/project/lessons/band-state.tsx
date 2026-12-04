import { createContext, useContext } from "react";
import { useGraduation, useLessonPages } from "../../../api/learned.js";
import { servedReadState } from "../../../api/served-read.js";

/** What the banner and the cards share in the learning band: whether the "Make permanent?" card and the least-used list are open. */
export interface BandState { permanentOpen: boolean; setPermanentOpen: (open: boolean) => void; tidyOpen: boolean; setTidyOpen: (open: boolean) => void }
const none = () => undefined;
export const BandStateContext = createContext<BandState>({ permanentOpen: false, setPermanentOpen: none, tidyOpen: false, setTidyOpen: none });
export const useBandState = () => useContext(BandStateContext);
/** The week's graduation read, for people who decide only (Code says who): the one "Make permanent?" card and the least-used list. Nothing for everyone else. */
export function useWeekRead(project: string) {
  const approved = useLessonPages(project, "approved"), canDecide = servedReadState(approved).data?.pages[0]?.canDecide === true;
  const read = useGraduation(project, canDecide), served = servedReadState(read).data;
  return { canDecide, card: canDecide && served?.canDecide === true ? served.card : undefined, tidy: canDecide && served?.canDecide === true ? served.tidy : undefined, drafts: canDecide && served?.canDecide === true ? served.drafts : [], read };
}
