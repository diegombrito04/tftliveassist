import type { CompVisualUnit } from "../../../core/companion/compPresentation";
import { ChampionPortraitStrip } from "./ChampionPortrait";

interface BoardPreviewProps {
  label?: string;
  units: CompVisualUnit[];
  note?: string;
  compact?: boolean;
  showLabels?: boolean;
}

export function BoardPreview({
  label,
  units,
  note,
  compact = false,
  showLabels = false
}: BoardPreviewProps) {
  return (
    <div className={`rounded-[1.2rem] border border-white/10 bg-white/[0.05] ${compact ? "p-3" : "p-4"}`}>
      {label ? <div className="text-[10px] uppercase tracking-[0.18em] text-mist">{label}</div> : null}
      <div className={label ? "mt-3" : ""}>
        <ChampionPortraitStrip units={units} size={compact ? "sm" : "md"} showLabels={showLabels} />
      </div>
      {note ? <p className="mt-3 text-sm leading-6 text-slate-300">{note}</p> : null}
    </div>
  );
}
