import { formatRiotId, getPlatformHost, getRegionalHost } from "../../core/riot/routing";
import type { RiotProfileConnection } from "../../core/types/riot";

interface RiotConnectionPanelProps {
  connection: RiotProfileConnection;
  onDisconnect: () => void;
}

export function RiotConnectionPanel({ connection, onDisconnect }: RiotConnectionPanelProps) {
  return (
    <section className="rounded-3xl border border-white/10 bg-white/5 p-5 shadow-panel backdrop-blur">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-aqua">Riot Connection</p>
          <h2 className="mt-2 text-2xl font-semibold text-white">
            {formatRiotId(connection.gameName, connection.tagLine)}
          </h2>
          <p className="mt-2 text-sm text-slate-300">
            Private-alpha connection mode is active. This profile context is stored locally on this machine.
          </p>
        </div>

        <button
          type="button"
          onClick={onDisconnect}
          className="rounded-2xl border border-ember/30 bg-ember/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-ember transition hover:bg-ember/15"
        >
          Disconnect
        </button>
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-4">
        <ConnectionStat label="Platform" value={connection.platform} />
        <ConnectionStat label="Regional route" value={connection.regionalRouting} />
        <ConnectionStat label="Platform host" value={getPlatformHost(connection.platform)} />
        <ConnectionStat label="Regional host" value={getRegionalHost(connection.regionalRouting)} />
      </div>

      <div className="mt-5 rounded-2xl border border-gold/20 bg-gold/10 px-4 py-3 text-sm leading-6 text-slate-200">
        Full Riot login via RSO is intentionally deferred. Riot's official docs currently restrict RSO access to
        production-approved apps and production keys.
      </div>
    </section>
  );
}

function ConnectionStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-black/20 px-4 py-3">
      <div className="text-[10px] uppercase tracking-[0.18em] text-mist">{label}</div>
      <div className="mt-2 text-sm font-semibold text-white">{value}</div>
    </div>
  );
}
