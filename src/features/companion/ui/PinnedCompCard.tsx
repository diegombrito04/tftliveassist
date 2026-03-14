import { getCompPresentation } from "../../../core/companion/compPresentation";
import { getResolvedCompStats } from "../../../core/stats/resolvedCompStats";
import type { RankedDirectionEntry } from "../../../core/explorer/companionExplorer";
import type { CompStatsSnapshot } from "../../../core/types/stats";
import { BoardPreview } from "./BoardPreview";
import { ChampionItemLoadout } from "./ChampionItemLoadout";
import { CompStatsRow } from "./CompStatsRow";
import { TraitBadge } from "./TraitBadge";
import { getTierBadgeClass } from "./visualTokens";

interface PinnedCompCardProps {
  modeId: string;
  entry: RankedDirectionEntry;
  statsSnapshot: CompStatsSnapshot | null;
  pinned: boolean;
  onPin?: () => void;
  variant?: "desktop" | "overlay" | "compact";
}

export function PinnedCompCard({
  modeId,
  entry,
  statsSnapshot,
  pinned,
  onPin,
  variant = "desktop"
}: PinnedCompCardProps) {
  const compact = variant === "compact";
  const presentation = getCompPresentation(modeId, entry);
  const stats = getResolvedCompStats(entry, statsSnapshot);

  return (
    <section
      className={`rounded-[1.45rem] border ${
        pinned ? "border-gold/30 bg-[linear-gradient(180deg,rgba(246,182,78,0.14),rgba(255,255,255,0.03))]" : "border-white/10 bg-white/[0.05]"
      } ${compact ? "p-3.5" : "p-4"}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-[1rem] border text-lg font-semibold ${getTierBadgeClass(
                stats.tier
              )}`}
            >
              {stats.tier}
            </div>
            <div className="min-w-0">
              <div className="truncate text-lg font-semibold text-white">{entry.profile.name}</div>
              <div className="mt-1 flex flex-wrap gap-2">
                {presentation.identityTags.slice(0, compact ? 2 : 3).map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-white/10 bg-black/20 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-200"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {onPin ? (
          <button
            type="button"
            onClick={onPin}
            className={`rounded-xl border px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.16em] ${
              pinned ? "border-gold/30 bg-gold/10 text-gold" : "border-white/10 bg-black/20 text-slate-200"
            }`}
          >
            {pinned ? "Pinned" : "Pin"}
          </button>
        ) : null}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {presentation.traitHighlights.slice(0, compact ? 3 : 4).map((trait) => (
          <TraitBadge key={trait.name} trait={trait} compact />
        ))}
      </div>

      <div className="mt-4">
        <BoardPreview units={presentation.lineup} compact={compact} />
      </div>

      <div className={`mt-4 grid gap-3 ${compact ? "grid-cols-1" : "xl:grid-cols-2"}`}>
        <ChampionItemLoadout loadout={presentation.carryLoadout} compact={compact} />
        <ChampionItemLoadout loadout={presentation.frontlineLoadout} compact={compact} />
      </div>

      <div className="mt-4">
        <CompStatsRow stats={stats} compact={compact} />
      </div>
    </section>
  );
}
