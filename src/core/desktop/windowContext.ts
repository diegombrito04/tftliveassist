export type AppWindowKind = "main" | "overlay";

export function getAppWindowKind(): AppWindowKind {
  const windowMode = new URLSearchParams(window.location.search).get("window");
  return windowMode === "overlay" ? "overlay" : "main";
}

export function isOverlayWindow() {
  return getAppWindowKind() === "overlay";
}
