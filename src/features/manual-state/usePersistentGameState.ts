import { useCallback, useEffect, useState, type SetStateAction } from "react";
import { readStoredJson, writeStoredJson } from "../../core/persistence/localStorage";
import type { GameState } from "../../core/types/game";
import { defaultGameState } from "./defaultGameState";

const STORAGE_KEY = "tft-live-assistant.game-state";

export function usePersistentGameState() {
  const [gameState, setGameStateState] = useState<GameState>(defaultGameState);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    setGameStateState(readStoredJson<GameState>(STORAGE_KEY, defaultGameState));
    setIsHydrated(true);

    const handleStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY) {
        return;
      }

      setGameStateState(readStoredJson<GameState>(STORAGE_KEY, defaultGameState));
    };

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const setGameState = useCallback((nextState: SetStateAction<GameState>) => {
    setGameStateState((current) => {
      const resolvedState =
        typeof nextState === "function"
          ? (nextState as (currentState: GameState) => GameState)(current)
          : nextState;

      writeStoredJson(STORAGE_KEY, resolvedState);
      return resolvedState;
    });
  }, []);

  return {
    gameState,
    isHydrated,
    setGameState
  };
}
