import type { LiveStatusSnapshot } from "../../core/types/liveStatus";
import type { DisplayPreferences } from "./useDisplayPreferences";

interface DisplayModePanelProps {
  preferences: DisplayPreferences;
  onChange: (patch: Partial<DisplayPreferences>) => void;
  liveStatus: LiveStatusSnapshot;
  nativeOverlayAvailable: boolean;
  nativeOverlayVisible: boolean;
  onShowNativeOverlay: () => void;
  onHideNativeOverlay: () => void;
}

export function DisplayModePanel({
  preferences,
  onChange,
  liveStatus,
  nativeOverlayAvailable,
  nativeOverlayVisible,
  onShowNativeOverlay,
  onHideNativeOverlay
}: DisplayModePanelProps) {
  const overlayArmed = preferences.overlayEnabled && liveStatus.state === "in-game";
  const previewModeEnabled = preferences.workspaceMode === "overlay";
  const statusToneClassName = nativeOverlayVisible || overlayArmed
    ? "border-aqua/30 bg-aqua/10 text-aqua"
    : "border-gold/30 bg-gold/10 text-gold";
  const statusLabel = nativeOverlayAvailable
    ? nativeOverlayVisible
      ? "Native overlay visible"
      : overlayArmed
        ? "Native overlay armed"
        : "Native overlay waiting"
    : previewModeEnabled
      ? "Overlay preview active"
      : overlayArmed
        ? "Overlay armed for current game"
        : "Overlay waiting";

  return (
    <section className="rounded-3xl border border-white/10 bg-white/5 p-5 shadow-panel backdrop-blur">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-aqua">Display Modes</p>
          <h2 className="mt-2 text-2xl font-semibold text-white">Desktop workspace and in-match overlay</h2>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-300">
            Keep the desktop app as the control center, then arm or preview the compact overlay surface for the live
            match window.
          </p>
        </div>
        <div className={`rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] ${statusToneClassName}`}>
          {statusLabel}
        </div>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_1fr]">
        <div className="rounded-3xl border border-white/10 bg-black/20 p-4">
          <div className="text-xs font-semibold uppercase tracking-[0.18em] text-mist">
            {nativeOverlayAvailable ? "Window behavior" : "Preview surface"}
          </div>

          {nativeOverlayAvailable ? (
            <div className="mt-4 space-y-4">
              <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                <div className="text-sm font-semibold text-white">Desktop stays as your control center</div>
                <div className="mt-1 text-xs leading-5 text-slate-300">
                  In Tauri, the main window stays full-size while the overlay opens as its own always-on-top window.
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <ModeButton
                  label="Preview Overlay"
                  active={nativeOverlayVisible}
                  onClick={onShowNativeOverlay}
                />
                <ModeButton
                  label="Hide For Now"
                  active={!nativeOverlayVisible}
                  onClick={onHideNativeOverlay}
                />
              </div>

              <p className="text-xs leading-5 text-slate-400">
                When `Enable in-match overlay` is on, the native overlay also opens automatically during a detected
                TFT game. `Hide for now` suppresses it until the current game ends or you open it again.
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <ModeButton
                  label="Desktop"
                  active={preferences.workspaceMode === "desktop"}
                  onClick={() => onChange({ workspaceMode: "desktop" })}
                />
                <ModeButton
                  label="Overlay Preview"
                  active={previewModeEnabled}
                  onClick={() => onChange({ workspaceMode: "overlay" })}
                />
              </div>

              <p className="text-xs leading-5 text-slate-400">
                Browser mode uses an in-app preview surface. Run `npm run tauri:dev` to unlock the separate native
                overlay window.
              </p>
            </div>
          )}
        </div>

        <div className="rounded-3xl border border-white/10 bg-black/20 p-4">
          <div className="text-xs font-semibold uppercase tracking-[0.18em] text-mist">Overlay controls</div>
          <div className="mt-4 flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
            <div>
              <div className="text-sm font-semibold text-white">Enable in-match overlay</div>
              <div className="mt-1 text-xs text-slate-300">
                Keep the desktop app as your control center and arm the compact overlay for live matches.
              </div>
            </div>
            <button
              type="button"
              onClick={() => onChange({ overlayEnabled: !preferences.overlayEnabled })}
              className={`rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] ${
                preferences.overlayEnabled
                  ? "border border-aqua/30 bg-aqua/10 text-aqua"
                  : "border border-white/10 bg-white/5 text-mist"
              }`}
            >
              {preferences.overlayEnabled ? "Enabled" : "Disabled"}
            </button>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <RangeControl
              label="Overlay opacity"
              value={preferences.overlayOpacity}
              min={55}
              max={100}
              suffix="%"
              onChange={(value) => onChange({ overlayOpacity: value })}
            />
            <RangeControl
              label="Overlay scale"
              value={preferences.overlayScale}
              min={80}
              max={120}
              suffix="%"
              onChange={(value) => onChange({ overlayScale: value })}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

function ModeButton({
  label,
  active,
  onClick
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-2xl border px-4 py-4 text-sm font-semibold uppercase tracking-[0.18em] transition ${
        active
          ? "border-aqua/30 bg-aqua/10 text-aqua"
          : "border-white/10 bg-white/5 text-slate-200 hover:border-white/20"
      }`}
    >
      {label}
    </button>
  );
}

function RangeControl({
  label,
  value,
  min,
  max,
  suffix,
  onChange
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  suffix: string;
  onChange: (value: number) => void;
}) {
  return (
    <label className="block rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-semibold uppercase tracking-[0.18em] text-mist">{label}</span>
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
