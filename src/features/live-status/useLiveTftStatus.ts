import { useEffect, useState } from "react";
import { readStoredJson, writeStoredJson } from "../../core/persistence/localStorage";
import { fetchLiveStatus, getRiotBridgeUrl } from "../../core/riot/bridgeClient";
import type { LiveStatusSnapshot } from "../../core/types/liveStatus";
import type { RiotProfileConnection } from "../../core/types/riot";

interface UseLiveTftStatusOptions {
  pollIntervalMs?: number;
  enabled?: boolean;
}

const createInitialSnapshot = (connection: RiotProfileConnection | null): LiveStatusSnapshot => ({
  state: "idle",
  bridgeUrl: getRiotBridgeUrl(),
  checkedAt: null,
  connection,
  account: null,
  activeGame: null,
  error: null
});

const STORAGE_KEY = "tft-live-assistant.live-status";

const readSnapshot = (connection: RiotProfileConnection | null) => {
  const storedSnapshot = readStoredJson<LiveStatusSnapshot | null>(STORAGE_KEY, null);

  if (!storedSnapshot) {
    return createInitialSnapshot(connection);
  }

  return {
    ...storedSnapshot,
    bridgeUrl: getRiotBridgeUrl(),
    connection
  };
};

export function useLiveTftStatus(
  connection: RiotProfileConnection | null,
  options: UseLiveTftStatusOptions = {}
) {
  const { enabled = true, pollIntervalMs = 30000 } = options;
  const [snapshot, setSnapshot] = useState<LiveStatusSnapshot>(createInitialSnapshot(connection));

  useEffect(() => {
    setSnapshot(readSnapshot(connection));

    const handleStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY) {
        return;
      }

      setSnapshot(readSnapshot(connection));
    };

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, [connection]);

  useEffect(() => {
    if (!enabled || !connection?.isConnected) {
      return;
    }

    let cancelled = false;

    const run = async () => {
      setSnapshot((current) => ({
        ...current,
        state: current.checkedAt ? current.state : "loading",
        error: null
      }));

      const result = await fetchLiveStatus(connection);

      if (!cancelled) {
        writeStoredJson(STORAGE_KEY, result);
        setSnapshot(result);
      }
    };

    void run();
    const intervalId = window.setInterval(() => void run(), pollIntervalMs);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [connection, enabled, pollIntervalMs]);

  return {
    snapshot,
    refresh: async () => {
      if (!connection?.isConnected) {
        return;
      }

      setSnapshot((current) => ({
        ...current,
        state: "loading",
        error: null
      }));

      const result = await fetchLiveStatus(connection);
      writeStoredJson(STORAGE_KEY, result);
      setSnapshot(result);
    }
  };
}
