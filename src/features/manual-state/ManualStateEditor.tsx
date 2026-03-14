import type { ChangeEvent } from "react";
import { getAugmentSuggestions, getChampionSuggestions, getCompletedItemSuggestions, getComponentSuggestions, getModeOptions, getSetDisplayName } from "../../core/catalog/tftCatalogQueries";
import type { GameState } from "../../core/types/game";
import { EntityListInput } from "./EntityListInput";

interface ManualStateEditorProps {
  state: GameState;
  onChange: (nextState: GameState) => void;
}

const sectionClassName =
  "rounded-3xl border border-white/10 bg-white/5 p-5 shadow-panel backdrop-blur";

const inputClassName =
  "w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-aqua/70 focus:bg-white/10";

const labelClassName = "mb-2 block text-xs font-semibold uppercase tracking-[0.2em] text-mist";

export function ManualStateEditor({ state, onChange }: ManualStateEditorProps) {
  const championSuggestions = getChampionSuggestions(state.modeId);
  const componentSuggestions = getComponentSuggestions(state.modeId);
  const completedItemSuggestions = getCompletedItemSuggestions(state.modeId);
  const augmentSuggestions = getAugmentSuggestions(state.modeId);
  const modeOptions = getModeOptions();

  const updateNumber =
    (field: keyof Pick<GameState, "level" | "gold" | "hp" | "streak">) =>
    (event: ChangeEvent<HTMLInputElement>) => {
      onChange({
        ...state,
        [field]: Number(event.target.value)
      });
    };

  const updateString =
    (field: keyof Pick<GameState, "stage" | "round" | "notes">) =>
    (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      onChange({
        ...state,
        [field]: event.target.value
      });
    };

  return (
    <div className="space-y-4">
      <section className={sectionClassName}>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-aqua">Phase 1 Input</p>
            <h2 className="mt-2 text-2xl font-semibold text-white">Manual match snapshot</h2>
            <p className="mt-2 text-sm text-slate-300">
              Current mode context: <span className="font-semibold text-white">{getSetDisplayName(state.modeId)}</span>
            </p>
          </div>
          <div className="rounded-full border border-aqua/30 bg-aqua/10 px-3 py-1 text-xs font-medium text-aqua">
            Decision engine sandbox
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <label>
            <span className={labelClassName}>Mode</span>
            <select
              className={inputClassName}
              value={state.modeId}
              onChange={(event) =>
                onChange({
                  ...state,
                  modeId: event.target.value
                })
              }
            >
              {modeOptions.map((mode) => (
                <option key={mode.id} value={mode.id}>
                  {mode.label} - {mode.setDisplayName}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className={labelClassName}>Stage</span>
            <input className={inputClassName} value={state.stage} onChange={updateString("stage")} />
          </label>
          <label>
            <span className={labelClassName}>Round</span>
            <input className={inputClassName} value={state.round} onChange={updateString("round")} />
          </label>
          <label>
            <span className={labelClassName}>Level</span>
            <input className={inputClassName} type="number" min={1} max={10} value={state.level} onChange={updateNumber("level")} />
          </label>
          <label>
            <span className={labelClassName}>Streak</span>
            <input className={inputClassName} type="number" min={-20} max={20} value={state.streak} onChange={updateNumber("streak")} />
          </label>
          <label>
            <span className={labelClassName}>Gold</span>
            <input className={inputClassName} type="number" min={0} max={100} value={state.gold} onChange={updateNumber("gold")} />
          </label>
          <label>
            <span className={labelClassName}>HP</span>
            <input className={inputClassName} type="number" min={1} max={100} value={state.hp} onChange={updateNumber("hp")} />
          </label>
        </div>
      </section>

      <section className={sectionClassName}>
        <div className="mb-4">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-gold">Board State</p>
          <h3 className="mt-2 text-xl font-semibold text-white">Units and shop context</h3>
        </div>

        <div className="grid gap-4 xl:grid-cols-3">
          <EntityListInput
            label="Board"
            values={state.board}
            suggestions={championSuggestions}
            onChange={(board) => onChange({ ...state, board })}
            placeholder="Add a board unit"
            helperText="Click a chip to remove it. Board suggestions come from the selected live set."
            limit={10}
          />
          <EntityListInput
            label="Bench"
            values={state.bench}
            suggestions={championSuggestions}
            onChange={(bench) => onChange({ ...state, bench })}
            placeholder="Add a bench unit"
            limit={9}
          />
          <EntityListInput
            label="Shop"
            values={state.shop}
            suggestions={championSuggestions}
            onChange={(shop) => onChange({ ...state, shop })}
            placeholder="Add a shop unit"
            limit={5}
          />
        </div>
      </section>

      <section className={sectionClassName}>
        <div className="mb-4">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-ember">Items and augments</p>
          <h3 className="mt-2 text-xl font-semibold text-white">Strategic signals</h3>
        </div>

        <div className="grid gap-4 xl:grid-cols-3">
          <EntityListInput
            label="Item components"
            values={state.itemComponents}
            suggestions={componentSuggestions}
            onChange={(itemComponents) => onChange({ ...state, itemComponents })}
            placeholder="Add a component"
            limit={12}
          />
          <EntityListInput
            label="Completed items"
            values={state.completedItems}
            suggestions={completedItemSuggestions}
            onChange={(completedItems) => onChange({ ...state, completedItems })}
            placeholder="Add a completed item"
            limit={12}
          />
          <EntityListInput
            label="Augments"
            values={state.augments}
            suggestions={augmentSuggestions}
            onChange={(augments) => onChange({ ...state, augments })}
            placeholder="Add an augment"
            limit={3}
          />
        </div>

        <label className="mt-4 block">
          <span className={labelClassName}>Notes</span>
          <textarea
            className={`${inputClassName} min-h-24 resize-y`}
            value={state.notes}
            onChange={updateString("notes")}
            placeholder="Optional manual context for the runbook."
          />
        </label>
      </section>
    </div>
  );
}
