import { getLiveModeByQueueId } from "../catalog/tftCatalogQueries";
import type { LiveStatusSnapshot } from "../types/liveStatus";
import type { RiotProfileConnection } from "../types/riot";
import type { CompStatsSource, TftStatsSampleResponse } from "../types/stats";

const BRIDGE_URL = import.meta.env.VITE_RIOT_BRIDGE_URL || "http://127.0.0.1:47831";

const createInitialSnapshot = (
  connection: RiotProfileConnection | null,
  state: LiveStatusSnapshot["state"] = "idle"
): LiveStatusSnapshot => ({
  state,
  bridgeUrl: BRIDGE_URL,
  checkedAt: null,
  connection,
  account: null,
  activeGame: null,
  error: null
});

export const getRiotBridgeUrl = () => BRIDGE_URL;

export const fetchLiveStatus = async (
  connection: RiotProfileConnection
): Promise<LiveStatusSnapshot> => {
  const query = new URLSearchParams({
    gameName: connection.gameName,
    tagLine: connection.tagLine,
    platform: connection.platform,
    region: connection.regionalRouting
  });

  try {
    const response = await fetch(`${BRIDGE_URL}/api/tft/live-status?${query.toString()}`);

    if (!response.ok) {
      const errorPayload = (await response.json().catch(() => null)) as { error?: string } | null;

      return {
        ...createInitialSnapshot(connection, "error"),
        checkedAt: new Date().toISOString(),
        error: errorPayload?.error ?? `Bridge request failed with ${response.status}`
      };
    }

    const payload = (await response.json()) as {
      checkedAt: string;
      status: "not-in-game" | "in-game";
      account: {
        puuid: string;
        gameName: string;
        tagLine: string;
        platform: RiotProfileConnection["platform"];
        regionalRouting: RiotProfileConnection["regionalRouting"];
        resolvedAt: string;
      };
      game: {
        gameId: string | null;
        queueId: number | null;
        gameLengthSeconds: number | null;
        gameStartTime: number | null;
        participantCount: number;
        platform: RiotProfileConnection["platform"];
      } | null;
    };

    return {
      ...createInitialSnapshot(connection, payload.status),
      checkedAt: payload.checkedAt,
      account: payload.account,
      activeGame: payload.game
        ? {
            ...payload.game,
            detectedModeId: payload.game.queueId ? getLiveModeByQueueId(payload.game.queueId)?.id ?? null : null
          }
        : null
    };
  } catch (error) {
    return {
      ...createInitialSnapshot(connection, "bridge-unavailable"),
      checkedAt: new Date().toISOString(),
      error:
        error instanceof Error
          ? error.message
          : "Could not reach the local Riot bridge. Start `npm run riot:bridge` first."
    };
  }
};

export const fetchTftStatsSample = async ({
  connection,
  modeId,
  strategy,
  matchCount,
  playerLimit,
  matchesPerPlayer
}: {
  connection: RiotProfileConnection;
  modeId: string;
  strategy: CompStatsSource;
  matchCount?: number;
  playerLimit?: number;
  matchesPerPlayer?: number;
}): Promise<TftStatsSampleResponse> => {
  const query = new URLSearchParams({
    gameName: connection.gameName,
    tagLine: connection.tagLine,
    platform: connection.platform,
    region: connection.regionalRouting,
    modeId,
    strategy
  });

  if (matchCount) {
    query.set("matchCount", String(matchCount));
  }

  if (playerLimit) {
    query.set("playerLimit", String(playerLimit));
  }

  if (matchesPerPlayer) {
    query.set("matchesPerPlayer", String(matchesPerPlayer));
  }

  const response = await fetch(`${BRIDGE_URL}/api/tft/stats/sample?${query.toString()}`);

  if (!response.ok) {
    const errorPayload = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(errorPayload?.error ?? `Stats bridge request failed with ${response.status}`);
  }

  return (await response.json()) as TftStatsSampleResponse;
};
