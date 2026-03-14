export type CompStatsSource = "riot-personal" | "riot-ladder-sample";

export interface TftStatsSampleParticipant {
  puuid: string;
  placement: number;
  level: number;
  augments: string[];
  traits: string[];
  units: string[];
  items: string[];
}

export interface TftStatsSampleMatch {
  matchId: string;
  queueId: number | null;
  gameVersion: string | null;
  participants: TftStatsSampleParticipant[];
}

export interface TftStatsSampleResponse {
  generatedAt: string;
  modeId: string;
  source: CompStatsSource;
  sampleMatches: number;
  samplePlayers: number;
  matches: TftStatsSampleMatch[];
}

export interface CompStatsEntry {
  profileId: string;
  samples: number;
  avgPlacement: number;
  top4Rate: number;
  winRate: number;
  playRate: number;
  tier: "S" | "A" | "B" | "C";
}

export interface CompStatsSnapshot {
  generatedAt: string;
  modeId: string;
  source: CompStatsSource;
  sampleMatches: number;
  samplePlayers: number;
  profileStats: Record<string, CompStatsEntry>;
}
