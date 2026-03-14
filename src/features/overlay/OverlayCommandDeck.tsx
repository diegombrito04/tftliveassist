import { useMemo, useState } from "react";
import { getCompPresentation } from "../../core/companion/compPresentation";
import { getModeById } from "../../core/catalog/tftCatalogQueries";
import { getRankedDirectionEntries, type RankedDirectionEntry } from "../../core/explorer/companionExplorer";
import { getResolvedCompStats } from "../../core/stats/resolvedCompStats";
import type { LiveStatusSnapshot } from "../../core/types/liveStatus";
import type { DecisionSnapshot, GameState, RecommendationViewModel } from "../../core/types/game";
import type { CompStatsSnapshot } from "../../core/types/stats";
import { CompDetailPanel } from "../companion/CompDetailPanel";
import { BoardPreview } from "../companion/ui/BoardPreview";
import { PinnedCompCard } from "../companion/ui/PinnedCompCard";
import { StatMetric } from "../companion/ui/StatMetric";
import { TraitBadge } from "../companion/ui/TraitBadge";
import { getTierBadgeClass, getToneChipClass, getToneTextClass } from "../companion/ui/visualTokens";
import { usePinnedComp } from "../companion/usePinnedComp";
import type { DisplayPreferences } from "../display/useDisplayPreferences";
import { QuickDecisionPanel } from "../recommendations/QuickDecisionPanel";

type OverlayView = "compact" | "expanded" | "focus";

interface OverlayCommandDeckProps {
  recommendation: RecommendationViewModel;
  liveStatus: LiveStatusSnapshot;
  compStats: CompStatsSnapshot | null;
  preferences: DisplayPreferences;
  gameState: GameState;
  snapshot: DecisionSnapshot;
  onExitOverlay?: () => void;
}

