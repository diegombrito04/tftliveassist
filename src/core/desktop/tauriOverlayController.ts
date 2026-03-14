import { invoke } from "@tauri-apps/api/core";

const isTauriRuntime = () => Boolean((window as typeof window & { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__);

export const canUseNativeOverlayWindow = () => isTauriRuntime();

export const setNativeOverlayWindowVisibility = async (visible: boolean) => {
  if (!isTauriRuntime()) {
    return;
  }

  await invoke("set_overlay_window_visibility", { visible });
};

export const getNativeOverlayWindowVisibility = async () => {
  if (!isTauriRuntime()) {
    return false;
  }

  return invoke<boolean>("is_overlay_window_visible");
};
