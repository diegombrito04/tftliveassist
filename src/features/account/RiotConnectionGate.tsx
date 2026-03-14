import { useMemo, useState } from "react";
import {
  formatRiotId,
  getPlatformHost,
  getRegionalHost,
  getRegionalRouting,
  platformOptions
} from "../../core/riot/routing";
import type { RiotPlatform, RiotProfileConnection } from "../../core/types/riot";

const inputClassName =
  "w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-aqua/70 focus:bg-white/10";

interface RiotConnectionGateProps {
  connection: RiotProfileConnection;
  onConnect: (input: { gameName: string; tagLine: string; platform: RiotPlatform }) => void;
}

export function RiotConnectionGate({ connection, onConnect }: RiotConnectionGateProps) {
  const [gameName, setGameName] = useState(connection.gameName);
  const [tagLine, setTagLine] = useState(connection.tagLine);
  const [platform, setPlatform] = useState<RiotPlatform>(connection.platform);

  const regionalRouting = useMemo(() => getRegionalRouting(platform), [platform]);
  const isReady = gameName.trim().length > 0 && tagLine.trim().length > 0;

  return (
    <main className="min-h-screen px-4 py-6 sm:px-6 lg:px-10">
      <div className="mx-auto grid max-w-[1200px] gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <section className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-black/25 p-6 shadow-panel backdrop-blur lg:p-8">
          <div className="absolute inset-y-0 right-0 hidden w-1/2 bg-[radial-gradient(circle_at_center,rgba(74,215,209,0.18),transparent_60%)] lg:block" />
          <div className="relative">
            <div className="flex flex-wrap items-center gap-3">
              <span className="rounded-full border border-aqua/25 bg-aqua/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.24em] text-aqua">
                Riot connection required
              </span>
              <span className="rounded-full border border-gold/25 bg-gold/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.24em] text-gold">
                Private alpha
              </span>
            </div>

            <h1 className="mt-5 max-w-3xl text-4xl font-semibold tracking-tight text-white sm:text-5xl">
              Connect your Riot profile before opening the assistant.
            </h1>

            <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-300 sm:text-base">
              For this private stage, the app stores your Riot ID and routing locally on this machine. Full Riot
              login with RSO will come later, once the product is ready for a production application flow.
            </p>

            <div className="mt-8 grid gap-4 md:grid-cols-2">
              <InfoCard
                label="Access mode"
                value="Local Riot profile link"
                detail="Good for private use without shipping a public OAuth flow yet."
              />
              <InfoCard
                label="Future upgrade"
                value="Riot RSO"
                detail="Needed later for a public login flow after Riot production approval."
              />
            </div>
          </div>
        </section>

        <section className="rounded-[2rem] border border-white/10 bg-white/5 p-6 shadow-panel backdrop-blur lg:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-aqua">Connect profile</p>
          <h2 className="mt-2 text-2xl font-semibold text-white">Riot account bootstrap</h2>
          <p className="mt-3 text-sm leading-6 text-slate-300">
            This creates the local account context we will use to resolve live status later.
          </p>

          <div className="mt-6 space-y-4">
            <label className="block">
              <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.2em] text-mist">Game name</span>
              <input className={inputClassName} value={gameName} onChange={(event) => setGameName(event.target.value)} />
            </label>

            <label className="block">
              <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.2em] text-mist">Tag line</span>
              <input className={inputClassName} value={tagLine} onChange={(event) => setTagLine(event.target.value)} />
            </label>

            <label className="block">
              <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.2em] text-mist">Platform</span>
              <select
                className={inputClassName}
                value={platform}
                onChange={(event) => setPlatform(event.target.value as RiotPlatform)}
              >
                {platformOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label} ({option.value})
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="mt-6 rounded-3xl border border-white/10 bg-black/20 p-4">
            <div className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">Connection preview</div>
            <div className="mt-3 text-lg font-semibold text-white">
              {formatRiotId(gameName.trim(), tagLine.trim()) || "YourRiotID#TAG"}
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <MiniStat label="Platform host" value={getPlatformHost(platform)} />
              <MiniStat label="Regional host" value={getRegionalHost(regionalRouting)} />
            </div>
          </div>

          <button
            type="button"
            disabled={!isReady}
            onClick={() =>
              onConnect({
                gameName,
                tagLine,
                platform
              })
            }
            className="mt-6 w-full rounded-2xl border border-aqua/40 bg-aqua/15 px-4 py-3 text-sm font-semibold uppercase tracking-[0.2em] text-aqua transition hover:bg-aqua/20 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Connect Riot profile
          </button>

          <p className="mt-4 text-xs leading-6 text-mist">
            This is not full Riot OAuth yet. It is a local private-alpha connection step so the app can carry your
            Riot identity and routing cleanly until we wire the real account resolution flow.
          </p>
        </section>
      </div>
    </main>
  );
}

function InfoCard({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <div className="rounded-3xl border border-white/10 bg-white/5 p-5">
      <div className="text-xs font-semibold uppercase tracking-[0.2em] text-mist">{label}</div>
      <div className="mt-2 text-lg font-semibold text-white">{value}</div>
      <p className="mt-3 text-sm leading-6 text-slate-300">{detail}</p>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
      <div className="text-[10px] uppercase tracking-[0.18em] text-mist">{label}</div>
      <div className="mt-2 text-sm font-semibold text-white">{value}</div>
    </div>
  );
}
