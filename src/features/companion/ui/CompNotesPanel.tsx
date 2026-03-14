import type { RankedDirectionEntry } from "../../../core/explorer/companionExplorer";

interface CompNotesPanelProps {
  entry: RankedDirectionEntry;
}

function getActionHooks(entry: RankedDirectionEntry) {
  return [
    entry.profile.targetLevel >= 8
      ? `Level aggressively toward ${entry.profile.targetLevel} if your HP allows it.`
      : `Stabilize around level ${entry.profile.targetLevel} before spending extra gold.`,
    entry.profile.tempo === "reroll"
      ? `Roll on your natural spike window for ${entry.profile.coreCarry} instead of pushing levels too early.`
      : "Roll only when your board stops winning or the carry package is nearly online.",
    entry.intel.riskNotes[0] ?? "Scout for contest and be ready to move side slots when the lobby mirrors your line."
  ];
}

export function CompNotesPanel({
  entry
}: CompNotesPanelProps) {
  const actionHooks = getActionHooks(entry);

  return (
    <div className="space-y-3">
      <NoteGroup label="Strengths" items={entry.intel.strengths} tone="aqua" />
      <NoteGroup label="Weaknesses" items={entry.intel.weaknesses} tone="ember" />
      <NoteGroup label="Action hooks" items={actionHooks} tone="gold" />
    </div>
  );
}

function NoteGroup({
  label,
  items,
  tone
}: {
  label: string;
  items: string[];
  tone: "aqua" | "gold" | "ember";
}) {
  const colorClass =
    tone === "aqua" ? "text-aqua" : tone === "gold" ? "text-gold" : "text-ember";

  return (
    <div className="rounded-[1rem] border border-white/10 bg-black/20 p-3">
      <div className={`text-[10px] uppercase tracking-[0.18em] ${colorClass}`}>{label}</div>
      <div className="mt-3 space-y-2">
        {(items.length > 0 ? items : ["No notes mapped yet."]).map((item) => (
          <div key={item} className="rounded-[0.9rem] border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-slate-200">
            {item}
          </div>
        ))}
      </div>
    </div>
  );
}
