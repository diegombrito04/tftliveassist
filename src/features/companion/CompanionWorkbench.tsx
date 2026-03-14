import {
  startTransition,
  useDeferredValue,
  useEffect,
  useState,
  type ReactNode
} from "react";
import { getCatalogGenerationDate, getModeById } from "../../core/catalog/tftCatalogQueries";
import {
  getRankedAugmentEntries,
  getRankedChampionEntries,
  getRankedDirectionEntries,
  getRankedItemEntries
} from "../../core/explorer/companionExplorer";
import { getResolvedCompStats } from "../../core/stats/resolvedCompStats";
import type { LiveStatusSnapshot } from "../../core/types/liveStatus";
import type { DecisionSnapshot, DirectionProfile, GameState, RecommendationViewModel } from "../../core/types/game";
import type { CompStatsSnapshot } from "../../core/types/stats";
import { QuickDecisionPanel } from "../recommendations/QuickDecisionPanel";
import { CompInspectorRail } from "./CompInspectorRail";
import { CompRowCard } from "./CompRowCard";
import { usePinnedComp } from "./usePinnedComp";

type WorkspaceSection = "in-game" | "comps" | "augments" | "items" | "units";
type TempoFilter = "all" | DirectionProfile["tempo"];
type BiasFilter = "all" | DirectionProfile["itemBias"];
type CompSort = "fit" | "carry" | "target-level" | "tempo" | "avg-place" | "top4";

const sections: Array<{ id: WorkspaceSection; label: string; hint: string }> = [
  { id: "in-game", label: "In Game", hint: "decision desk" },
  { id: "comps", label: "Comps", hint: "library + fit" },
  { id: "augments", label: "Augments", hint: "best synergy" },
  { id: "items", label: "Items", hint: "build tools" },
  { id: "units", label: "Units", hint: "champion board" }
];

const tempoOptions: Array<{ value: TempoFilter; label: string }> = [
  { value: "all", label: "All tempos" },
  { value: "fast-8", label: "Fast 8" },
  { value: "standard", label: "Standard" },
  { value: "reroll", label: "Reroll" },
  { value: "stabilize", label: "Stabilize" }
];

const biasOptions: Array<{ value: BiasFilter; label: string }> = [
  { value: "all", label: "All item pulls" },
  { value: "ap", label: "AP" },
  { value: "ad", label: "AD" },
  { value: "tank", label: "Tank" },
  { value: "flex", label: "Flex" }
];

const sortOptions: Array<{ value: CompSort; label: string }> = [
  { value: "fit", label: "Best fit" },
  { value: "avg-place", label: "Best avg" },
  { value: "top4", label: "Top 4" },
  { value: "carry", label: "Carry A-Z" },
  { value: "target-level", label: "Target level" },
  { value: "tempo", label: "Tempo" }
];

interface CompanionWorkbenchProps {
  surface: "desktop" | "overlay";
  recommendation: RecommendationViewModel;
  liveStatus: LiveStatusSnapshot;
  compStats: CompStatsSnapshot | null;
  gameState: GameState;
  snapshot: DecisionSnapshot;
  children?: ReactNode;
  onExitOverlay?: () => void;
}

