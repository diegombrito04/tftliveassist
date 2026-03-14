import type { CompPositioningVisual } from "../../../core/companion/compPresentation";
import { ChampionPortraitStrip } from "./ChampionPortrait";
import { getToneChipClass } from "./visualTokens";

interface PositioningGridProps {
  items: CompPositioningVisual[];
}

export function PositioningGrid({
  items
}: PositioningGridProps) {
  return (
    <div className="space-y-3">
      {items.map((tip) => (
        <div key={tip.label} className="rounded-[1rem] border border-white/10 bg-black/20 p-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-sm font-semibold text-white">{tip.label}</div>
              <p className="mt-1 text-sm leading-6 text-slate-300">{tip.note}</p>
            </div>
            <div className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] ${getToneChipClass(tip.tone)}`}>
              {tip.label}
            </div>
          </div>
          <div className="mt-3">
            <ChampionPortraitStrip units={tip.units} size="sm" showLabels />
          </div>
        </div>
      ))}
    </div>
  );
}
