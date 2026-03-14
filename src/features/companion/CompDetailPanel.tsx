import { useState, type ReactNode } from "react";
import { getCompPresentation } from "../../core/companion/compPresentation";
import { getResolvedCompStats } from "../../core/stats/resolvedCompStats";
import type { RankedDirectionEntry } from "../../core/explorer/companionExplorer";
import type { CompStatsSnapshot } from "../../core/types/stats";
import { BoardPreview } from "./ui/BoardPreview";
import { ChampionItemLoadout } from "./ui/ChampionItemLoadout";
import { ChampionPortraitStrip } from "./ui/ChampionPortrait";
import { CompStatsRow } from "./ui/CompStatsRow";
import { ItemIconStrip } from "./ui/ItemIcon";
import { StatMetric } from "./ui/StatMetric";
import { TraitBadge } from "./ui/TraitBadge";
import { GameAssetImage } from "./ui/GameAssetImage";
import { getTierBadgeClass, getToneChipClass, getToneTextClass } from "./ui/visualTokens";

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
  modeId,
  entry,
  statsSnapshot,
  pinned,
  onPin,
  variant = "rail"
}: CompDetailPanelProps) {
  const compact = variant === "overlay";
  const [activeTab, setActiveTab] = useState<DetailTab>("overview");
  const resolvedStats = getResolvedCompStats(entry, statsSnapshot);
  const presentation = getCompPresentation(modeId, entry);
  const finalBoard = presentation.boards[presentation.boards.length - 1] ?? null;

  return (
    <aside
      className={`rounded-[1.75rem] border border-white/10 ${
        compact ? "bg-[#08141a]/92 p-4" : "bg-[linear-gradient(180deg,rgba(255,255,255,0.035),rgba(255,255,255,0.02))] p-5 xl:sticky xl:top-4"
      }`}
    >
      <div className="rounded-[1.45rem] border border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.04),rgba(255,255,255,0.02))] p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-3">
              <div
                className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-[1rem] border text-xl font-semibold ${getTierBadgeClass(
                  resolvedStats.tier
                )}`}
              >
                {resolvedStats.tier}
              </div>
              <div className="min-w-0">
                <div className="text-[10px] uppercase tracking-[0.22em] text-aqua">
                  {compact ? "Pinned comp" : "Comp inspector"}
                </div>
                <h3 className="mt-1 truncate text-2xl font-semibold text-white">{entry.profile.name}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-300">{entry.profile.summary}</p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onPin}
            className={`rounded-[1rem] border px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.18em] ${
              pinned ? "border-gold/25 bg-gold/10 text-gold" : "border-white/10 bg-black/20 text-slate-200"
            }`}
          >
            {pinned ? "Pinned" : "Pin"}
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {presentation.traitHighlights.map((trait) => (
            <TraitBadge key={trait.name} trait={trait} compact />
          ))}
        </div>

        <div className="mt-4">
          <CompStatsRow stats={resolvedStats} compact={compact} />
        </div>

        <div className={`mt-4 grid gap-3 ${compact ? "grid-cols-2" : "sm:grid-cols-4"}`}>
          <StatMetric label="Difficulty" value={resolvedStats.difficulty} accent="gold" compact />
          <StatMetric label="Stability" value={resolvedStats.stability} accent="aqua" compact />
          <StatMetric label="Contest" value={resolvedStats.contest} accent="ember" compact />
          <StatMetric label="Target" value={`Lvl ${entry.profile.targetLevel}`} compact />
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 rounded-[1.15rem] border border-white/10 bg-black/20 p-1 sm:grid-cols-3">
        {detailTabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-[0.95rem] px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.16em] transition ${
              activeTab === tab.id ? "bg-aqua/10 text-aqua" : "text-mist hover:text-white"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "overview" ? (
        <div className="mt-4 space-y-4">
          {finalBoard ? <BoardPreview label="Final board" units={finalBoard.units} note={finalBoard.note} /> : null}

          <div className={`grid gap-3 ${compact ? "grid-cols-1" : "xl:grid-cols-2"}`}>
            <ChampionItemLoadout loadout={presentation.carryLoadout} />
            <ChampionItemLoadout loadout={presentation.frontlineLoadout ?? presentation.flexLoadout} />
          </div>

          <SectionBlock label="Quick start">
            <ChampionPortraitStrip units={presentation.quickStart} size="sm" showLabels />
          </SectionBlock>

          <SectionBlock label="Strengths">
            <NoteList items={entry.intel.strengths} tone="aqua" />
          </SectionBlock>

          <SectionBlock label="Weaknesses">
            <NoteList items={entry.intel.weaknesses} tone="ember" />
          </SectionBlock>

          <SectionBlock label="Assistant-ready context">
            <div className="grid gap-3 sm:grid-cols-2">
              <StatMetric label="Board continuity" value={resolvedStats.stability} accent="aqua" compact />
              <StatMetric label="Pivot risk" value={resolvedStats.contest} accent="ember" compact />
              <StatMetric label="Item pull" value={entry.profile.itemBias.toUpperCase()} accent="gold" compact />
              <StatMetric label="Cap timing" value={`Lvl ${entry.profile.targetLevel}`} compact />
            </div>
          </SectionBlock>
        </div>
      ) : null}

      {activeTab === "boards" ? (
        <div className="mt-4 space-y-4">
          {presentation.boards.map((board) => (
            <BoardPreview key={board.label} label={board.label} units={board.units} note={board.note} />
          ))}

          <SectionBlock label="Priority units">
            <ChampionPortraitStrip units={presentation.unitPriority} size="sm" showLabels />
          </SectionBlock>
        </div>
      ) : null}

      {activeTab === "items" ? (
        <div className="mt-4 space-y-4">
          <div className={`grid gap-3 ${compact ? "grid-cols-1" : "xl:grid-cols-2"}`}>
            <ChampionItemLoadout loadout={presentation.carryLoadout} />
            <ChampionItemLoadout loadout={presentation.frontlineLoadout} />
            {presentation.flexLoadout ? <ChampionItemLoadout loadout={presentation.flexLoadout} /> : null}
          </div>

          <SectionBlock label="Flexible component path">
            {presentation.flexItems.length > 0 ? (
              <ItemIconStrip items={presentation.flexItems} size="md" />
            ) : (
              <EmptyText text="No flexible path mapped for this line yet." />
            )}
          </SectionBlock>

          <SectionBlock label="Utility and cap tools">
            {presentation.utilityItems.length > 0 ? (
              <ItemIconStrip items={presentation.utilityItems} size="md" />
            ) : (
              <EmptyText text="No utility tools mapped for this line yet." />
            )}
          </SectionBlock>
        </div>
      ) : null}

      {activeTab === "transitions" ? (
        <div className="mt-4 space-y-4">
          <SectionBlock label="Quick opener">
            <ChampionPortraitStrip units={presentation.quickStart} size="sm" showLabels />
          </SectionBlock>

          {presentation.transitions.map((phase) => (
            <BoardPreview key={phase.label} label={phase.label} units={phase.units} note={phase.note} compact />
          ))}

          <SectionBlock label="Contextual notes">
            <NoteList items={presentation.contextualNotes} tone="gold" />
          </SectionBlock>
        </div>
      ) : null}

      {activeTab === "positioning" ? (
        <div className="mt-4 space-y-4">
          {presentation.positioning.map((tip) => (
            <SectionBlock key={tip.label} label={tip.label}>
              <div className="space-y-3">
                <p className="text-sm leading-6 text-slate-200">{tip.note}</p>
                <ChampionPortraitStrip units={tip.units} size="sm" showLabels />
                <div
                  className={`inline-flex rounded-full border px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] ${getToneChipClass(
                    tip.tone
                  )}`}
                >
                  {tip.label}
                </div>
              </div>
            </SectionBlock>
          ))}
        </div>
      ) : null}

      {activeTab === "augments" ? (
        <div className="mt-4 space-y-4">
          <SectionBlock label="Priority augments">
            <AugmentGrid names={presentation.priorityAugments} />
          </SectionBlock>

          <SectionBlock label="Situational augments">
            <AugmentGrid names={presentation.situationalAugments} />
          </SectionBlock>

          <SectionBlock label="Risk notes">
            <NoteList items={entry.intel.riskNotes} tone="ember" />
          </SectionBlock>
        </div>
      ) : null}
    </aside>
  );
}

function SectionBlock({
  label,
  children
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="rounded-[1.3rem] border border-white/10 bg-white/[0.05] p-4">
      <div className="text-[10px] uppercase tracking-[0.18em] text-mist">{label}</div>
      <div className="mt-3">{children}</div>
    </div>
  );
}

function NoteList({
  items,
  tone
}: {
  items: string[];
  tone: "aqua" | "gold" | "ember";
}) {
  return (
    <div className="space-y-2">
      {(items.length > 0 ? items : ["No notes mapped yet."]).map((item) => (
        <div key={item} className="rounded-[1rem] border border-white/10 bg-black/20 px-3 py-3 text-sm text-slate-200">
          <span className={`font-semibold ${getToneTextClass(tone)}`}>+ </span>
          {item}
        </div>
      ))}
    </div>
  );
}

function AugmentGrid({
  names
}: {
  names: Array<{ apiName: string; name: string; description: string; icon: string | null }>;
}) {
  if (names.length === 0) {
    return <EmptyText text="No augments mapped for this line yet." />;
  }

  return (
    <div className="grid gap-3">
      {names.map((augment) => (
        <div key={augment.apiName} className="rounded-[1rem] border border-white/10 bg-black/20 p-3">
          <div className="flex items-start gap-3">
            <div className="h-11 w-11 overflow-hidden rounded-[0.95rem] border border-white/10 bg-white/[0.05]">
              <GameAssetImage
                assetPath={augment.icon}
                alt={augment.name}
                fallbackLabel={augment.name}
                className="h-full w-full"
                imageClassName="h-full w-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-white">{augment.name}</div>
              <p className="mt-1 text-xs leading-5 text-slate-300">{augment.description}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function EmptyText({ text }: { text: string }) {
  return <div className="rounded-[1rem] border border-dashed border-white/12 bg-black/20 px-3 py-4 text-sm text-slate-300">{text}</div>;
}
