import { getCompPresentation } from "../../core/companion/compPresentation";
import type { RankedDirectionEntry } from "../../core/explorer/companionExplorer";
import type { ResolvedCompStats } from "../../core/stats/resolvedCompStats";
import { ChampionItemLoadout } from "./ui/ChampionItemLoadout";
import { ChampionPortrait } from "./ui/ChampionPortrait";
import { ChampionPortraitStrip } from "./ui/ChampionPortrait";
import { StatMetric } from "./ui/StatMetric";
import { TraitBadge } from "./ui/TraitBadge";
import { getTierBadgeClass, getToneChipClass } from "./ui/visualTokens";

interface CompRowCardProps {
  modeId: string;
  entry: RankedDirectionEntry;
  resolvedStats: ResolvedCompStats;
  fitPercent: number;
  selected: boolean;
  pinned: boolean;
  onInspect: () => void;
  onPin: () => void;
}

export function CompRowCard({
  modeId,
  entry,
  resolvedStats,
  fitPercent,
  selected,
  pinned,
  onInspect,
  onPin
}: CompRowCardProps) {
  const presentation = getCompPresentation(modeId, entry);

  return (
    <div
      className={`group relative overflow-hidden rounded-[1.55rem] border px-4 py-4 transition lg:px-5 ${
        selected
          ? "border-aqua/28 bg-[linear-gradient(180deg,rgba(74,215,209,0.12),rgba(255,255,255,0.025))] shadow-[0_22px_48px_rgba(0,0,0,0.24)]"
          : pinned
            ? "border-gold/22 bg-[linear-gradient(180deg,rgba(246,182,78,0.1),rgba(255,255,255,0.025))] hover:border-gold/30"
            : "border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.04),rgba(255,255,255,0.02))] hover:border-white/18 hover:bg-white/[0.07]"
      }`}
    >
      <div
        className={`pointer-events-none absolute inset-y-4 left-0 w-[2px] rounded-full ${
          selected ? "bg-aqua/70" : pinned ? "bg-gold/55" : "bg-white/8"
        }`}
      />

      <div className="grid gap-4 xl:grid-cols-[258px_minmax(0,1fr)_320px_132px] xl:items-center">
        <button type="button" onClick={onInspect} className="min-w-0 text-left">
          <div className="flex items-start gap-3">
            <div
              className={`flex h-[4.25rem] w-[4.25rem] shrink-0 items-center justify-center rounded-[1.2rem] border text-[1.65rem] font-semibold ${getTierBadgeClass(
                resolvedStats.tier
              )}`}
            >
              {resolvedStats.tier}
            </div>

            <div className="shrink-0 pt-1">
              <ChampionPortrait unit={presentation.carry} size="md" />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <div className="truncate text-lg font-semibold text-white">{entry.profile.name}</div>
                {pinned ? (
                  <span className="rounded-full border border-gold/25 bg-gold/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-gold">
                    Pinned
                  </span>
                ) : null}
              </div>

              <div className="mt-2 flex flex-wrap gap-2">
                {presentation.identityTags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-white/10 bg-black/20 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-200"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              <div className="mt-3 text-sm font-medium text-slate-200">
                {entry.profile.coreCarry}
                {entry.profile.frontlineAnchor ? ` • ${entry.profile.frontlineAnchor}` : ""}
              </div>
              <div className="mt-1 text-xs text-slate-400">{entry.profile.summary}</div>
            </div>
          </div>
        </button>

        <button type="button" onClick={onInspect} className="min-w-0 text-left">
          <div className="flex flex-wrap gap-2">
            {presentation.traitHighlights.slice(0, 4).map((trait) => (
              <TraitBadge key={trait.name} trait={trait} compact />
            ))}
          </div>

          <div className="mt-3">
            <ChampionPortraitStrip units={presentation.lineup} size="sm" />
          </div>

          <div className="mt-3 grid gap-3 2xl:grid-cols-2">
            <ChampionItemLoadout loadout={presentation.carryLoadout} compact />
            <ChampionItemLoadout loadout={presentation.frontlineLoadout ?? presentation.flexLoadout} compact />
          </div>
        </button>

        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <StatMetric label="Fit" value={`${fitPercent}%`} accent="aqua" compact />
            <StatMetric
              label={resolvedStats.source === "real" ? "Avg" : "Est Avg"}
              value={`${resolvedStats.avgPlacement}`}
              compact
            />
            <StatMetric label="Top 4" value={`${resolvedStats.top4Rate}%`} accent="aqua" compact />
            <StatMetric label="Win" value={`${resolvedStats.winRate}%`} accent="gold" compact />
            <StatMetric label="Pick" value={`${resolvedStats.playRate}%`} compact />
            <StatMetric label="Contest" value={resolvedStats.contest} accent="ember" compact />
          </div>

          <div className="flex flex-wrap gap-2">
            {presentation.stateTags.map((tag, index) => (
              <span
                key={tag}
                className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] ${
                  index === 0 ? getToneChipClass("aqua") : getToneChipClass("slate")
                }`}
              >
                {tag}
              </span>
            ))}
          </div>
        </div>

        <div className="flex h-full flex-col justify-between gap-3">
          <div className="space-y-2">
            <div
              className={`rounded-[1rem] border px-3 py-2 text-center text-[10px] font-semibold uppercase tracking-[0.18em] ${
                resolvedStats.source === "real"
                  ? "border-aqua/20 bg-aqua/10 text-aqua"
                  : "border-white/10 bg-white/[0.05] text-slate-200"
              }`}
            >
              {resolvedStats.source === "real" ? "Live sample" : "Projected"}
            </div>
            <div className="rounded-[1rem] border border-white/10 bg-black/20 px-3 py-2 text-center text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-300">
              {resolvedStats.difficulty} diff
            </div>
          </div>

          <div className="grid gap-2">
            <button
              type="button"
              onClick={onInspect}
              className="rounded-[1rem] border border-aqua/25 bg-aqua/10 px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-aqua transition hover:bg-aqua/14"
            >
              Inspect
            </button>
            <button
              type="button"
              onClick={onPin}
              className={`rounded-[1rem] border px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] transition ${
                pinned
                  ? "border-gold/25 bg-gold/10 text-gold"
                  : "border-white/10 bg-white/[0.05] text-slate-200 hover:border-white/18"
              }`}
            >
              {pinned ? "Pinned" : "Pin"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
