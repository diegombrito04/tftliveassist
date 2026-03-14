import type { ResolvedCompStats } from "../../../core/stats/resolvedCompStats";
import { StatMetric } from "./StatMetric";

interface CompStatsRowProps {
  stats: ResolvedCompStats;
  fitPercent?: number;
  compact?: boolean;
}

export function CompStatsRow({
  stats,
  fitPercent,
  compact = false
}: CompStatsRowProps) {
  return (
    <div className={`grid gap-2 ${compact ? "grid-cols-2" : "grid-cols-2 xl:grid-cols-4"}`}>
      {fitPercent ? <StatMetric label="Fit" value={`${fitPercent}%`} accent="aqua" compact={compact} /> : null}
      <StatMetric
        label={stats.source === "real" ? "Avg" : "Est Avg"}
        value={`${stats.avgPlacement}`}
        compact={compact}
      />
      <StatMetric
        label={stats.source === "real" ? "Top 4" : "Est Top 4"}
        value={`${stats.top4Rate}%`}
        accent="aqua"
        compact={compact}
      />
      <StatMetric
        label={stats.source === "real" ? "Win" : "Est Win"}
        value={`${stats.winRate}%`}
        accent="gold"
        compact={compact}
      />
      {!compact ? <StatMetric label="Pick" value={`${stats.playRate}%`} compact={compact} /> : null}
    </div>
  );
}
