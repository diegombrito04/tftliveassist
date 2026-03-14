import { useDeferredValue, useId, useState } from "react";

interface EntityListInputProps {
  label: string;
  values: string[];
  suggestions: string[];
  onChange: (values: string[]) => void;
  placeholder: string;
  helperText?: string;
  limit?: number;
}

const inputClassName =
  "w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-aqua/70 focus:bg-white/10";

const normalizeToken = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");

export function EntityListInput({
  label,
  values,
  suggestions,
  onChange,
  placeholder,
  helperText,
  limit
}: EntityListInputProps) {
  const [draft, setDraft] = useState("");
  const deferredDraft = useDeferredValue(draft);
  const datalistId = useId();

  const filteredSuggestions = suggestions
    .filter((suggestion) => !values.some((value) => normalizeToken(value) === normalizeToken(suggestion)))
    .filter((suggestion) => {
      if (!deferredDraft.trim()) {
        return true;
      }

      return normalizeToken(suggestion).includes(normalizeToken(deferredDraft));
    })
    .slice(0, 8);

  const commitValue = (rawValue: string) => {
    const normalizedDraft = normalizeToken(rawValue);

    if (!normalizedDraft) {
      return;
    }

    if (limit && values.length >= limit) {
      setDraft("");
      return;
    }

    const canonicalValue =
      suggestions.find((suggestion) => normalizeToken(suggestion) === normalizedDraft) ?? rawValue.trim();

    if (values.some((value) => normalizeToken(value) === normalizeToken(canonicalValue))) {
      setDraft("");
      return;
    }

    onChange([...values, canonicalValue]);
    setDraft("");
  };

  const removeValue = (valueToRemove: string) => {
    onChange(values.filter((value) => normalizeToken(value) !== normalizeToken(valueToRemove)));
  };

  return (
    <label className="block">
      <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.2em] text-mist">{label}</span>
      <div className="rounded-3xl border border-white/10 bg-black/20 p-3">
        <div className="flex flex-wrap gap-2">
          {values.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => removeValue(value)}
              className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-200 transition hover:border-ember/40 hover:text-white"
            >
              {value}
            </button>
          ))}
        </div>

        <div className="mt-3">
          <input
            className={inputClassName}
            list={datalistId}
            value={draft}
            placeholder={placeholder}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === ",") {
                event.preventDefault();
                commitValue(draft);
              }

              if (event.key === "Backspace" && !draft && values.length > 0) {
                removeValue(values[values.length - 1]);
              }
            }}
          />
          <datalist id={datalistId}>
            {suggestions.map((suggestion) => (
              <option key={suggestion} value={suggestion} />
            ))}
          </datalist>
        </div>

        {helperText ? <p className="mt-2 text-xs text-mist">{helperText}</p> : null}

        <div className="mt-3 flex flex-wrap gap-2">
          {filteredSuggestions.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => commitValue(suggestion)}
              className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-300 transition hover:border-aqua/40 hover:text-white"
            >
              {suggestion}
            </button>
          ))}
        </div>
      </div>
    </label>
  );
}
