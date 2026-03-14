import type { CompLoadoutVisual } from "../../../core/companion/compPresentation";
import { ChampionPortrait } from "./ChampionPortrait";
import { ItemIconStrip } from "./ItemIcon";

interface ChampionItemLoadoutProps {
  loadout: CompLoadoutVisual | null;
  compact?: boolean;
}

export function ChampionItemLoadout({
  loadout,
  compact = false
}: ChampionItemLoadoutProps) {
  if (!loadout) {
    return null;
  }

  return (
    <div
      className={`rounded-[1.15rem] border border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.05),rgba(255,255,255,0.03))] ${
        compact ? "p-2.5" : "p-3"
      }`}
    >
      <div className="flex items-center gap-3">
        <ChampionPortrait unit={loadout.champion} size={compact ? "sm" : "md"} />
        <div className="min-w-0 flex-1">
          <div className="text-[10px] uppercase tracking-[0.18em] text-mist">{loadout.label}</div>
          <div className="mt-1 truncate text-sm font-semibold text-white">{loadout.champion.name}</div>
          <div className="mt-2">
            <ItemIconStrip items={loadout.items} size={compact ? "sm" : "md"} />
          </div>
        </div>
      </div>
    </div>
  );
}
