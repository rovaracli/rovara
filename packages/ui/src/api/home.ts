import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { HomeResponseReaderSchema, type HomeCardReaderSchema } from "@agentx/contracts/web";
import { useAppHost } from "../host.js";
import { createApiClient } from "./client.js";
export type ReadHomeCard = ReturnType<typeof HomeCardReaderSchema.parse>;
export function useHome(enabled = true) {
 const host = useAppHost(), api = useMemo(() => createApiClient(host), [host]);
 return useQuery({ queryKey: ["home"], queryFn: () => api.get("/v1/app/home", HomeResponseReaderSchema), enabled });
}
