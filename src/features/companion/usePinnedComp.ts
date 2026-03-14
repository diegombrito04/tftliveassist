import { useCallback, useEffect, useState } from "react";
import { readStoredJson, writeStoredJson } from "../../core/persistence/localStorage";

const STORAGE_KEY = "tft-live-assistant.pinned-comps";

type PinnedCompMap = Record<string, string>;

export function usePinnedComp(modeId: string, fallbackId: string | null) {
  const [pinnedCompId, setPinnedCompIdState] = useState<string | null>(fallbackId);

  useEffect(() => {
    const readPinnedComp = () => {
      const pinnedMap = readStoredJson<PinnedCompMap>(STORAGE_KEY, {});
      return pinnedMap[modeId] ?? fallbackId;
    };

    setPinnedCompIdState(readPinnedComp());

    const handleStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY) {
        return;
      }

      setPinnedCompIdState(readPinnedComp());
    };

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, [modeId, fallbackId]);

  const setPinnedCompId = useCallback(
    (nextCompId: string | null) => {
      const pinnedMap = readStoredJson<PinnedCompMap>(STORAGE_KEY, {});

      if (nextCompId) {
        pinnedMap[modeId] = nextCompId;
      } else {
        delete pinnedMap[modeId];
      }

      writeStoredJson(STORAGE_KEY, pinnedMap);
      setPinnedCompIdState(nextCompId);
    },
    [modeId]
  );

  return {
    pinnedCompId,
    setPinnedCompId
  };
}
