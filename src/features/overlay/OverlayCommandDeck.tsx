import { useMemo, useState } from "react";
import { getModeById } from "../../core/catalog/tftCatalogQueries";
import { getRankedDirectionEntries } from "../../core/explorer/companionExplorer";
import { getResolvedCompStats } from "../../core/stats/resolvedCompStats";
import type { LiveStatusSnapshot } from "../../core/types/liveStatus";
import type { DecisionSnapshot, GameState, RecommendationViewModel } from "../../core/types/game";
import type { CompStatsSnapshot } from "../../core/types/stats";
import { CompDetailPanel } from "../companion/CompDetailPanel";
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
  const secondary = recommendation.alternatives[0];

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(74,215,209,0.18),transparent_24%),radial-gradient(circle_at_top_right,rgba(246,182,78,0.12),transparent_18%),linear-gradient(180deg,rgba(5,13,17,0.92),rgba(6,16,22,0.98))] px-4 py-4">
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
                Compact live guidance with a pinned line, immediate actions and a deeper expanded view when you need it.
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
              <HeaderPill label="Queue" value={liveStatus.activeGame?.queueId ? `${liveStatus.activeGame.queueId}` : "Manual"} />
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
          <div className="mt-4 grid gap-4 xl:grid-cols-[1.15fr_0.85fr]">
            <QuickDecisionPanel
              recommendation={recommendation}
              snapshot={snapshot}
              liveStatus={liveStatus}
              variant="focus"
            />

            <section className="rounded-[1.6rem] border border-white/10 bg-black/25 p-4">
              <div className="text-[10px] uppercase tracking-[0.18em] text-gold">Pinned comp</div>
              <h3 className="mt-2 text-xl font-semibold text-white">{pinnedComp?.profile.name ?? "No pinned comp"}</h3>
              <div className="mt-4 space-y-3">
                <OverlayList label="Next buys" items={recommendation.immediatePlan.buy.slice(0, 3)} tone="aqua" />
                <OverlayList
                  label="Units to hold"
                  items={recommendation.immediatePlan.hold.slice(0, 3)}
                  tone="gold"
                />
              </div>
            </section>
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

            <div className="grid gap-4 xl:grid-cols-[1fr_0.92fr]">
              <section className="rounded-[1.6rem] border border-white/10 bg-black/25 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-[10px] uppercase tracking-[0.18em] text-gold">Pinned line</div>
                    <h3 className="mt-2 text-xl font-semibold text-white">{pinnedComp?.profile.name ?? "No pinned comp"}</h3>
                    <p className="mt-2 text-sm leading-6 text-slate-300">
                      Use the compact view when you just want the target shell, carry and core support package.
                    </p>
                  </div>
                  {hasPinnedComp ? (
                    <button
                      type="button"
                      onClick={() => setPinnedCompId(null)}
                      className="rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-slate-200"
                    >
                      Clear pin
                    </button>
                  ) : pinnedComp ? (
                    <button
                      type="button"
                      onClick={() => setPinnedCompId(pinnedComp.profile.id)}
                      className="rounded-2xl border border-gold/25 bg-gold/10 px-3 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-gold"
                    >
                      Pin current
                    </button>
                  ) : null}
                </div>

                {pinnedComp ? (
                  <div className="mt-4 space-y-3">
                    <div className="flex flex-wrap gap-2">
                      <Tag label={`Carry ${pinnedComp.profile.coreCarry}`} tone="aqua" />
                      {pinnedComp.profile.frontlineAnchor ? (
                        <Tag label={`Front ${pinnedComp.profile.frontlineAnchor}`} tone="gold" />
                      ) : null}
                      {pinnedComp.profile.keyTraits.slice(0, 3).map((trait) => (
                        <Tag key={trait} label={trait} tone="slate" />
                      ))}
                    </div>

                    <OverlayList label="Board target" items={buildPinnedBoardSummary(pinnedComp.profile)} tone="slate" />
                  </div>
                ) : null}
              </section>

              <section className="rounded-[1.6rem] border border-white/10 bg-black/25 p-4">
                <div className="text-[10px] uppercase tracking-[0.18em] text-aqua">Alternative line</div>
                <h3 className="mt-2 text-xl font-semibold text-white">{secondary?.profile.name ?? "No secondary line"}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-300">
                  {secondary?.reasons[0] ?? "When the shop shifts away from your best line, keep a second route ready."}
                </p>
                <div className="mt-4 space-y-3">
                  <OverlayList label="Sell pressure" items={recommendation.immediatePlan.sell.slice(0, 3)} tone="ember" />
                  <OverlayList
                    label="Context"
                    items={recommendation.contextHighlights.slice(0, 3)}
                    tone="slate"
                  />
                </div>
              </section>
            </div>
          </div>
        ) : null}

        {view === "expanded" ? (
          <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
            <div className="space-y-4">
              <QuickDecisionPanel
                recommendation={recommendation}
                snapshot={snapshot}
                liveStatus={liveStatus}
                variant="full"
              />

              <section className="rounded-[1.6rem] border border-white/10 bg-black/25 p-4">
                <div className="text-[10px] uppercase tracking-[0.18em] text-aqua">Direction table</div>
                <div className="mt-4 grid gap-3">
                  {[recommendation.hero, ...recommendation.alternatives].map((direction, index) => (
                    <div key={direction.profile.id} className="rounded-[1.35rem] border border-white/10 bg-white/5 px-4 py-4">
                      {(() => {
                        const matchingEntry = compEntries.find((entry) => entry.profile.id === direction.profile.id);
                        const stats = matchingEntry ? getResolvedCompStats(matchingEntry, compStats) : null;

                        return (
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="text-[10px] uppercase tracking-[0.18em] text-mist">Option {index + 1}</div>
                          <div className="mt-2 text-lg font-semibold text-white">{direction.profile.name}</div>
                          <div className="mt-2 flex flex-wrap gap-2">
                            <Tag label={`Tier ${stats?.tier ?? "A"}`} tone="aqua" />
                            <Tag label={direction.profile.coreCarry} tone="aqua" />
                            {direction.profile.keyTraits.slice(0, 2).map((trait) => (
                              <Tag key={trait} label={trait} tone="slate" />
                            ))}
                          </div>
                        </div>

                        <div className="grid gap-2 sm:grid-cols-2">
                          <HeaderPill label="Score" value={`${direction.totalScore}`} />
                          <HeaderPill label="Pivot" value={formatLabel(direction.pivotCost)} />
                          <HeaderPill label={stats?.source === "real" ? "Avg" : "Est Avg"} value={`${stats?.avgPlacement ?? "--"}`} />
                          <HeaderPill label={stats?.source === "real" ? "Top4" : "Est Top4"} value={`${stats?.top4Rate ?? "--"}%`} />
                        </div>
                      </div>
                        );
                      })()}
                    </div>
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

function buildPinnedBoardSummary(profile: RecommendationViewModel["hero"]["profile"]) {
  return [profile.coreCarry, profile.frontlineAnchor ?? "Flexible frontline", ...profile.supportingUnits.slice(0, 4)];
}

function HeaderPill({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-black/25 px-4 py-3">
      <div className="text-[10px] uppercase tracking-[0.18em] text-mist">{label}</div>
      <div className="mt-1 text-sm font-semibold text-white">{value}</div>
    </div>
  );
}

function OverlayList({
  label,
  items,
  tone
}: {
  label: string;
  items: string[];
  tone: "aqua" | "gold" | "ember" | "slate";
}) {
  return (
    <div className="rounded-[1.35rem] border border-white/10 bg-white/5 p-4">
      <div className={`text-[10px] uppercase tracking-[0.18em] ${getToneTextClass(tone)}`}>{label}</div>
      <div className="mt-3 space-y-2">
        {(items.length > 0 ? items : ["No strong signal yet."]).map((item) => (
          <div key={item} className="rounded-2xl border border-white/10 bg-black/20 px-3 py-2 text-sm text-slate-200">
            {item}
          </div>
        ))}
      </div>
    </div>
  );
}

function Tag({
  label,
  tone
}: {
  label: string;
  tone: "aqua" | "gold" | "ember" | "slate";
}) {
  return (
    <div className={`rounded-full border px-3 py-1.5 text-xs uppercase tracking-[0.18em] ${getToneChipClass(tone)}`}>
      {label}
    </div>
  );
}

function formatLabel(value: string) {
  return value
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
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
