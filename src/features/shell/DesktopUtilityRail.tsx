import type { ReactNode } from "react";
import { formatRiotId } from "../../core/riot/routing";
import type { LiveStatusSnapshot } from "../../core/types/liveStatus";
import type { RecommendationViewModel } from "../../core/types/game";
import type { RiotProfileConnection } from "../../core/types/riot";
import type { CompStatsSnapshot } from "../../core/types/stats";
import type { DisplayPreferences } from "../display/useDisplayPreferences";

interface DesktopUtilityRailProps {
  connection: RiotProfileConnection;
  liveStatus: LiveStatusSnapshot;
  recommendation: RecommendationViewModel;
  preferences: DisplayPreferences;
  nativeOverlayAvailable: boolean;
  nativeOverlayVisible: boolean;
  compStats: CompStatsSnapshot | null;
  compStatsState: "idle" | "loading" | "ready" | "error";
  compStatsError: string | null;
  onDisconnect: () => void;
  onRefreshCompStats: () => Promise<void>;
  onShowNativeOverlay: () => void;
  onHideNativeOverlay: () => void;
  onChangePreferences: (patch: Partial<DisplayPreferences>) => void;
}

export function DesktopUtilityRail({
  connection,
  liveStatus,
  recommendation,
  preferences,
  nativeOverlayAvailable,
  nativeOverlayVisible,
  compStats,
  compStatsState,
  compStatsError,
  onDisconnect,
  onRefreshCompStats,
  onShowNativeOverlay,
  onHideNativeOverlay,
  onChangePreferences
}: DesktopUtilityRailProps) {
  const overlayArmed = preferences.overlayEnabled && liveStatus.state === "in-game";

  return (
    <div className="space-y-4">
      <UtilityCard eyebrow="Profile" title={formatRiotId(connection.gameName, connection.tagLine)}>
        <div className="grid gap-2 sm:grid-cols-2">
          <UtilityMetric label="Platform" value={connection.platform} />
          <UtilityMetric label="Route" value={connection.regionalRouting} />
        </div>
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={onDisconnect}
            className="rounded-2xl border border-ember/25 bg-ember/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-ember transition hover:bg-ember/15"
          >
            Disconnect
          </button>
        </div>
      </UtilityCard>

      <UtilityCard eyebrow="Assistant Pulse" title={recommendation.nextAction.label}>
        <p className="text-sm leading-6 text-slate-300">{recommendation.nextAction.detail}</p>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <UtilityMetric label="Confidence" value={`${recommendation.hero.confidence}%`} tone="aqua" />
          <UtilityMetric
            label="Bridge"
            value={liveStatus.state === "in-game" ? "In Game" : liveStatus.state === "loading" ? "Checking" : "Standby"}
            tone={liveStatus.state === "in-game" ? "aqua" : liveStatus.state === "loading" ? "gold" : "slate"}
          />
          <UtilityMetric label="Board" value={`${recommendation.diagnostic.boardStrength}`} />
          <UtilityMetric label="Risk" value={formatLabel(recommendation.diagnostic.riskLevel)} tone="ember" />
        </div>
        {liveStatus.error ? (
          <div className="mt-4 rounded-2xl border border-ember/25 bg-ember/10 px-4 py-3 text-sm text-slate-200">
            {liveStatus.error}
          </div>
        ) : null}
      </UtilityCard>

      <UtilityCard eyebrow="Comp Stats" title={getStatsTitle(compStatsState, compStats)}>
        <div className="grid gap-2 sm:grid-cols-2">
          <UtilityMetric
            label="Source"
            value={
              compStats
                ? compStats.source === "riot-ladder-sample"
                  ? "Riot ladder"
                  : "Riot personal"
                : "Projected only"
            }
            tone={compStats ? "aqua" : "gold"}
          />
          <UtilityMetric label="Matches" value={compStats ? `${compStats.sampleMatches}` : "--"} />
          <UtilityMetric label="Players" value={compStats ? `${compStats.samplePlayers}` : "--"} />
          <UtilityMetric
            label="Updated"
            value={compStats ? formatUpdatedAt(compStats.generatedAt) : "Not loaded"}
            tone="gold"
          />
        </div>
        {compStatsError ? (
          <div className="mt-4 rounded-2xl border border-ember/25 bg-ember/10 px-4 py-3 text-sm text-slate-200">
            {compStatsError}
          </div>
        ) : null}
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={() => void onRefreshCompStats()}
            className="rounded-2xl border border-aqua/25 bg-aqua/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-aqua transition hover:bg-aqua/15"
          >
            {compStatsState === "loading" ? "Refreshing..." : "Refresh stats"}
          </button>
        </div>
      </UtilityCard>

      <UtilityCard
        eyebrow="Overlay"
        title={nativeOverlayAvailable ? "Native window controls" : "Browser preview controls"}
      >
        <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
          <div className="text-xs font-semibold uppercase tracking-[0.18em] text-mist">Status</div>
          <div className="mt-2 text-sm font-semibold text-white">
            {nativeOverlayVisible
              ? "Overlay visible"
              : overlayArmed
                ? "Overlay armed for match"
                : "Overlay idle"}
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
          <div>
            <div className="text-sm font-semibold text-white">Enable in-match overlay</div>
            <div className="mt-1 text-xs text-slate-300">Auto-open during live TFT games.</div>
          </div>
          <button
            type="button"
            onClick={() => onChangePreferences({ overlayEnabled: !preferences.overlayEnabled })}
            className={`rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] ${
              preferences.overlayEnabled
                ? "border border-aqua/30 bg-aqua/10 text-aqua"
                : "border border-white/10 bg-white/5 text-mist"
            }`}
          >
            {preferences.overlayEnabled ? "Enabled" : "Disabled"}
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onShowNativeOverlay}
            className="rounded-2xl border border-aqua/25 bg-aqua/10 px-4 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-aqua transition hover:bg-aqua/15"
          >
            {nativeOverlayAvailable ? "Preview Overlay" : "Open Preview"}
          </button>
          <button
            type="button"
            onClick={onHideNativeOverlay}
            className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-slate-200 transition hover:border-white/20"
          >
            Hide
          </button>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <RangeField
            label="Opacity"
            value={preferences.overlayOpacity}
            suffix="%"
            min={55}
            max={100}
            onChange={(value) => onChangePreferences({ overlayOpacity: value })}
          />
          <RangeField
            label="Scale"
            value={preferences.overlayScale}
            suffix="%"
            min={80}
            max={120}
            onChange={(value) => onChangePreferences({ overlayScale: value })}
          />
        </div>
      </UtilityCard>
    </div>
  );
}

