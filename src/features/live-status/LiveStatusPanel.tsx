import { getModeById } from "../../core/catalog/tftCatalogQueries";
import { formatRiotId } from "../../core/riot/routing";
import type { LiveStatusSnapshot } from "../../core/types/liveStatus";

interface LiveStatusPanelProps {
  snapshot: LiveStatusSnapshot;
  onRefresh: () => void;
}

export function LiveStatusPanel({ snapshot, onRefresh }: LiveStatusPanelProps) {
  const detectedMode = snapshot.activeGame?.detectedModeId
    ? getModeById(snapshot.activeGame.detectedModeId)
    : null;

  return (
    <section className="rounded-3xl border border-white/10 bg-white/5 p-5 shadow-panel backdrop-blur">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-gold">Live Match Status</p>
          <h2 className="mt-2 text-2xl font-semibold text-white">Riot bridge and active-game lookup</h2>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className="rounded-2xl border border-white/10 bg-black/20 px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-slate-200 transition hover:border-aqua/30 hover:text-white"
        >
          Refresh
        </button>
      </div>

      <div className="mt-5 grid gap-4 xl:grid-cols-[0.95fr_1.05fr]">
        <div className="rounded-3xl border border-white/10 bg-black/20 p-4">
          <div className="text-xs font-semibold uppercase tracking-[0.18em] text-mist">Connection check</div>
          <div className="mt-3 text-lg font-semibold text-white">
            {snapshot.connection
              ? formatRiotId(snapshot.connection.gameName, snapshot.connection.tagLine)
              : "No Riot profile connected"}
          </div>
          <div className="mt-2 text-sm leading-6 text-slate-300">
            Bridge URL: <span className="font-mono text-xs text-slate-200">{snapshot.bridgeUrl}</span>
          </div>
          <div className="mt-4">
            <StatusBadge state={snapshot.state} />
          </div>
          {snapshot.error ? (
            <div className="mt-4 rounded-2xl border border-ember/25 bg-ember/10 px-4 py-3 text-sm text-slate-200">
              {snapshot.error}
            </div>
          ) : null}
        </div>

        <div className="rounded-3xl border border-white/10 bg-black/20 p-4">
          <div className="text-xs font-semibold uppercase tracking-[0.18em] text-mist">Current game snapshot</div>
          {snapshot.activeGame ? (
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <Metric label="Game ID" value={snapshot.activeGame.gameId ?? "Unknown"} />
              <Metric label="Queue ID" value={snapshot.activeGame.queueId ? String(snapshot.activeGame.queueId) : "Unknown"} />
              <Metric
                label="Detected mode"
                value={detectedMode ? `${detectedMode.name}` : "Unmapped queue"}
              />
              <Metric
                label="Participants"
                value={String(snapshot.activeGame.participantCount)}
              />
            </div>
          ) : (
            <div className="mt-4 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm leading-6 text-slate-300">
              No live TFT match detected yet. If the bridge is running and your profile is correct, this panel will
              switch to `in-game` automatically when Riot reports an active TFT match for your PUUID.
            </div>
          )}

          {snapshot.checkedAt ? (
            <div className="mt-4 text-xs uppercase tracking-[0.18em] text-mist">
              Last checked {formatDateTime(snapshot.checkedAt)}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function StatusBadge({ state }: { state: LiveStatusSnapshot["state"] }) {
  const tone =
    state === "in-game"
      ? "border-aqua/30 bg-aqua/10 text-aqua"
      : state === "loading"
        ? "border-gold/30 bg-gold/10 text-gold"
        : state === "not-in-game"
          ? "border-white/10 bg-white/5 text-mist"
          : "border-ember/30 bg-ember/10 text-ember";

  const label =
    state === "in-game"
      ? "In live TFT match"
      : state === "loading"
        ? "Checking Riot bridge"
        : state === "not-in-game"
          ? "No active TFT match"
          : state === "bridge-unavailable"
            ? "Bridge unavailable"
            : state === "error"
              ? "Lookup error"
              : "Idle";

  return <div className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] ${tone}`}>{label}</div>;
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
      <div className="text-[10px] uppercase tracking-[0.18em] text-mist">{label}</div>
      <div className="mt-2 text-sm font-semibold text-white">{value}</div>
    </div>
  );
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit"
  }).format(new Date(value));
}
