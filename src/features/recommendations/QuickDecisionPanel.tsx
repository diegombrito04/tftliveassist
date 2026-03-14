import type { DecisionSnapshot, RecommendationViewModel } from "../../core/types/game";
import type { LiveStatusSnapshot } from "../../core/types/liveStatus";

interface QuickDecisionPanelProps {
  recommendation: RecommendationViewModel;
  snapshot: DecisionSnapshot;
  liveStatus: LiveStatusSnapshot;
  variant?: "full" | "compact" | "focus";
}

export function QuickDecisionPanel({
  recommendation,
  snapshot,
  liveStatus,
  variant = "full"
}: QuickDecisionPanelProps) {
  const compact = variant === "compact";
  const focus = variant === "focus";
  const secondary = recommendation.alternatives[0];

  return (
    <section
      className={`rounded-[1.6rem] border border-white/10 ${
        focus ? "bg-[#07131a]/95 p-4" : "bg-black/25 p-5"
      }`}
    >
      <div
        className={`rounded-[1.3rem] border px-4 py-4 ${
          recommendation.diagnostic.riskLevel === "critical"
            ? "border-ember/25 bg-ember/10"
            : recommendation.diagnostic.riskLevel === "high"
              ? "border-gold/25 bg-gold/10"
              : "border-aqua/20 bg-aqua/10"
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="text-[10px] uppercase tracking-[0.22em] text-aqua">Decision now</div>
            <h3 className="mt-2 text-2xl font-semibold text-white">{recommendation.nextAction.label}</h3>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-200">{recommendation.nextAction.detail}</p>
          </div>

          <div className="grid min-w-[160px] gap-2 sm:grid-cols-2">
            <Metric label="Confidence" value={`${recommendation.hero.confidence}%`} tone="aqua" />
            <Metric
              label="Live"
              value={liveStatus.state === "in-game" ? "In game" : liveStatus.state === "loading" ? "Checking" : "Standby"}
              tone={liveStatus.state === "in-game" ? "aqua" : liveStatus.state === "loading" ? "gold" : "slate"}
            />
          </div>
        </div>
      </div>

      <div className={`mt-4 grid gap-4 ${focus ? "xl:grid-cols-[1.2fr_0.8fr]" : compact ? "xl:grid-cols-1" : "xl:grid-cols-[1.05fr_0.95fr]"}`}>
        <div className="space-y-4">
          <div className="rounded-[1.35rem] border border-white/10 bg-white/5 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-[10px] uppercase tracking-[0.18em] text-aqua">Best direction</div>
                <div className="mt-2 text-xl font-semibold text-white">{recommendation.hero.profile.name}</div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Tag
                  label={`Pivot ${formatLabel(recommendation.hero.pivotCost)}`}
                  tone={recommendation.hero.pivotCost === "low" ? "aqua" : recommendation.hero.pivotCost === "medium" ? "gold" : "ember"}
                />
                <Tag label={recommendation.hero.profile.coreCarry} tone="aqua" />
                {recommendation.hero.profile.keyTraits.slice(0, compact ? 2 : 3).map((trait) => (
                  <Tag key={trait} label={trait} tone="slate" />
                ))}
              </div>
            </div>
            <div className="mt-3 space-y-2">
              {recommendation.hero.reasons.slice(0, focus ? 2 : 3).map((reason) => (
                <div key={reason} className="rounded-2xl border border-white/10 bg-black/20 px-3 py-3 text-sm text-slate-200">
                  {reason}
                </div>
              ))}
            </div>
          </div>

          {secondary ? (
            <div className="rounded-[1.35rem] border border-white/10 bg-white/5 p-4">
              <div className="text-[10px] uppercase tracking-[0.18em] text-gold">Second direction</div>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-lg font-semibold text-white">{secondary.profile.name}</div>
                  <p className="mt-2 text-sm leading-6 text-slate-300">{secondary.reasons[0] ?? secondary.profile.summary}</p>
                </div>
                <Metric label="Pivot" value={formatLabel(secondary.pivotCost)} tone="gold" />
              </div>
            </div>
          ) : null}

          {!focus ? (
            <div className={`grid gap-3 ${compact ? "grid-cols-1" : "sm:grid-cols-2 xl:grid-cols-4"}`}>
              <ActionList title="Buy" items={recommendation.immediatePlan.buy} tone="aqua" maxItems={compact ? 3 : 4} />
              <ActionList title="Hold" items={recommendation.immediatePlan.hold} tone="gold" maxItems={compact ? 3 : 4} />
              <ActionList title="Sell" items={recommendation.immediatePlan.sell} tone="ember" maxItems={compact ? 2 : 3} />
              <ActionList title="Ignore" items={recommendation.immediatePlan.ignore} tone="slate" maxItems={compact ? 2 : 3} />
            </div>
          ) : null}
        </div>

        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Metric label="Board" value={`${recommendation.diagnostic.boardStrength}`} />
            <Metric label="Pairs" value={`${recommendation.diagnostic.pairCount}`} />
            <Metric label="Item pull" value={recommendation.diagnostic.itemDirection.toUpperCase()} tone="gold" />
            <Metric label="Risk" value={recommendation.diagnostic.riskLevel.toUpperCase()} tone="ember" />
          </div>

          {!focus ? (
            <div className="rounded-[1.35rem] border border-white/10 bg-white/5 p-4">
              <div className="text-[10px] uppercase tracking-[0.18em] text-mist">Reasoning</div>
              <div className="mt-3 space-y-2">
                {recommendation.contextHighlights.slice(0, compact ? 3 : 4).map((highlight) => (
                  <div key={highlight} className="rounded-2xl border border-white/10 bg-black/20 px-3 py-3 text-sm text-slate-200">
                    {highlight}
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          <div className="rounded-[1.35rem] border border-white/10 bg-white/5 p-4">
            <div className="text-[10px] uppercase tracking-[0.18em] text-mist">Live board signals</div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Tag label={snapshot.context.modeName} tone="slate" />
              <Tag label={`Traits ${snapshot.signals.boardTraitCounts.length}`} tone="slate" />
              <Tag label={`Pairs ${snapshot.signals.pairUnits.length}`} tone="gold" />
              <Tag label={`Shops ${snapshot.signals.shopPairTargets.length}`} tone="aqua" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function ActionList({
  title,
  items,
  tone,
  maxItems
}: {
  title: string;
  items: string[];
  tone: "aqua" | "gold" | "ember" | "slate";
  maxItems: number;
}) {
  return (
    <div className="rounded-[1.35rem] border border-white/10 bg-white/5 p-4">
      <div className={`text-[10px] uppercase tracking-[0.18em] ${getToneTextClass(tone)}`}>{title}</div>
      <div className="mt-3 space-y-2">
        {(items.length > 0 ? items.slice(0, maxItems) : ["No strong signal yet."]).map((item) => (
          <div key={item} className="rounded-2xl border border-white/10 bg-black/20 px-3 py-2 text-sm text-slate-200">
            {item}
          </div>
        ))}
      </div>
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
    <div className="rounded-2xl border border-white/10 bg-black/20 px-3 py-3">
      <div className="text-[10px] uppercase tracking-[0.18em] text-mist">{label}</div>
      <div className={`mt-1 text-sm font-semibold ${getToneTextClass(tone)}`}>{value}</div>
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