function UtilityCard({
  eyebrow,
  title,
  children
}: {
  eyebrow: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-[1.6rem] border border-white/10 bg-black/25 p-5 shadow-panel backdrop-blur">
      <div className="text-[10px] uppercase tracking-[0.22em] text-aqua">{eyebrow}</div>
      <h2 className="mt-2 text-xl font-semibold text-white">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function UtilityMetric({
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
      <div className={`mt-2 text-sm font-semibold ${getToneTextClass(tone)}`}>{value}</div>
    </div>
  );
}

function RangeField({
  label,
  value,
  suffix,
  min,
  max,
  onChange
}: {
  label: string;
  value: number;
  suffix: string;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="block rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
      <div className="flex items-center justify-between gap-3">
        <span className="text-[10px] uppercase tracking-[0.18em] text-mist">{label}</span>
        <span className="text-sm font-semibold text-white">
          {value}
          {suffix}
        </span>
      </div>
      <input
        className="mt-3 w-full"
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  );
}

function formatLabel(value: string) {
  return value
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function getStatsTitle(
  state: "idle" | "loading" | "ready" | "error",
  snapshot: CompStatsSnapshot | null
) {
  if (state === "loading") {
    return "Syncing Riot sample";
  }

  if (state === "error") {
    return "Stats sync needs attention";
  }

  if (snapshot) {
    return "Live comp benchmark";
  }

  return "Projected fallback active";
}

function formatUpdatedAt(value: string) {
  try {
    return new Date(value).toLocaleString();
  } catch {
    return value;
  }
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
