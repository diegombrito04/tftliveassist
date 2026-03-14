import { useEffect, useState } from "react";
import { buildCompStatsSnapshot } from "../../core/stats/compStats";
import { readStoredJson, writeStoredJson } from "../../core/persistence/localStorage";
import { fetchTftStatsSample } from "../../core/riot/bridgeClient";
import type { CompStatsSnapshot } from "../../core/types/stats";
import type { RiotProfileConnection } from "../../core/types/riot";

interface UseCompStatsOptions {
  enabled?: boolean;
}

interface UseCompStatsResult {
  snapshot: CompStatsSnapshot | null;
  state: "idle" | "loading" | "ready" | "error";
  error: string | null;
  refresh: () => Promise<void>;
}

const STORAGE_KEY = "tft-live-assistant.comp-stats";
const LADDER_TTL_MS = 1000 * 60 * 60 * 4;
const PERSONAL_TTL_MS = 1000 * 60 * 30;

type StoredStatsMap = Record<string, CompStatsSnapshot>;

const getStatsKey = (connection: RiotProfileConnection, modeId: string) =>
  [
    connection.platform,
    connection.regionalRouting,
    connection.gameName.toLowerCase(),
    connection.tagLine.toLowerCase(),
    modeId
  ].join(":");

const getPreferredSource = (modeId: string) =>
  modeId === "standard-ranked" ? "riot-ladder-sample" : "riot-personal";

export function useCompStats(
  connection: RiotProfileConnection | null,
  modeId: string,
  options: UseCompStatsOptions = {}
): UseCompStatsResult {
  const { enabled = true } = options;
  const [snapshot, setSnapshot] = useState<CompStatsSnapshot | null>(null);
  const [state, setState] = useState<UseCompStatsResult["state"]>("idle");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!connection?.isConnected) {
      setSnapshot(null);
      setState("idle");
      setError(null);
      return;
    }

    const storedMap = readStoredJson<StoredStatsMap>(STORAGE_KEY, {});
    setSnapshot(storedMap[getStatsKey(connection, modeId)] ?? null);
    setState(storedMap[getStatsKey(connection, modeId)] ? "ready" : "idle");

    const handleStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY) {
        return;
      }

      const updated = readStoredJson<StoredStatsMap>(STORAGE_KEY, {});
      setSnapshot(updated[getStatsKey(connection, modeId)] ?? null);
    };

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, [connection, modeId]);

  useEffect(() => {
    if (!enabled || !connection?.isConnected) {
      return;
    }

    const storedMap = readStoredJson<StoredStatsMap>(STORAGE_KEY, {});
    const cacheKey = getStatsKey(connection, modeId);
    const cachedSnapshot = storedMap[cacheKey] ?? null;
    const preferredSource = getPreferredSource(modeId);
    const ttlMs = preferredSource === "riot-ladder-sample" ? LADDER_TTL_MS : PERSONAL_TTL_MS;
    const isFresh =
      cachedSnapshot &&
      cachedSnapshot.source === preferredSource &&
      Date.now() - new Date(cachedSnapshot.generatedAt).getTime() < ttlMs;

    if (isFresh) {
      setSnapshot(cachedSnapshot);
      setState("ready");
      setError(null);
      return;
    }

    let cancelled = false;

    const run = async () => {
      setState("loading");
      setError(null);

      try {
        const sample = await fetchTftStatsSample({
          connection,
          modeId,
          strategy: preferredSource,
          matchCount: preferredSource === "riot-personal" ? 24 : undefined,
          playerLimit: preferredSource === "riot-ladder-sample" ? 10 : undefined,
          matchesPerPlayer: preferredSource === "riot-ladder-sample" ? 3 : undefined
        });
        const nextSnapshot = buildCompStatsSnapshot(modeId, sample);

        if (cancelled) {
          return;
        }

        const nextMap = {
          ...storedMap,
          [cacheKey]: nextSnapshot
        };
        writeStoredJson(STORAGE_KEY, nextMap);
        setSnapshot(nextSnapshot);
        setState("ready");
      } catch (nextError) {
        if (cancelled) {
          return;
        }

        setState("error");
        setError(nextError instanceof Error ? nextError.message : "Could not load comp stats.");
      }
    };

    void run();

    return () => {
      cancelled = true;
    };
  }, [connection, enabled, modeId]);

  return {
    snapshot,
    state,
    error,
    refresh: async () => {
      if (!connection?.isConnected) {
        return;
      }

      setState("loading");
      setError(null);

      try {
        const preferredSource = getPreferredSource(modeId);
        const sample = await fetchTftStatsSample({
          connection,
          modeId,
          strategy: preferredSource,
          matchCount: preferredSource === "riot-personal" ? 24 : undefined,
          playerLimit: preferredSource === "riot-ladder-sample" ? 10 : undefined,
          matchesPerPlayer: preferredSource === "riot-ladder-sample" ? 3 : undefined
        });
        const nextSnapshot = buildCompStatsSnapshot(modeId, sample);
        const nextMap = {
          ...readStoredJson<StoredStatsMap>(STORAGE_KEY, {}),
          [getStatsKey(connection, modeId)]: nextSnapshot
        };
        writeStoredJson(STORAGE_KEY, nextMap);
        setSnapshot(nextSnapshot);
        setState("ready");
      } catch (nextError) {
        setState("error");
        setError(nextError instanceof Error ? nextError.message : "Could not refresh comp stats.");
      }
    }
  };
}
