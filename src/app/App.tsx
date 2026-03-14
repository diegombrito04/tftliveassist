import { useEffect, useState } from "react";
import { getModeById } from "../core/catalog/tftCatalogQueries";
import {
  canUseNativeOverlayWindow,
  getNativeOverlayWindowVisibility,
  setNativeOverlayWindowVisibility
} from "../core/desktop/tauriOverlayController";
import { getAppWindowKind } from "../core/desktop/windowContext";
import { createDecisionSnapshot } from "../core/decision/decisionEngine";
import { buildRecommendationViewModel } from "../core/recommendation/recommendationLayer";
import { RiotConnectionGate } from "../features/account/RiotConnectionGate";
import { CompanionWorkbench } from "../features/companion/CompanionWorkbench";
import { useRiotConnection } from "../features/account/useRiotConnection";
import { useDisplayPreferences } from "../features/display/useDisplayPreferences";
import { ManualStateEditor } from "../features/manual-state/ManualStateEditor";
import { usePersistentGameState } from "../features/manual-state/usePersistentGameState";
import { OverlaySurface } from "../features/overlay/OverlaySurface";
import { RecommendationPanel } from "../features/recommendations/RecommendationPanel";
import { DesktopProductShell } from "../features/shell/DesktopProductShell";
import { DesktopUtilityRail } from "../features/shell/DesktopUtilityRail";
import { useLiveTftStatus } from "../features/live-status/useLiveTftStatus";
import { useCompStats } from "../features/stats/useCompStats";

