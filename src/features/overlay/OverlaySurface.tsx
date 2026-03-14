import type { LiveStatusSnapshot } from "../../core/types/liveStatus";
import type { DecisionSnapshot, GameState, RecommendationViewModel } from "../../core/types/game";
import type { CompStatsSnapshot } from "../../core/types/stats";
import type { DisplayPreferences } from "../display/useDisplayPreferences";
import { OverlayCommandDeck } from "./OverlayCommandDeck";

interface OverlaySurfaceProps {
  recommendation: RecommendationViewModel;
  liveStatus: LiveStatusSnapshot;
  compStats: CompStatsSnapshot | null;
  preferences: DisplayPreferences;
  gameState: GameState;
  snapshot: DecisionSnapshot;
  onExitOverlay?: () => void;
}

export function OverlaySurface({
  recommendation,
  liveStatus,
  compStats,
  preferences,
  gameState,
  snapshot,
  onExitOverlay
}: OverlaySurfaceProps) {
  return (
    <OverlayCommandDeck
      recommendation={recommendation}
      liveStatus={liveStatus}
      compStats={compStats}
      preferences={preferences}
      gameState={gameState}
      snapshot={snapshot}
      onExitOverlay={onExitOverlay}
    />
  );
}
