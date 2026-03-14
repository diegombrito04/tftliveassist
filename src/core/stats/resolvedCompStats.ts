import type { RankedDirectionEntry } from "../explorer/companionExplorer";
import { getCompStatsForProfile } from "./compStats";
import type { CompStatsSnapshot } from "../types/stats";

export interface ResolvedCompStats {
  tier: "S" | "A" | "B" | "C";
  avgPlacement: number;
  top4Rate: number;
  winRate: number;
  playRate: number;
  difficulty: "Low" | "Medium" | "High";
  stability: "Low" | "Medium" | "High";
  contest: "Low" | "Medium" | "High";
  sampleCount: number | null;
  source: "real" | "projected";
}

export function getResolvedCompStats(
  entry: RankedDirectionEntry,
  statsSnapshot: CompStatsSnapshot | null
): ResolvedCompStats {
  const liveStats = getCompStatsForProfile(statsSnapshot, entry.profile.id);
  const { projectedStats } = entry.intel;

  return {
    tier: liveStats?.tier ?? projectedStats.tier,
    avgPlacement: liveStats?.avgPlacement ?? projectedStats.avgPlacement,
    top4Rate: liveStats?.top4Rate ?? projectedStats.top4Rate,
    winRate: liveStats?.winRate ?? projectedStats.winRate,
    playRate: liveStats?.playRate ?? projectedStats.playRate,
    difficulty: projectedStats.difficulty,
    stability: projectedStats.stability,
    contest: projectedStats.contest,
    sampleCount: liveStats?.samples ?? null,
    source: liveStats ? "real" : "projected"
  };
}