export function App() {
  const appWindowKind = getAppWindowKind();
  const nativeOverlayAvailable = canUseNativeOverlayWindow();
  const overlayWindow = appWindowKind === "overlay";
  const { connection, disconnect, isHydrated, saveConnection, setResolvedAccount } = useRiotConnection();
  const { preferences, isHydrated: isDisplayHydrated, updatePreferences } = useDisplayPreferences();
  const { gameState, isHydrated: isGameStateHydrated, setGameState } = usePersistentGameState();
  const [nativeOverlayVisible, setNativeOverlayVisible] = useState(false);
  const [overlayPreviewRequested, setOverlayPreviewRequested] = useState(false);
  const [overlaySuppressed, setOverlaySuppressed] = useState(false);

  const { snapshot: liveStatusSnapshot } = useLiveTftStatus(connection, {
    enabled: isHydrated && connection.isConnected && !overlayWindow,
    pollIntervalMs: preferences.overlayEnabled ? 15000 : 30000
  });
  const {
    snapshot: compStatsSnapshot,
    state: compStatsState,
    error: compStatsError,
    refresh: refreshCompStats
  } = useCompStats(connection, gameState.modeId, {
    enabled: isHydrated && connection.isConnected && !overlayWindow
  });

  useEffect(() => {
    if (liveStatusSnapshot.account) {
      setResolvedAccount(liveStatusSnapshot.account);
    }
  }, [liveStatusSnapshot.account, setResolvedAccount]);

  useEffect(() => {
    const detectedModeId = liveStatusSnapshot.activeGame?.detectedModeId;

    if (!detectedModeId) {
      return;
    }

    setGameState((current) => {
      if (current.modeId === detectedModeId) {
        return current;
      }

      return {
        ...current,
        modeId: detectedModeId
      };
    });
  }, [liveStatusSnapshot.activeGame?.detectedModeId]);

  useEffect(() => {
    if (liveStatusSnapshot.state !== "in-game") {
      setOverlaySuppressed(false);
    }
  }, [liveStatusSnapshot.state]);

  useEffect(() => {
    if (preferences.overlayEnabled) {
      setOverlaySuppressed(false);
    }
  }, [preferences.overlayEnabled]);

  useEffect(() => {
    if (overlayWindow || !nativeOverlayAvailable || !isHydrated || !isDisplayHydrated) {
      return;
    }

    let cancelled = false;

    void getNativeOverlayWindowVisibility()
      .then((visible) => {
        if (!cancelled) {
          setNativeOverlayVisible(visible);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setNativeOverlayVisible(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [overlayWindow, nativeOverlayAvailable, isHydrated, isDisplayHydrated]);

  useEffect(() => {
    if (overlayWindow || !nativeOverlayAvailable || !isHydrated || !isDisplayHydrated) {
      return;
    }

    const shouldShowNativeOverlay =
      overlayPreviewRequested ||
      (!overlaySuppressed &&
        preferences.overlayEnabled &&
        (liveStatusSnapshot.state === "in-game" ||
          (liveStatusSnapshot.state === "loading" && nativeOverlayVisible)));

    if (shouldShowNativeOverlay === nativeOverlayVisible) {
      return;
    }

    let cancelled = false;

    void setNativeOverlayWindowVisibility(shouldShowNativeOverlay)
      .then(() => {
        if (!cancelled) {
          setNativeOverlayVisible(shouldShowNativeOverlay);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setNativeOverlayVisible(false);
          setOverlayPreviewRequested(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    overlayWindow,
    nativeOverlayAvailable,
    isHydrated,
    isDisplayHydrated,
    overlayPreviewRequested,
    overlaySuppressed,
    preferences.overlayEnabled,
    liveStatusSnapshot.state,
    nativeOverlayVisible
  ]);

  if (!isHydrated || !isDisplayHydrated || !isGameStateHydrated) {
    return (
      <main className="min-h-screen px-4 py-6 sm:px-6 lg:px-10">
        <div className="mx-auto max-w-[1200px] rounded-[2rem] border border-white/10 bg-white/5 p-8 shadow-panel backdrop-blur">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-aqua">Bootstrapping</p>
          <h1 className="mt-3 text-3xl font-semibold text-white">Loading local Riot connection and display mode...</h1>
        </div>
      </main>
    );
  }

  const snapshot = createDecisionSnapshot(gameState);
  const recommendation = buildRecommendationViewModel(gameState, snapshot);
  const liveDetectedMode = liveStatusSnapshot.activeGame?.detectedModeId
    ? getModeById(liveStatusSnapshot.activeGame.detectedModeId)
    : null;
  const browserOverlayPreview = !nativeOverlayAvailable && preferences.workspaceMode === "overlay";

  if (overlayWindow) {
    return (
      <OverlaySurface
        recommendation={recommendation}
        liveStatus={liveStatusSnapshot}
        compStats={compStatsSnapshot}
        preferences={preferences}
        gameState={gameState}
        snapshot={snapshot}
      />
    );
  }

  if (!connection.isConnected) {
    return <RiotConnectionGate connection={connection} onConnect={saveConnection} />;
  }

  if (browserOverlayPreview) {
    return (
      <OverlaySurface
        recommendation={recommendation}
        liveStatus={liveStatusSnapshot}
        compStats={compStatsSnapshot}
        preferences={preferences}
        gameState={gameState}
        snapshot={snapshot}
        onExitOverlay={() => updatePreferences({ workspaceMode: "desktop" })}
      />
    );
  }

  return (
    <DesktopProductShell
      main={
        <div className="space-y-4">
          {liveDetectedMode ? (
            <div className="rounded-[1.45rem] border border-aqua/20 bg-aqua/10 px-4 py-3 text-sm text-slate-200">
              Live queue detected: <span className="font-semibold text-white">{liveDetectedMode.name}</span>. The
              workspace mode context has been aligned automatically.
            </div>
          ) : null}

          <CompanionWorkbench
            surface="desktop"
            recommendation={recommendation}
            liveStatus={liveStatusSnapshot}
            compStats={compStatsSnapshot}
            gameState={gameState}
            snapshot={snapshot}
          >
            <div className="grid gap-6 xl:grid-cols-[0.92fr_1.08fr]">
              <ManualStateEditor state={gameState} onChange={setGameState} />
              <RecommendationPanel recommendation={recommendation} />
            </div>
          </CompanionWorkbench>
        </div>
      }
      utility={
        <DesktopUtilityRail
          connection={connection}
          liveStatus={liveStatusSnapshot}
          recommendation={recommendation}
          preferences={preferences}
          nativeOverlayAvailable={nativeOverlayAvailable}
          nativeOverlayVisible={nativeOverlayVisible}
          compStats={compStatsSnapshot}
          compStatsState={compStatsState}
          compStatsError={compStatsError}
          onDisconnect={disconnect}
          onRefreshCompStats={refreshCompStats}
          onShowNativeOverlay={() => {
            setOverlaySuppressed(false);
            setOverlayPreviewRequested(true);
          }}
          onHideNativeOverlay={() => {
            setOverlaySuppressed(true);
            setOverlayPreviewRequested(false);
            void setNativeOverlayWindowVisibility(false).then(() => setNativeOverlayVisible(false));
          }}
          onChangePreferences={updatePreferences}
        />
      }
    />
  );
}
