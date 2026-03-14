import { featuredSetSummaries, tftCatalogSummary } from "../../core/data/tftCatalogSummary";

const cardClassName =
  "rounded-3xl border border-white/10 bg-white/5 p-5 shadow-panel backdrop-blur";

export function CatalogSnapshotPanel() {
  return (
    <section className={cardClassName}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-aqua">Data Snapshot</p>
          <h2 className="mt-2 text-2xl font-semibold text-white">Current TFT catalog foundation</h2>
        </div>
        <div className="rounded-full border border-white/10 bg-black/20 px-4 py-2 text-xs uppercase tracking-[0.22em] text-mist">
          {tftCatalogSummary.generatedAt ? `Generated ${formatDate(tftCatalogSummary.generatedAt)}` : "Run data refresh"}
        </div>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-3">
          <div className="text-xs font-semibold uppercase tracking-[0.24em] text-gold">Live public modes</div>
          <div className="grid gap-3 md:grid-cols-2">
            {tftCatalogSummary.liveModes.map((mode) => (
              <div key={mode.id} className="rounded-2xl border border-white/10 bg-black/20 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-white">{mode.name}</div>
                    <div className="mt-1 text-xs uppercase tracking-[0.2em] text-mist">{mode.setDisplayName}</div>
                  </div>
                  <div className="rounded-full border border-aqua/20 bg-aqua/10 px-2.5 py-1 text-[10px] uppercase tracking-[0.18em] text-aqua">
                    {mode.variantKind}
                  </div>
                </div>
                <p className="mt-3 text-sm leading-6 text-slate-300">{mode.description}</p>
                {mode.availability ? (
                  <div className="mt-3 text-xs uppercase tracking-[0.18em] text-gold">
                    {mode.availability.startsAt} to {mode.availability.endsAt}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <div className="text-xs font-semibold uppercase tracking-[0.24em] text-ember">Featured set variants</div>
          <div className="space-y-3">
            {featuredSetSummaries.map((setSummary) => (
              <div key={setSummary.mutator} className="rounded-2xl border border-white/10 bg-black/20 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-white">{setSummary.displayName}</div>
                    <div className="mt-1 text-xs uppercase tracking-[0.2em] text-mist">{setSummary.mutator}</div>
                  </div>
                  <div className="rounded-full border border-gold/20 bg-gold/10 px-2.5 py-1 text-[10px] uppercase tracking-[0.18em] text-gold">
                    {setSummary.status}
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3 text-sm text-slate-300">
                  <Metric label="Champions" value={setSummary.counts.champions} />
                  <Metric label="Traits" value={setSummary.counts.traits} />
                  <Metric label="Augments" value={setSummary.counts.augments} />
                  <Metric label="Gameplay items" value={setSummary.counts.gameplayItems} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 px-3 py-2">
      <div className="text-[10px] uppercase tracking-[0.18em] text-mist">{label}</div>
      <div className="mt-1 text-lg font-semibold text-white">{value}</div>
    </div>
  );
}

function formatDate(value: string) {
  if (!value) {
    return "";
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric"
  }).format(new Date(value));
}
