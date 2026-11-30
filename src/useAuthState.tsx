// Loads the plugin state over RPC. Callers refetch after each mutation and when the pill menu opens.
import { type PluginRpcResult, useRpc } from "@get-bb/plugin-sdk/app";
import { useCallback, useEffect, useState } from "react";
import type { rpcContract } from "./contract";

type AuthData = PluginRpcResult<(typeof rpcContract)["getState"]>;

export function errorDetail(error: unknown): string {
  return (error instanceof Error && error.message.replace(/^HTTP \d+: /, "").trim()) || "Unknown error";
}

export function useAuthState(threadId?: string, projectId?: string) {
  const rpc = useRpc<typeof rpcContract>();
  const [data, setData] = useState<AuthData | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const refetch = useCallback(async () => {
    try {
      setData(
        await rpc.call("getState", {
          ...(threadId === undefined ? {} : { threadId }),
          ...(projectId === undefined ? {} : { projectId }),
        }),
      );
      setLoadError(null);
    } catch (error) {
      setLoadError(errorDetail(error));
    }
  }, [rpc, threadId, projectId]);
  useEffect(() => {
    void refetch();
  }, [refetch]);
  return { rpc, data, loadError, refetch };
}
