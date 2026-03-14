import type { ResolvedCompStats } from "../../../core/stats/resolvedCompStats";

interface CompListRowStatsProps {
  stats: ResolvedCompStats;
}

export function CompListRowStats({
  stats
}: CompListRowStatsProps) {
  const metrics = [
    { label: "Avg Place", value: `${stats.avgPlacement}` },
    { label: "Pick Rate", value: `${stats.playRate}%` },
    { label: "Win Rate", value: `${stats.winRate}%` },
    { label: "Top 4 Rate", value: `${stats.top4Rate}%` }
  ];

  return (
    <div className="grid grid-cols-4 gap-3">
      {metrics.map((metric) => (
        <div key={metric.label} className="min-w-0 text-right">
          <div className="text-lg font-semibold text-white">{metric.value}</div>
          <div className="mt-1 text-[10px] uppercase tracking-[0.16em] text-mist">{metric.label}</div>
        </div>
      ))}
    </div>
  );
}
