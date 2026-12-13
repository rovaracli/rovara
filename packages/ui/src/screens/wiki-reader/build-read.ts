import { useQuery } from "@tanstack/react-query";
import { servedReadState } from "../../api/served-read.js";
import { useWikiSetupApi, wikiSetupAbsent, wikiSetupKey } from "../../api/wiki-setup.js";

/** The wiki build's own read (the same one the settings drawer's controls use, so the two always agree). While a build runs it is read every few seconds. */
export function useWikiBuild(project: string) {
  const api = useWikiSetupApi();
  const read = useQuery({ queryKey: wikiSetupKey(project, "build"), queryFn: () => api.build(project), retry: false, refetchInterval: (current) => (current.state.data?.status === "running" ? 4_000 : false) });
  // Absent: this Rovara's Code has no wiki build, so there is nothing to start or refresh.
  return { read, build: servedReadState(read).data, absent: read.isError && wikiSetupAbsent(read.error), fresh: !read.isError && read.failureCount === 0 };
}