export function CompanionWorkbench({
  surface,
  recommendation,
  liveStatus,
  compStats,
  gameState,
  snapshot,
  children,
  onExitOverlay
}: CompanionWorkbenchProps) {
  const compact = surface === "overlay";
  const [activeSection, setActiveSection] = useState<WorkspaceSection>(compact ? "in-game" : "comps");
  const [selectedCompId, setSelectedCompId] = useState(recommendation.hero.profile.id);
  const [searchQuery, setSearchQuery] = useState("");
  const [tempoFilter, setTempoFilter] = useState<TempoFilter>("all");
  const [biasFilter, setBiasFilter] = useState<BiasFilter>("all");
  const [sortMode, setSortMode] = useState<CompSort>("fit");
  const deferredSearch = useDeferredValue(searchQuery);
  const normalizedSearch = deferredSearch.trim().toLowerCase();
  const mode = getModeById(gameState.modeId);

  const compEntries = getRankedDirectionEntries(gameState.modeId, recommendation);
  const augmentEntries = getRankedAugmentEntries(gameState.modeId, recommendation);
  const itemEntries = getRankedItemEntries(gameState.modeId, recommendation);
  const championEntries = getRankedChampionEntries(gameState.modeId, recommendation);
  const { pinnedCompId, setPinnedCompId } = usePinnedComp(gameState.modeId, recommendation.hero.profile.id);

  const filteredComps = [...compEntries]
    .filter((entry) => {
      if (tempoFilter !== "all" && entry.profile.tempo !== tempoFilter) {
        return false;
      }

      if (biasFilter !== "all" && entry.profile.itemBias !== biasFilter) {
        return false;
      }

      if (!normalizedSearch) {
        return true;
      }

      const haystack = [
        entry.profile.name,
        entry.profile.coreCarry,
        entry.profile.frontlineAnchor ?? "",
        ...entry.profile.keyTraits,
        ...entry.profile.supportingUnits
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(normalizedSearch);
    })
    .sort((left, right) => {
      if (sortMode === "carry") {
        return left.profile.coreCarry.localeCompare(right.profile.coreCarry);
      }

      if (sortMode === "target-level") {
        return right.profile.targetLevel - left.profile.targetLevel;
      }

      if (sortMode === "avg-place") {
        return left.intel.projectedStats.avgPlacement - right.intel.projectedStats.avgPlacement;
      }

      if (sortMode === "top4") {
        return right.intel.projectedStats.top4Rate - left.intel.projectedStats.top4Rate;
      }

      if (sortMode === "tempo") {
        return left.profile.tempo.localeCompare(right.profile.tempo);
      }

      return right.score - left.score;
    });

  const selectedComp =
    filteredComps.find((entry) => entry.profile.id === selectedCompId) ??
    compEntries.find((entry) => entry.profile.id === selectedCompId) ??
    filteredComps[0] ??
    compEntries[0] ?? null;
  const pinnedComp =
    compEntries.find((entry) => entry.profile.id === pinnedCompId) ?? selectedComp ?? null;
  const maxCompScore = filteredComps[0]?.score ?? compEntries[0]?.score ?? 1;

  const libraryQueryMatch = (value: string) =>
    !normalizedSearch || value.toLowerCase().includes(normalizedSearch);

  const visibleAugments = augmentEntries
    .filter((entry) =>
      libraryQueryMatch(`${entry.entry.name} ${entry.entry.description} ${entry.tags.join(" ")}`)
    )
    .slice(0, compact ? 6 : 12);
  const visibleItems = itemEntries
    .filter((entry) =>
      libraryQueryMatch(`${entry.entry.name} ${entry.entry.description} ${entry.tags.join(" ")}`)
    )
    .slice(0, compact ? 6 : 12);
  const visibleUnits = championEntries
    .filter((entry) =>
      libraryQueryMatch(
        `${entry.champion.name} ${entry.champion.role ?? ""} ${entry.champion.traits.join(" ")} ${entry.tags.join(" ")}`
      )
    )
    .slice(0, compact ? 8 : 16);

  useEffect(() => {
    if (!selectedComp && compEntries[0]) {
      setSelectedCompId(compEntries[0].profile.id);
    }
  }, [selectedComp, compEntries]);

  const toolbarSubtitle = getToolbarSubtitle(activeSection, mode?.setDisplayName ?? recommendation.context.setDisplayName);
  const liveTraitSummary =
    snapshot.signals.boardTraitCounts.length > 0
      ? snapshot.signals.boardTraitCounts
          .slice(0, 2)
          .map((trait) => `${trait.name} ${trait.count}`)
          .join(" • ")
      : recommendation.context.modeName;
  const compBrowserTimestamp = compStats?.generatedAt ?? getCatalogGenerationDate();

  return (
    <section className="rounded-[2rem] border border-white/10 bg-black/20 p-4 shadow-panel backdrop-blur lg:p-5">
      <div className="grid gap-4 xl:grid-cols-[232px_minmax(0,1fr)]">
        <aside className="rounded-[1.6rem] border border-white/10 bg-black/25 p-4">
          <div className="rounded-[1.3rem] border border-aqua/20 bg-[linear-gradient(180deg,rgba(74,215,209,0.14),rgba(255,255,255,0.03))] p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/10 bg-[#10262f] text-sm font-semibold text-aqua">
                TL
              </div>
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-aqua">
                  {surface === "desktop" ? "Companion App" : "Overlay"}
                </div>
                <div className="mt-1 text-lg font-semibold text-white">TFT Live Suite</div>
              </div>
            </div>
            <div className="mt-4 rounded-2xl border border-white/10 bg-black/25 px-3 py-3">
              <div className="text-[10px] uppercase tracking-[0.22em] text-mist">Current queue</div>
              <div className="mt-2 text-sm font-semibold text-white">{mode?.name ?? recommendation.context.modeName}</div>
              <div className="mt-1 text-xs text-slate-300">{recommendation.context.setDisplayName}</div>
            </div>
          </div>

          <nav className="mt-4 space-y-2">
            {sections.map((section) => (
              <button
                key={section.id}
                type="button"
                onClick={() => {
                  startTransition(() => {
                    setActiveSection(section.id);
                  });
                }}
                className={`flex w-full items-center justify-between rounded-2xl border px-3 py-3 text-left transition ${
                  activeSection === section.id
                    ? "border-aqua/30 bg-aqua/10 text-white"
                    : "border-white/10 bg-white/5 text-slate-300 hover:border-white/20 hover:bg-white/10"
                }`}
              >
                <div>
                  <div className="text-sm font-semibold">{section.label}</div>
                  <div className="mt-1 text-[11px] uppercase tracking-[0.18em] text-mist">{section.hint}</div>
                </div>
                <div className={`h-2.5 w-2.5 rounded-full ${activeSection === section.id ? "bg-aqua" : "bg-white/20"}`} />
              </button>
            ))}
          </nav>

          <div className="mt-4 grid gap-3">
            <SidebarStat label="Confidence" value={`${recommendation.hero.confidence}%`} tone="aqua" />
            <SidebarStat label="Risk" value={formatLabel(recommendation.diagnostic.riskLevel)} tone="ember" />
            <SidebarStat label="Economy" value={formatLabel(recommendation.diagnostic.economyState)} tone="gold" />
          </div>

          {pinnedComp ? (
            <div className="mt-4 rounded-[1.35rem] border border-gold/20 bg-gold/10 p-4">
              <div className="text-[10px] uppercase tracking-[0.18em] text-gold">Pinned comp</div>
              <div className="mt-2 text-lg font-semibold text-white">{pinnedComp.profile.name}</div>
              <div className="mt-2 flex flex-wrap gap-2">
                <Tag label={pinnedComp.profile.coreCarry} tone="gold" compact />
                {pinnedComp.profile.keyTraits.slice(0, 2).map((trait) => (
                  <Tag key={trait} label={trait} tone="slate" compact />
                ))}
              </div>
            </div>
          ) : null}
        </aside>

        <div className="min-w-0 space-y-4">
          <header className="rounded-[1.6rem] border border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.04),rgba(255,255,255,0.02))] p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="text-[10px] uppercase tracking-[0.22em] text-aqua">
                  {sections.find((section) => section.id === activeSection)?.hint}
                </div>
                <h2 className="mt-2 text-3xl font-semibold text-white">{getSectionTitle(activeSection)}</h2>
                <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-300">{toolbarSubtitle}</p>
              </div>

              {activeSection === "comps" ? (
                <div className="grid min-w-[280px] gap-2 sm:grid-cols-3">
                  <HeaderPill label="Last updated" value={formatDateStamp(compBrowserTimestamp)} />
                  <HeaderPill label="Comps analyzed" value={`${compEntries.length}`} />
                  <HeaderPill
                    label="Stats source"
                    value={compStats ? (compStats.source === "riot-ladder-sample" ? "Ladder sample" : "Personal sample") : "Projected"}
                  />
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <HeaderPill label="Stage" value={`${gameState.stage}-${gameState.round}`} />
                  <HeaderPill label="Gold" value={`${gameState.gold}`} />
                  <HeaderPill label="HP" value={`${gameState.hp}`} />
                  {onExitOverlay ? (
                    <button
                      type="button"
                      onClick={onExitOverlay}
                      className="rounded-2xl border border-white/10 bg-black/25 px-4 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-slate-200"
                    >
                      Back to desktop
                    </button>
                  ) : null}
                </div>
              )}
            </div>

            {activeSection === "comps" ? (
              <div className="mt-4 rounded-[1.35rem] border border-white/10 bg-black/20 p-3">
                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[150px_160px_150px_150px_180px_180px_180px_minmax(0,1fr)]">
                  <FilterReadout label="Queue" value={mode?.name ?? recommendation.context.modeName} />
                  <FilterReadout label="Patch" value={mode?.setDisplayName ?? recommendation.context.setDisplayName} />
                  <FilterReadout
                    label="Timeframe"
                    value={compStats ? `${compStats.sampleMatches} matches` : "Projected"}
                  />
                  <FilterReadout
                    label="Rank"
                    value={compStats ? (compStats.source === "riot-ladder-sample" ? "Ladder" : "Personal") : "Catalog"}
                  />
                  <SelectField
                    label="Situation"
                    value={tempoFilter}
                    options={tempoOptions}
                    onChange={(value) => setTempoFilter(value as TempoFilter)}
                    compact
                  />
                  <SelectField
                    label="Item pull"
                    value={biasFilter}
                    options={biasOptions}
                    onChange={(value) => setBiasFilter(value as BiasFilter)}
                    compact
                  />
                  <SelectField
                    label="Sort"
                    value={sortMode}
                    options={sortOptions}
                    onChange={(value) => setSortMode(value as CompSort)}
                    compact
                  />
                  <SearchField
                    value={searchQuery}
                    onChange={(value) =>
                      startTransition(() => {
                        setSearchQuery(value);
                      })
                    }
                    placeholder={getSearchPlaceholder(activeSection)}
                    compact
                  />
                </div>
              </div>
            ) : (
              <div className="mt-4 grid gap-3 xl:grid-cols-[minmax(0,1fr)_180px]">
                <SearchField
                  value={searchQuery}
                  onChange={(value) =>
                    startTransition(() => {
                      setSearchQuery(value);
                    })
                  }
                  placeholder={getSearchPlaceholder(activeSection)}
                />
                <InfoPill
                  label="Pinned"
                  value={pinnedComp ? pinnedComp.profile.name : recommendation.hero.profile.name}
                />
              </div>
            )}
          </header>

          {activeSection === "in-game" ? (
            <div className="space-y-4">
              <QuickDecisionPanel
                recommendation={recommendation}
                snapshot={snapshot}
                liveStatus={liveStatus}
                variant="full"
              />

              <div className={`grid gap-4 ${compact ? "xl:grid-cols-1" : "xl:grid-cols-[1fr_0.92fr]"}`}>
                <WorkbenchCard
                  eyebrow="Pinned line"
                  title={pinnedComp ? pinnedComp.profile.name : "No pinned comp yet"}
                  description={
                    pinnedComp
                      ? "Keep one anchor comp visible here while the decision block adapts to the current state of the game."
                      : "Pin a line from the comps page and keep it within reach during the match."
                  }
                >
                  {pinnedComp ? (
                    <div className="mt-4 grid gap-4 xl:grid-cols-2">
                      <ListMatrix
                        label="Core shell"
                        items={[pinnedComp.profile.coreCarry, pinnedComp.profile.frontlineAnchor ?? "Flexible frontline"]}
                      />
                      <ListMatrix label="Support package" items={pinnedComp.profile.supportingUnits.slice(0, 4)} />
                    </div>
                  ) : null}
                </WorkbenchCard>

                <WorkbenchCard
                  eyebrow="Live status"
                  title={liveStatus.state === "in-game" ? "Match detected" : "Waiting for live match"}
                  description="Bridge state, queue context and trait summary stay visible here without competing with the main decision block."
                >
                  <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    <Metric
                      label="Queue"
                      value={liveStatus.activeGame?.queueId ? `${liveStatus.activeGame.queueId}` : recommendation.context.modeName}
                    />
                    <Metric label="Bridge" value={liveStatus.state === "in-game" ? "Online" : "Standby"} tone="aqua" />
                    <Metric label="Traits" value={liveTraitSummary} />
                  </div>
                </WorkbenchCard>
              </div>

              {children ? (
                <WorkbenchCard
                  eyebrow="Sandbox"
                  title="Manual state and detailed recommendation tools"
                  description="Dev-facing controls stay available, but no longer define the main product surface."
                >
                  <div className="mt-4">{children}</div>
                </WorkbenchCard>
              ) : null}
            </div>
          ) : null}

          {activeSection === "comps" ? (
            <div className={`grid gap-4 ${compact ? "xl:grid-cols-1" : "xl:grid-cols-[minmax(0,1fr)_420px]"}`}>
              <div className="space-y-4">
                <div className="space-y-3">
                  {filteredComps.length > 0 ? (
                    filteredComps.map((entry) => (
                      <CompRowCard
                        key={entry.profile.id}
                        modeId={gameState.modeId}
                        entry={entry}
                        resolvedStats={getResolvedCompStats(entry, compStats)}
                        fitPercent={Math.max(32, Math.round((entry.score / maxCompScore) * 100))}
                        selected={selectedComp?.profile.id === entry.profile.id}
                        pinned={pinnedComp?.profile.id === entry.profile.id}
                        onInspect={() => setSelectedCompId(entry.profile.id)}
                        onPin={() =>
                          setPinnedCompId(
                            pinnedComp?.profile.id === entry.profile.id ? null : entry.profile.id
                          )
                        }
                      />
                    ))
                  ) : (
                    <EmptyState
                      title="No comps matched the current filters"
                      text="Try clearing the search or widening the tempo and item filters."
                    />
                  )}
                </div>
              </div>

              {selectedComp ? (
                <CompInspectorRail
                  modeId={gameState.modeId}
                  entry={selectedComp}
                  statsSnapshot={compStats}
                  pinned={pinnedComp?.profile.id === selectedComp.profile.id}
                  onPin={() =>
                    setPinnedCompId(
                      pinnedComp?.profile.id === selectedComp.profile.id ? null : selectedComp.profile.id
                    )
                  }
                />
              ) : null}
            </div>
          ) : null}

          {activeSection === "augments" ? (
            <LibraryGrid
              compact={compact}
              title="Augment explorer"
              subtitle="Browse augments through the current live line fit instead of a flat alphabetical dump."
              entries={visibleAugments.map((entry) => ({
                key: entry.entry.apiName,
                title: entry.entry.name,
                description: entry.entry.description,
                metadata: [entry.entry.kind, ...entry.tags]
              }))}
            />
          ) : null}

          {activeSection === "items" ? (
            <div className="space-y-4">
              <WorkbenchCard
                eyebrow="Live inventory"
                title="Current board item context"
                description="The live assistant will eventually compare this block against the library below in real time."
              >
                <div className="mt-4 grid gap-4 xl:grid-cols-3">
                  <ListMatrix label="Components" items={gameState.itemComponents} />
                  <ListMatrix label="Completed" items={gameState.completedItems} />
                  <ListMatrix label="Augments" items={gameState.augments} />
                </div>
              </WorkbenchCard>

              <LibraryGrid
                compact={compact}
                title="Item explorer"
                subtitle="Item cards ranked by fit with the current live recommendation."
                entries={visibleItems.map((entry) => ({
                  key: entry.entry.apiName,
                  title: entry.entry.name,
                  description: entry.entry.description,
                  metadata: [entry.entry.kind, ...entry.tags]
                }))}
              />
            </div>
          ) : null}

          {activeSection === "units" ? (
            <LibraryGrid
              compact={compact}
              title="Champion explorer"
              subtitle="Champion cards with role, traits and relation to the current line."
              entries={visibleUnits.map((entry) => ({
                key: entry.champion.apiName,
                title: entry.champion.name,
                description:
                  entry.champion.ability?.description ||
                  `${entry.champion.role ?? "Flex role"} • ${entry.champion.traits.join(" / ")}`,
                metadata: [...entry.tags, ...entry.champion.traits.slice(0, compact ? 2 : 4)]
              }))}
            />
          ) : null}
        </div>
      </div>
    </section>
  );
}

function WorkbenchCard({
  eyebrow,
  title,
  description,
  children
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className="rounded-[1.6rem] border border-white/10 bg-black/25 p-5">
      <div className="text-[10px] uppercase tracking-[0.22em] text-aqua">{eyebrow}</div>
      <h3 className="mt-2 text-2xl font-semibold text-white">{title}</h3>
      <p className="mt-3 text-sm leading-6 text-slate-300">{description}</p>
      {children}
    </div>
  );
}

function SearchField({
  value,
  onChange,
  placeholder,
  compact = false
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  compact?: boolean;
}) {
  return (
    <label className={`block rounded-2xl border border-white/10 bg-black/25 ${compact ? "px-3 py-2.5" : "px-4 py-3"}`}>
      <div className="text-[10px] uppercase tracking-[0.18em] text-mist">Search</div>
      <input
        className="mt-2 w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
      />
    </label>
  );
}

function SelectField({
  label,
  value,
  options,
  onChange,
  compact = false
}: {
  label: string;
  value: string;
  options: Array<{ value: string; label: string }>;
  onChange: (value: string) => void;
  compact?: boolean;
}) {
  return (
    <label className={`block rounded-2xl border border-white/10 bg-black/25 ${compact ? "px-3 py-2.5" : "px-4 py-3"}`}>
      <div className="text-[10px] uppercase tracking-[0.18em] text-mist">{label}</div>
      <select
        className="mt-2 w-full bg-transparent text-sm text-white outline-none"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value} className="bg-[#111820]">
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function FilterReadout({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-black/25 px-3 py-2.5">
      <div className="text-[10px] uppercase tracking-[0.18em] text-mist">{label}</div>
      <div className="mt-2 truncate text-sm font-semibold text-white">{value}</div>
    </div>
  );
}

function InfoPill({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-black/25 px-4 py-3">
      <div className="text-[10px] uppercase tracking-[0.18em] text-mist">{label}</div>
      <div className="mt-2 text-sm font-semibold text-white">{value}</div>
    </div>
  );
}

function LibraryGrid({
  compact,
  title,
  subtitle,
  entries
}: {
  compact: boolean;
  title: string;
  subtitle: string;
  entries: Array<{
    key: string;
    title: string;
    description: string;
    metadata: string[];
  }>;
}) {
  return (
    <div className="rounded-[1.6rem] border border-white/10 bg-black/25 p-5">
      <div className="text-[10px] uppercase tracking-[0.22em] text-aqua">{title}</div>
      <p className="mt-2 text-sm text-slate-300">{subtitle}</p>

      <div className={`mt-4 grid gap-4 ${compact ? "xl:grid-cols-2" : "xl:grid-cols-3"}`}>
        {entries.length > 0 ? (
          entries.map((entry) => (
            <div key={entry.key} className="rounded-[1.35rem] border border-white/10 bg-white/5 p-4">
              <div className="text-lg font-semibold text-white">{entry.title}</div>
              <p className="mt-2 line-clamp-4 text-sm leading-6 text-slate-300">{entry.description}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {entry.metadata.slice(0, compact ? 3 : 5).map((tag) => (
                  <Tag key={tag} label={tag} tone="slate" compact />
                ))}
              </div>
            </div>
          ))
        ) : (
          <EmptyState title="Nothing matched the current search" text="Try a broader search term." />
        )}
      </div>
    </div>
  );
}

function ListMatrix({ label, items }: { label: string; items: string[] }) {
  return (
    <div className="rounded-[1.35rem] border border-white/10 bg-white/5 p-4">
      <div className="text-[10px] uppercase tracking-[0.22em] text-mist">{label}</div>
      <div className="mt-3 flex flex-wrap gap-2">
        {(items.length > 0 ? items : ["No entries yet"]).map((item) => (
          <Tag key={item} label={item} tone="slate" />
        ))}
      </div>
    </div>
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

function SidebarStat({
  label,
  value,
  tone
}: {
  label: string;
  value: string;
  tone: "aqua" | "gold" | "ember";
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 px-3 py-3">
      <div className={`text-[10px] uppercase tracking-[0.22em] ${getToneTextClass(tone)}`}>{label}</div>
      <div className="mt-2 text-lg font-semibold text-white">{value}</div>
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
    <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
      <div className="text-[10px] uppercase tracking-[0.18em] text-mist">{label}</div>
      <div className={`mt-2 text-lg font-semibold ${getToneTextClass(tone)}`}>{value}</div>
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

function EmptyState({ title, text }: { title: string; text: string }) {
  return (
    <div className="rounded-[1.35rem] border border-dashed border-white/12 bg-black/20 p-6 text-center">
      <div className="text-lg font-semibold text-white">{title}</div>
      <p className="mt-2 text-sm leading-6 text-slate-300">{text}</p>
    </div>
  );
}

function getSectionTitle(section: WorkspaceSection) {
  if (section === "in-game") {
    return "Live Decision Desk";
  }

  if (section === "comps") {
    return "Comp Library";
  }

  if (section === "augments") {
    return "Augment Explorer";
  }

  if (section === "items") {
    return "Item Explorer";
  }

  return "Champion Explorer";
}

function getToolbarSubtitle(section: WorkspaceSection, setLabel: string) {
  if (section === "comps") {
    return `Structured like a premium comps hub: filters, row cards and persistent inspector for ${setLabel}.`;
  }

  if (section === "in-game") {
    return "Contextual recommendations, pinned lines and immediate actions designed for quick reading mid-game.";
  }

  if (section === "augments") {
    return "Augs are ranked against the live recommendation so the page already thinks like a future decision assistant.";
  }

  if (section === "items") {
    return "Items are split between your live inventory and the broader set toolkit for better decision flow.";
  }

  return "Units are organized as a practical roster explorer instead of a raw data dump.";
}

function formatDateStamp(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unknown";
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit"
  }).format(date);
}

function getSearchPlaceholder(section: WorkspaceSection) {
  if (section === "comps") {
    return "Search comps, carries, traits or support units";
  }

  if (section === "augments") {
    return "Search augments by name or text";
  }

  if (section === "items") {
    return "Search items, components or emblems";
  }

  if (section === "units") {
    return "Search champions, roles or traits";
  }

  return "Search the live workspace";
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

  return "text-mist";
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
