import { useState, type ReactNode } from "react";
import { getResolvedCompStats } from "../../core/stats/resolvedCompStats";
import type { RankedDirectionEntry } from "../../core/explorer/companionExplorer";
import type { CompStatsSnapshot } from "../../core/types/stats";

type DetailTab = "overview" | "boards" | "items" | "transitions" | "positioning" | "augments";

interface CompDetailPanelProps {
  modeId: string;
  entry: RankedDirectionEntry;
  statsSnapshot: CompStatsSnapshot | null;
  pinned: boolean;
  onPin: () => void;
  variant?: "rail" | "overlay";
}

const detailTabs: Array<{ id: DetailTab; label: string }> = [
  { id: "overview", label: "Overview" },
  { id: "boards", label: "Boards" },
  { id: "items", label: "Items" },
  { id: "transitions", label: "Transitions" },
  { id: "positioning", label: "Positioning" },
  { id: "augments", label: "Augments" }
];

export function CompDetailPanel({
  modeId: _modeId,
  entry,
  statsSnapshot,
  pinned,
  onPin,
  variant = "rail"
}: CompDetailPanelProps) {
  const compact = variant === "overlay";
  const [activeTab, setActiveTab] = useState<DetailTab>("overview");
  const resolvedStats = getResolvedCompStats(entry, statsSnapshot);

  return (
    <aside
      className={`rounded-[1.6rem] border border-white/10 p-4 ${
        compact ? "bg-[#08141a]/92" : "bg-black/25 xl:sticky xl:top-4"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-[10px] uppercase tracking-[0.2em] text-aqua">
            {compact ? "Pinned line" : "Comp inspector"}
          </div>
          <h3 className="mt-2 text-2xl font-semibold text-white">{entry.profile.name}</h3>
          <p className="mt-2 text-sm leading-6 text-slate-300">{entry.profile.summary}</p>
        </div>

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

      <div className={`mt-4 grid gap-2 ${compact ? "grid-cols-2" : "sm:grid-cols-2"}`}>
        <Metric label="Fit score" value={`${entry.score}`} tone="aqua" />
        <Metric label="Tier" value={resolvedStats.tier} tone="aqua" />
        <Metric label={resolvedStats.source === "real" ? "Avg" : "Est Avg"} value={`${resolvedStats.avgPlacement}`} />
        <Metric label={resolvedStats.source === "real" ? "Top4" : "Est Top4"} value={`${resolvedStats.top4Rate}%`} tone="gold" />
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <Tag label={entry.profile.coreCarry} tone="aqua" />
        {entry.profile.frontlineAnchor ? <Tag label={entry.profile.frontlineAnchor} tone="gold" /> : null}
        {entry.profile.keyTraits.map((trait) => (
          <Tag key={trait} label={trait} tone="slate" />
        ))}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 rounded-2xl border border-white/10 bg-white/5 p-1 sm:grid-cols-3">
        {detailTabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-xl px-2 py-2 text-[11px] font-semibold uppercase tracking-[0.16em] transition ${
              activeTab === tab.id ? "bg-aqua/10 text-aqua" : "text-mist hover:text-white"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "overview" ? (
        <div className="mt-4 space-y-3">
          <SectionCard label="Core shell">
            <ListRow label="Primary carry" value={entry.profile.coreCarry} />
            <ListRow label="Frontline anchor" value={entry.profile.frontlineAnchor ?? "Flexible frontline"} />
            <ListRow
              label="Support package"
              value={entry.profile.supportingUnits.slice(0, 4).join(" / ") || "Open flex backline"}
            />
          </SectionCard>

          <SectionCard label={resolvedStats.source === "real" ? "Live readout" : "Projected readout"}>
            <div className="grid gap-2 sm:grid-cols-2">
              <Metric label={resolvedStats.source === "real" ? "Win" : "Est Win"} value={`${resolvedStats.winRate}%`} tone="aqua" />
              <Metric label={resolvedStats.source === "real" ? "Play" : "Est Play"} value={`${resolvedStats.playRate}%`} />
              <Metric label="Difficulty" value={resolvedStats.difficulty} tone="gold" />
              <Metric label="Contest" value={resolvedStats.contest} tone="ember" />
              <Metric label="Stability" value={resolvedStats.stability} tone="aqua" />
              <Metric label="Target" value={`Lvl ${entry.profile.targetLevel}`} />
            </div>
          </SectionCard>

          <SectionCard label="Strengths">
            <div className="space-y-2">
              {entry.intel.strengths.map((note) => (
                <div key={note} className="rounded-2xl border border-white/10 bg-white/5 px-3 py-3 text-sm text-slate-200">
                  {note}
                </div>
              ))}
            </div>
          </SectionCard>

          <SectionCard label="Weak points">
            <div className="space-y-2">
              {[...entry.intel.weaknesses, ...entry.intel.riskNotes].slice(0, 4).map((note) => (
                <div key={note} className="rounded-2xl border border-white/10 bg-white/5 px-3 py-3 text-sm text-slate-200">
                  {note}
                </div>
              ))}
            </div>
          </SectionCard>
        </div>
      ) : null}

      {activeTab === "boards" ? (
        <div className="mt-4 space-y-3">
          {entry.intel.boards.map((board) => (
            <SectionCard key={board.label} label={board.label}>
              <div className="grid gap-3">
                <div className="flex flex-wrap gap-2">
                  {board.units.map((unit) => (
                    <Tag key={unit} label={unit} tone="slate" />
                  ))}
                </div>
                <p className="text-sm leading-6 text-slate-300">{board.note}</p>
              </div>
            </SectionCard>
          ))}

          <SectionCard label="Priority units">
            <div className="space-y-2">
              {entry.intel.unitPriority.map((unitName) => (
                <MiniLibraryCard
                  key={unitName}
                  title={unitName}
                  description="Priority board unit for the current shell."
                  metadata={["Unit priority", entry.profile.tempo, entry.profile.keyTraits[0] ?? "Flex"]}
                />
              ))}
            </div>
          </SectionCard>
        </div>
      ) : null}

      {activeTab === "items" ? (
        <div className="mt-4 space-y-3">
          <SectionCard label="Carry priority">
            <div className="space-y-2">
              {entry.intel.itemPriority.core.map((itemName) => (
                <MiniLibraryCard
                  key={itemName}
                  title={itemName}
                  description={`Core item path for ${entry.profile.coreCarry}.`}
                  metadata={["Core item", entry.profile.itemBias.toUpperCase()]}
                />
              ))}
            </div>
          </SectionCard>

          <SectionCard label="Flexible components">
            <div className="space-y-2">
              {entry.intel.itemPriority.flex.map((itemName) => (
                <MiniLibraryCard
                  key={itemName}
                  title={itemName}
                  description="Flexible component that keeps the line open before the final slam."
                  metadata={["Flex item", "Transition"]}
                />
              ))}
            </div>
          </SectionCard>

          <SectionCard label="Utility and pivot tools">
            <div className="space-y-2">
              {entry.intel.itemPriority.utility.map((itemName) => (
                <MiniLibraryCard
                  key={itemName}
                  title={itemName}
                  description="Utility item that helps cap the board or smooth a pivot."
                  metadata={["Utility", "Cap board"]}
                />
              ))}
            </div>
          </SectionCard>
        </div>
      ) : null}

      {activeTab === "transitions" ? (
        <div className="mt-4 space-y-3">
          <SectionCard label="Quick start">
            <div className="flex flex-wrap gap-2">
              {entry.intel.quickStart.map((unit) => (
                <Tag key={unit} label={unit} tone="gold" compact />
              ))}
            </div>
          </SectionCard>

          {entry.intel.transitions.map((phase) => (
            <SectionCard key={phase.label} label={phase.label}>
              <div className="flex flex-wrap gap-2">
                {phase.units.map((unit) => (
                  <Tag key={unit} label={unit} tone="slate" compact />
                ))}
              </div>
              <p className="mt-3 text-sm leading-6 text-slate-300">{phase.note}</p>
            </SectionCard>
          ))}
        </div>
      ) : null}

      {activeTab === "positioning" ? (
        <div className="mt-4 space-y-3">
          {entry.intel.positioning.map((positioningCard) => (
            <SectionCard key={positioningCard.label} label={positioningCard.label}>
              <p className="text-sm leading-6 text-slate-200">{positioningCard.note}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {positioningCard.units.map((unit) => (
                  <Tag key={unit} label={unit} tone={positioningCard.tone} compact />
                ))}
              </div>
            </SectionCard>
          ))}
        </div>
      ) : null}

      {activeTab === "augments" ? (
        <div className="mt-4 space-y-3">
          <SectionCard label="Priority augments">
            <div className="space-y-2">
              {entry.intel.augmentPriority.priority.map((augmentName) => (
                <MiniLibraryCard
                  key={augmentName}
                  title={augmentName}
                  description="High fit augment for the current shell."
                  metadata={["Priority augment", entry.profile.keyTraits[0] ?? "Flex"]}
                />
              ))}
            </div>
          </SectionCard>

          <SectionCard label="Situational hits">
            <div className="space-y-2">
              {entry.intel.augmentPriority.situational.map((augmentName) => (
                <MiniLibraryCard
                  key={augmentName}
                  title={augmentName}
                  description="Useful when the lobby state or item path pushes you toward this line."
                  metadata={["Situational", "Conditional fit"]}
                />
              ))}
            </div>
          </SectionCard>
        </div>
      ) : null}
    </aside>
  );
}

function SectionCard({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="rounded-[1.35rem] border border-white/10 bg-white/5 p-4">
      <div className="text-[10px] uppercase tracking-[0.18em] text-mist">{label}</div>
      <div className="mt-3 space-y-2">{children}</div>
    </div>
  );
}

function ListRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-2xl border border-white/10 bg-black/20 px-3 py-2">
      <div className="text-[10px] uppercase tracking-[0.16em] text-mist">{label}</div>
      <div className="text-right text-sm font-medium text-white">{value}</div>
    </div>
  );
}

function MiniLibraryCard({
  title,
  description,
  metadata
}: {
  title: string;
  description: string;
  metadata: string[];
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-black/20 p-3">
      <div className="text-sm font-semibold text-white">{title}</div>
      <p className="mt-2 line-clamp-3 text-xs leading-5 text-slate-300">{description}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {metadata.map((tag) => (
          <Tag key={tag} label={tag} tone="slate" compact />
        ))}
      </div>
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
