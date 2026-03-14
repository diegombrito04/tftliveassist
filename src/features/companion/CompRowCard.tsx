import type { RankedDirectionEntry } from "../../core/explorer/companionExplorer";
import type { ResolvedCompStats } from "../../core/stats/resolvedCompStats";

interface CompRowCardProps {
  entry: RankedDirectionEntry;
  resolvedStats: ResolvedCompStats;
  fitPercent: number;
  selected: boolean;
  pinned: boolean;
  onInspect: () => void;
  onPin: () => void;
}

export function CompRowCard({
  entry,
  resolvedStats,
  fitPercent,
  selected,
  pinned,
  onInspect,
  onPin
}: CompRowCardProps) {
  return (
    <div
      className={`rounded-[1.45rem] border p-4 transition ${
        selected
          ? "border-aqua/30 bg-[linear-gradient(180deg,rgba(74,215,209,0.12),rgba(255,255,255,0.03))]"
          : "border-white/10 bg-black/25 hover:border-white/20 hover:bg-white/5"
      }`}
    >
      <div className="grid gap-4 xl:grid-cols-[1.25fr_1.15fr_0.9fr_148px]">
        <button type="button" onClick={onInspect} className="text-left">
          <div className="flex flex-wrap items-center gap-2">
            <div className="text-lg font-semibold text-white">{entry.profile.name}</div>
            <span className="rounded-full border border-aqua/25 bg-aqua/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-aqua">
              Tier {resolvedStats.tier}
            </span>
            {pinned ? (
              <span className="rounded-full border border-gold/25 bg-gold/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-gold">
                Pinned
              </span>
            ) : null}
          </div>
          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-300">{entry.profile.summary}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Tag label={`Carry ${entry.profile.coreCarry}`} tone="aqua" />
            {entry.profile.frontlineAnchor ? (
              <Tag label={`Front ${entry.profile.frontlineAnchor}`} tone="gold" />
            ) : null}
            {entry.profile.keyTraits.slice(0, 3).map((trait) => (
              <Tag key={trait} label={trait} tone="slate" />
            ))}
          </div>
        </button>

        <button type="button" onClick={onInspect} className="text-left">
          <div className="text-[10px] uppercase tracking-[0.2em] text-mist">Lineup summary</div>
          <div className="mt-3 grid gap-2">
            <LineItem label="Primary" value={entry.profile.coreCarry} />
            <LineItem label="Frontline" value={entry.profile.frontlineAnchor ?? "Flexible"} />
            <LineItem
              label="Support"
              value={entry.profile.supportingUnits.slice(0, 3).join(" / ") || "Open flex slots"}
            />
          </div>
        </button>

        <button type="button" onClick={onInspect} className="text-left">
          <div className="text-[10px] uppercase tracking-[0.2em] text-mist">
            {resolvedStats.source === "real" ? "Live readout" : "Projected readout"}
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            <Metric label="Fit" value={`${fitPercent}%`} tone="aqua" />
            <Metric label={resolvedStats.source === "real" ? "Avg" : "Est Avg"} value={`${resolvedStats.avgPlacement}`} />
            <Metric label={resolvedStats.source === "real" ? "Top4" : "Est Top4"} value={`${resolvedStats.top4Rate}%`} tone="aqua" />
            <Metric label={resolvedStats.source === "real" ? "Win" : "Est Win"} value={`${resolvedStats.winRate}%`} tone="gold" />
            <Metric label={resolvedStats.source === "real" ? "Play" : "Est Play"} value={`${resolvedStats.playRate}%`} />
            <Metric label="Contest" value={resolvedStats.contest} tone="ember" />
          </div>
        </button>

        <div className="flex flex-col justify-between gap-3">
          <div className="space-y-2">
            {[`Diff ${resolvedStats.difficulty}`, `Stable ${resolvedStats.stability}`, ...entry.tags].slice(0, 3).map((tag) => (
              <Tag key={tag} label={tag} tone="slate" compact />
            ))}
          </div>

          <div className="grid gap-2">
            <button
              type="button"
              onClick={onInspect}
              className="rounded-2xl border border-aqua/25 bg-aqua/10 px-3 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-aqua transition hover:bg-aqua/15"
            >
              Open
            </button>
            <button
              type="button"
              onClick={onPin}
              className={`rounded-2xl border px-3 py-2 text-xs font-semibold uppercase tracking-[0.18em] transition ${
                pinned
                  ? "border-gold/25 bg-gold/10 text-gold"
                  : "border-white/10 bg-white/5 text-slate-200 hover:border-white/20"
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

function LineItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 px-3 py-2">
      <div className="text-[10px] uppercase tracking-[0.18em] text-mist">{label}</div>
      <div className="mt-1 text-sm font-medium text-white">{value}</div>
    </div>
  );
}

function Metric({
  label,
  value,
  tone = "slate"
}: {
  label: string;
  value: string;
  tone?: "aqua" | "gold" | "ember" | "slate";
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 px-3 py-2">
      <div className="text-[10px] uppercase tracking-[0.18em] text-mist">{label}</div>
      <div className={`mt-1 text-sm font-semibold ${getToneTextClass(tone)}`}>{value}</div>
    </div>
  );
}

function Tag({
  label,
  tone,
  compact = false
}: {
  label: string;
  tone: "aqua" | "gold" | "ember" | "slate";
  compact?: boolean;
}) {
  return (
    <div
      className={`rounded-full border px-3 ${compact ? "py-1 text-[11px]" : "py-1.5 text-xs"} uppercase tracking-[0.18em] ${getToneChipClass(
        tone
      )}`}
    >
      {label}
    </div>
  );
}

function getToneTextClass(tone: "aqua" | "gold" | "ember" | "slate") {
  if (tone === "aqua") {
    return "text-aqua";
  }

  if (tone === "gold") {
    return "text-gold";
  }

  if (tone === "ember") {
    return "text-ember";
  }

  return "text-white";
}

function getToneChipClass(tone: "aqua" | "gold" | "ember" | "slate") {
  if (tone === "aqua") {
    return "border-aqua/25 bg-aqua/10 text-aqua";
  }

  if (tone === "gold") {
    return "border-gold/25 bg-gold/10 text-gold";
  }

  if (tone === "ember") {
    return "border-ember/25 bg-ember/10 text-ember";
  }

  return "border-white/10 bg-white/5 text-slate-200";
}
