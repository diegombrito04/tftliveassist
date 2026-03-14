import { useEffect, useState } from "react";
import { readStoredJson, writeStoredJson } from "../../core/persistence/localStorage";

export type WorkspaceMode = "desktop" | "overlay";

export interface DisplayPreferences {
  workspaceMode: WorkspaceMode;
  overlayEnabled: boolean;
  overlayOpacity: number;
  overlayScale: number;
}

const STORAGE_KEY = "tft-live-assistant.display-preferences";

const defaultPreferences: DisplayPreferences = {
  workspaceMode: "desktop",
  overlayEnabled: true,
  overlayOpacity: 88,
  overlayScale: 100
};

export function useDisplayPreferences() {
  const [preferences, setPreferences] = useState<DisplayPreferences>(defaultPreferences);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    const readPreferences = () => ({
      ...defaultPreferences,
      ...readStoredJson<Partial<DisplayPreferences>>(STORAGE_KEY, {})
    });

    setPreferences(readPreferences());
    setIsHydrated(true);

    const handleStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY) {
        return;
      }

      setPreferences(readPreferences());
    };

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const updatePreferences = (patch: Partial<DisplayPreferences>) => {
    setPreferences((current) => {
      const nextValue = { ...current, ...patch };
      writeStoredJson(STORAGE_KEY, nextValue);
      return nextValue;
    });
  };

  return {
    preferences,
    isHydrated,
    updatePreferences
  };
}