export function OverlayCommandDeck({
  recommendation,
  liveStatus,
  compStats,
  preferences,
  gameState,
  snapshot,
  onExitOverlay
}: OverlayCommandDeckProps) {
  const [view, setView] = useState<OverlayView>("compact");
  const mode = getModeById(gameState.modeId);
  const compEntries = useMemo(
    () => getRankedDirectionEntries(gameState.modeId, recommendation),
    [gameState.modeId, recommendation]
  );
  const { pinnedCompId, setPinnedCompId } = usePinnedComp(gameState.modeId, recommendation.hero.profile.id);
  const pinnedComp =
    compEntries.find((entry) => entry.profile.id === pinnedCompId) ??
    compEntries.find((entry) => entry.profile.id === recommendation.hero.profile.id) ??
    compEntries[0] ??
    null;
  const hasPinnedComp = Boolean(pinnedComp && pinnedCompId === pinnedComp.profile.id);
  const secondaryEntry = compEntries.find((entry) => entry.profile.id === recommendation.alternatives[0]?.profile.id) ?? null;

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(74,215,209,0.2),transparent_24%),radial-gradient(circle_at_top_right,rgba(246,182,78,0.14),transparent_18%),linear-gradient(180deg,rgba(5,13,17,0.95),rgba(6,16,22,0.99))] px-4 py-4">
      <div
        className="mx-auto max-w-[1520px] rounded-[2rem] border border-white/10 bg-[#07141A]/88 p-4 shadow-panel backdrop-blur lg:p-5"
        style={{
          opacity: preferences.overlayOpacity / 100,
          transform: `scale(${preferences.overlayScale / 100})`,
          transformOrigin: "top center"
        }}
      >
        <header className="rounded-[1.6rem] border border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.04),rgba(255,255,255,0.02))] p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="text-[10px] uppercase tracking-[0.22em] text-aqua">Overlay command deck</div>
              <h2 className="mt-2 text-2xl font-semibold text-white">{mode?.name ?? recommendation.context.modeName}</h2>
              <p className="mt-2 text-sm leading-6 text-slate-300">
                Compact comp guidance with a pinned line, immediate actions and a deeper inspector when you expand.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <HeaderPill label="Stage" value={`${gameState.stage}-${gameState.round}`} />
              <HeaderPill label="Gold" value={`${gameState.gold}`} />
              <HeaderPill label="HP" value={`${gameState.hp}`} />
              <HeaderPill label="Lvl" value={`${gameState.level}`} />
              {onExitOverlay ? (
                <button
                  type="button"
                  onClick={onExitOverlay}
                  className="rounded-2xl border border-white/10 bg-black/25 px-4 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-slate-200"
                >
                  Desktop
                </button>
              ) : null}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <HeaderPill
                label="Live"
                value={liveStatus.state === "in-game" ? "In game" : liveStatus.state === "loading" ? "Checking" : "Standby"}
              />
              <HeaderPill
                label="Stats"
                value={
                  compStats
                    ? compStats.source === "riot-ladder-sample"
                      ? `${compStats.sampleMatches} ladder`
                      : `${compStats.sampleMatches} personal`
                    : "Projected"
                }
              />
              <HeaderPill label="Pinned" value={pinnedComp?.profile.name ?? recommendation.hero.profile.name} />
            </div>

            <div className="grid grid-cols-3 gap-2 rounded-2xl border border-white/10 bg-black/25 p-1">
              {([
                { id: "compact", label: "Compact" },
                { id: "expanded", label: "Expanded" },
                { id: "focus", label: "Focus" }
              ] as Array<{ id: OverlayView; label: string }>).map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setView(option.id)}
                  className={`rounded-xl px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.16em] transition ${
                    view === option.id ? "bg-aqua/10 text-aqua" : "text-mist hover:text-white"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        </header>

        {view === "focus" ? (
          <div className="mt-4 grid gap-4 xl:grid-cols-[1.05fr_0.95fr]">
            <QuickDecisionPanel
              recommendation={recommendation}
              snapshot={snapshot}
              liveStatus={liveStatus}
              variant="focus"
            />

            <div className="space-y-4">
              {pinnedComp ? (
                <PinnedCompCard
                  modeId={gameState.modeId}
                  entry={pinnedComp}
                  statsSnapshot={compStats}
                  pinned={hasPinnedComp}
                  onPin={() => setPinnedCompId(hasPinnedComp ? null : pinnedComp.profile.id)}
                  variant="compact"
                />
              ) : null}
              <OverlaySignalPanel
                title="Immediate loop"
                sections={[
                  { label: "Next buys", items: recommendation.immediatePlan.buy.slice(0, 4), tone: "aqua" },
                  { label: "Hold", items: recommendation.immediatePlan.hold.slice(0, 4), tone: "gold" }
                ]}
              />
            </div>
          </div>
        ) : null}

        {view === "compact" ? (
          <div className="mt-4 space-y-4">
            <QuickDecisionPanel
              recommendation={recommendation}
              snapshot={snapshot}
              liveStatus={liveStatus}
              variant="compact"
            />

            <div className="grid gap-4 xl:grid-cols-[1.05fr_0.95fr]">
              {pinnedComp ? (
                <PinnedCompCard
                  modeId={gameState.modeId}
                  entry={pinnedComp}
                  statsSnapshot={compStats}
                  pinned={hasPinnedComp}
                  onPin={() => setPinnedCompId(hasPinnedComp ? null : pinnedComp.profile.id)}
                  variant="compact"
                />
              ) : null}

              <div className="space-y-4">
                <OverlaySignalPanel
                  title="Immediate loop"
                  sections={[
                    { label: "Next buys", items: recommendation.immediatePlan.buy.slice(0, 4), tone: "aqua" },
                    { label: "Sell", items: recommendation.immediatePlan.sell.slice(0, 3), tone: "ember" }
                  ]}
                />

                {secondaryEntry ? (
                  <OverlayDirectionMiniCard
                    modeId={gameState.modeId}
                    entry={secondaryEntry}
                    statsSnapshot={compStats}
                    eyebrow="Fallback line"
                  />
                ) : null}
              </div>
            </div>
          </div>
        ) : null}

        {view === "expanded" ? (
          <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1fr)_420px]">
            <div className="space-y-4">
              <QuickDecisionPanel
                recommendation={recommendation}
                snapshot={snapshot}
                liveStatus={liveStatus}
                variant="full"
              />

              <section className="rounded-[1.6rem] border border-white/10 bg-black/25 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-[10px] uppercase tracking-[0.18em] text-aqua">Direction board</div>
                    <div className="mt-2 text-xl font-semibold text-white">Top lines for this spot</div>
                  </div>
                  <div className="rounded-full border border-white/10 bg-white/[0.05] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-200">
                    {compStats ? "Live sample attached" : "Projected readout"}
                  </div>
                </div>

                <div className="mt-4 grid gap-3">
                  {[recommendation.hero.profile.id, ...recommendation.alternatives.map((option) => option.profile.id)]
                    .map((profileId) => compEntries.find((entry) => entry.profile.id === profileId) ?? null)
                    .filter((entry): entry is RankedDirectionEntry => Boolean(entry))
                    .map((entry, index) => (
                      <OverlayDirectionMiniCard
                        key={entry.profile.id}
                        modeId={gameState.modeId}
                        entry={entry}
                        statsSnapshot={compStats}
                        eyebrow={`Option ${index + 1}`}
                      />
                    ))}
                </div>
              </section>
            </div>

            {pinnedComp ? (
              <CompDetailPanel
                modeId={gameState.modeId}
                entry={pinnedComp}
                statsSnapshot={compStats}
                pinned={hasPinnedComp}
                onPin={() => setPinnedCompId(hasPinnedComp ? null : pinnedComp.profile.id)}
                variant="overlay"
              />
            ) : null}
          </div>
        ) : null}
      </div>
    </main>
  );
}

function OverlayDirectionMiniCard({
  modeId,
  entry,
  statsSnapshot,
  eyebrow
}: {
  modeId: string;
  entry: RankedDirectionEntry;
  statsSnapshot: CompStatsSnapshot | null;
  eyebrow: string;
}) {
  const presentation = getCompPresentation(modeId, entry);
  const stats = getResolvedCompStats(entry, statsSnapshot);
  const finalBoard = presentation.boards[presentation.boards.length - 1] ?? null;

  return (
    <section className="rounded-[1.35rem] border border-white/10 bg-white/[0.05] p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[10px] uppercase tracking-[0.18em] text-mist">{eyebrow}</div>
          <div className="mt-2 flex items-center gap-3">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[0.9rem] border text-sm font-semibold ${getTierBadgeClass(
                stats.tier
              )}`}
            >
              {stats.tier}
            </div>
            <div className="min-w-0">
              <div className="truncate text-lg font-semibold text-white">{entry.profile.name}</div>
              <div className="mt-2 flex flex-wrap gap-2">
                {presentation.traitHighlights.slice(0, 3).map((trait) => (
                  <TraitBadge key={trait.name} trait={trait} compact />
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <StatMetric label="Avg" value={`${stats.avgPlacement}`} compact />
          <StatMetric label="Top 4" value={`${stats.top4Rate}%`} accent="aqua" compact />
        </div>
      </div>

      {finalBoard ? <div className="mt-4"><BoardPreview units={finalBoard.units} compact /></div> : null}
    </section>
  );
}

function OverlaySignalPanel({
  title,
  sections
}: {
  title: string;
  sections: Array<{
    label: string;
    items: string[];
    tone: "aqua" | "gold" | "ember";
  }>;
}) {
  return (
    <section className="rounded-[1.35rem] border border-white/10 bg-white/[0.05] p-4">
      <div className="text-[10px] uppercase tracking-[0.18em] text-aqua">{title}</div>
      <div className="mt-4 grid gap-3">
        {sections.map((section) => (
          <div key={section.label} className="rounded-[1rem] border border-white/10 bg-black/20 p-3">
            <div className={`text-[10px] uppercase tracking-[0.18em] ${getToneTextClass(section.tone)}`}>{section.label}</div>
            <div className="mt-3 space-y-2">
              {(section.items.length > 0 ? section.items : ["No strong signal yet."]).map((item) => (
                <div key={item} className="rounded-[0.9rem] border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-slate-200">
                  {item}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function HeaderPill({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-black/25 px-4 py-3">
      <div className="text-[10px] uppercase tracking-[0.18em] text-mist">{label}</div>
      <div className="mt-1 text-sm font-semibold text-white">{value}</div>
    </div>
  );
}
