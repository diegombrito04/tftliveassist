import type { RiotPlatform, RiotProfileConnection, RiotRegionalRouting } from "./riot";

export type LiveStatusState =
  | "idle"
  | "loading"
  | "not-in-game"
  | "in-game"
  | "bridge-unavailable"
  | "error";

export interface ResolvedRiotAccount {
  puuid: string;
  gameName: string;
  tagLine: string;
  platform: RiotPlatform;
  regionalRouting: RiotRegionalRouting;
  resolvedAt: string;
}

export interface ActiveTftGameSummary {
  gameId: string | null;
  queueId: number | null;
  gameLengthSeconds: number | null;
  gameStartTime: number | null;
  participantCount: number;
  platform: RiotPlatform;
  detectedModeId: string | null;
}

export interface LiveStatusSnapshot {
  state: LiveStatusState;
  bridgeUrl: string;
  checkedAt: string | null;
  connection: RiotProfileConnection | null;
  account: ResolvedRiotAccount | null;
  activeGame: ActiveTftGameSummary | null;
  error: string | null;
}
