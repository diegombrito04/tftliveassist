import type { UiTone } from "../../../core/types/game";
import { getToneTextClass } from "./visualTokens";

interface StatMetricProps {
  label: string;
  value: string;
  accent?: UiTone | "white";
  compact?: boolean;
  align?: "left" | "right";
}

export function StatMetric({
  label,
  value,
  accent = "white",
  compact = false,
  align = "left"
}: StatMetricProps) {
  return (
    <div
      className={`rounded-[1rem] border border-white/10 bg-white/[0.05] ${
        compact ? "px-3 py-2.5" : "px-3.5 py-3"
      } ${align === "right" ? "text-right" : ""}`}
    >
      <div className="text-[10px] uppercase tracking-[0.18em] text-mist">{label}</div>
      <div className={`mt-1 text-base font-semibold ${getToneTextClass(accent)}`}>{value}</div>
    </div>
  );
}
