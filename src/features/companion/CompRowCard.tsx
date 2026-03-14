import { getCompPresentation } from "../../core/companion/compPresentation";
import type { RankedDirectionEntry } from "../../core/explorer/companionExplorer";
import type { ResolvedCompStats } from "../../core/stats/resolvedCompStats";
import { CompListRowActions } from "./ui/CompListRowActions";
import { CompListRowLineup } from "./ui/CompListRowLineup";
import { CompListRowStats } from "./ui/CompListRowStats";
import { TraitBadge } from "./ui/TraitBadge";
import { TierBadge } from "./ui/TierBadge";
import { getToneChipClass } from "./ui/visualTokens";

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
      className={`group relative overflow-hidden rounded-[1.45rem] border px-4 py-3.5 transition lg:px-5 ${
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

      <div className="grid gap-4 xl:grid-cols-[18%_47%_25%_10%] xl:items-center">
        <button type="button" onClick={onInspect} className="min-w-0 text-left">
          <div className="flex min-h-[112px] items-start gap-3">
            <TierBadge tier={resolvedStats.tier} size="lg" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <div className="truncate text-xl font-semibold text-white">{entry.profile.name}</div>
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
                <span className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] ${getToneChipClass("gold")}`}>
                  {resolvedStats.difficulty}
                </span>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <span className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] ${getToneChipClass("aqua")}`}>
                  Fit {fitPercent}%
                </span>
                {pinned ? (
                  <span className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] ${getToneChipClass("gold")}`}>
                    Pinned
                  </span>
                ) : null}
              </div>
            </div>
          </div>
        </button>

        <button type="button" onClick={onInspect} className="min-w-0 text-left xl:pr-3">
          <div className="flex flex-wrap gap-2">
            {presentation.traitHighlights.slice(0, 4).map((trait) => (
              <TraitBadge key={trait.name} trait={trait} compact />
            ))}
          </div>

          <div className="mt-4">
            <CompListRowLineup presentation={presentation} />
          </div>
        </button>

        <div className="space-y-3 xl:pl-2">
          <CompListRowStats stats={resolvedStats} />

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

        <CompListRowActions pinned={pinned} onPin={onPin} onOpen={onInspect} />
      </div>
    </div>
  );
}
