import { useCallback, useEffect, useState } from "react";
import { readStoredJson, removeStoredValue, writeStoredJson } from "../../core/persistence/localStorage";
import { getRegionalRouting } from "../../core/riot/routing";
import type { ResolvedRiotAccount } from "../../core/types/liveStatus";
import type { RiotPlatform, RiotProfileConnection } from "../../core/types/riot";

const STORAGE_KEY = "tft-live-assistant.riot-connection";

const defaultConnection: RiotProfileConnection = {
  isConnected: false,
  accessMode: "local-profile",
  gameName: "",
  tagLine: "",
  platform: "NA1",
  regionalRouting: getRegionalRouting("NA1"),
  puuid: null,
  lastResolvedAt: null
};

export function useRiotConnection() {
  const [connection, setConnection] = useState<RiotProfileConnection>(defaultConnection);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    const readConnection = () => ({
      ...defaultConnection,
      ...readStoredJson<Partial<RiotProfileConnection>>(STORAGE_KEY, {})
    });

    setConnection(readConnection());
    setIsHydrated(true);

    const handleStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY) {
        return;
      }

      setConnection(readConnection());
    };

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const saveConnection = useCallback(
    (input: {
      gameName: string;
      tagLine: string;
      platform: RiotPlatform;
    }) => {
      setConnection((current) => {
        const nextConnection: RiotProfileConnection = {
          ...current,
          isConnected: true,
          accessMode: "local-profile",
          gameName: input.gameName.trim(),
          tagLine: input.tagLine.trim(),
          platform: input.platform,
          regionalRouting: getRegionalRouting(input.platform),
          lastResolvedAt: new Date().toISOString()
        };

        writeStoredJson(STORAGE_KEY, nextConnection);
        return nextConnection;
      });
    },
    []
  );

  const disconnect = useCallback(() => {
    removeStoredValue(STORAGE_KEY);
    setConnection(defaultConnection);
  }, []);

  const setResolvedAccount = useCallback((account: ResolvedRiotAccount) => {
    setConnection((current) => {
      if (current.puuid === account.puuid && current.lastResolvedAt === account.resolvedAt) {
        return current;
      }

      const nextValue: RiotProfileConnection = {
        ...current,
        gameName: account.gameName,
        tagLine: account.tagLine,
        platform: account.platform,
        regionalRouting: account.regionalRouting,
        puuid: account.puuid,
        lastResolvedAt: account.resolvedAt
      };

      writeStoredJson(STORAGE_KEY, nextValue);
      return nextValue;
    });
  }, []);

  return {
    connection,
    isHydrated,
    saveConnection,
    disconnect,
    setResolvedAccount
  };
}
