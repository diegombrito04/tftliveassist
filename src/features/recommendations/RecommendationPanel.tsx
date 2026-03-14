import type { RecommendationViewModel } from "../../core/types/game";

interface RecommendationPanelProps {
  recommendation: RecommendationViewModel;
}

const cardClassName =
  "rounded-3xl border border-white/10 bg-white/5 p-5 shadow-panel backdrop-blur";

const listClassName = "space-y-2 text-sm text-slate-200";

export function RecommendationPanel({ recommendation }: RecommendationPanelProps) {
  const { context, hero, alternatives, immediatePlan, nextAction, contextHighlights, diagnostic } =
    recommendation;

  return (
    <div className="space-y-4">
      <section className={`${cardClassName} relative overflow-hidden`}>
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-aqua via-gold to-ember" />
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-aqua">Recommended Direction</p>
            <h2 className="mt-2 text-3xl font-semibold text-white">{hero.profile.name}</h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-slate-300">{hero.profile.summary}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <TagChip label={`Mode: ${context.modeName}`} />
              <TagChip label={`Set: ${context.setDisplayName}`} />
              <TagChip label={`Carry: ${hero.profile.coreCarry}`} />
              {hero.profile.frontlineAnchor ? <TagChip label={`Frontline: ${hero.profile.frontlineAnchor}`} /> : null}
            </div>
          </div>
          <div className="min-w-28 rounded-3xl border border-aqua/25 bg-aqua/10 px-4 py-3 text-center">
            <div className="text-xs uppercase tracking-[0.24em] text-aqua">Confidence</div>
            <div className="mt-2 text-3xl font-semibold text-white">{hero.confidence}%</div>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          {hero.reasons.map((reason) => (
            <div
              key={reason}
              className="rounded-2xl border border-white/10 bg-ink/70 px-4 py-3 text-sm text-slate-200"
            >
              {reason}
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
        <div className={`${cardClassName}`}>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-gold">Top 3 Lines</p>
              <h3 className="mt-2 text-xl font-semibold text-white">Strategic ranking</h3>
            </div>
          </div>

          <div className="space-y-3">
            {[hero, ...alternatives].map((direction, index) => (
              <div key={direction.profile.id} className="rounded-2xl border border-white/10 bg-black/20 p-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="text-xs uppercase tracking-[0.24em] text-mist">Option {index + 1}</div>
                    <div className="mt-1 text-lg font-semibold text-white">{direction.profile.name}</div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <MiniChip label={direction.profile.coreCarry} />
                      {direction.profile.keyTraits.slice(0, 2).map((trait) => (
                        <MiniChip key={trait} label={trait} />
                      ))}
                    </div>
                  </div>
                  <div className="text-right text-sm text-slate-300">
                    <div>{direction.totalScore} pts</div>
                    <div className="text-mist">{direction.pivotCost} pivot cost</div>
                  </div>
                </div>

                <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-aqua to-gold"
                    style={{ width: `${Math.min(direction.confidence, 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className={`${cardClassName}`}>
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-ember">Next Action</p>
          <h3 className="mt-2 text-xl font-semibold text-white">{nextAction.label}</h3>
          <p className="mt-3 text-sm leading-6 text-slate-300">{nextAction.detail}</p>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <DiagnosticChip label="Board strength" value={`${diagnostic.boardStrength}`} />
            <DiagnosticChip label="Pairs" value={`${diagnostic.pairCount}`} />
            <DiagnosticChip label="Item pull" value={diagnostic.itemDirection.toUpperCase()} />
            <DiagnosticChip label="Risk" value={diagnostic.riskLevel.toUpperCase()} />
          </div>
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-2">
        <div className={cardClassName}>
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-aqua">Immediate Decisions</p>
          <h3 className="mt-2 text-xl font-semibold text-white">Shop and bench priorities</h3>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <ActionList title="Buy now" items={immediatePlan.buy} accent="aqua" />
            <ActionList title="Hold" items={immediatePlan.hold} accent="gold" />
            <ActionList title="Sell" items={immediatePlan.sell} accent="ember" />
            <ActionList title="Ignore" items={immediatePlan.ignore} accent="mist" />
          </div>
        </div>

        <div className={cardClassName}>
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-gold">Context</p>
          <h3 className="mt-2 text-xl font-semibold text-white">Why the engine prefers this line</h3>

          <div className="mt-5 space-y-3">
            {contextHighlights.map((highlight) => (
              <div key={highlight} className="rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-slate-200">
                {highlight}
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

function ActionList({
  title,
  items,
  accent
}: {
  title: string;
  items: string[];
  accent: "aqua" | "gold" | "ember" | "mist";
}) {
  const accentClassName =
    accent === "aqua"
      ? "text-aqua"
      : accent === "gold"
        ? "text-gold"
        : accent === "ember"
          ? "text-ember"
          : "text-mist";

  return (
    <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
      <div className={`text-xs font-semibold uppercase tracking-[0.24em] ${accentClassName}`}>{title}</div>
      <ul className={`${listClassName} mt-3`}>
        {(items.length > 0 ? items : ["No strong signal yet."]).map((item) => (
          <li key={item} className="rounded-xl bg-white/5 px-3 py-2">
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

function DiagnosticChip({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-black/20 px-4 py-3">
      <div className="text-xs uppercase tracking-[0.22em] text-mist">{label}</div>
      <div className="mt-2 text-lg font-semibold text-white">{value}</div>
    </div>
  );
}

function TagChip({ label }: { label: string }) {
  return (
    <div className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs uppercase tracking-[0.18em] text-slate-200">
      {label}
    </div>
  );
}

function MiniChip({ label }: { label: string }) {
  return (
    <div className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] uppercase tracking-[0.18em] text-mist">
      {label}
    </div>
  );
}
