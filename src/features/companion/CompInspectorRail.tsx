import type { RankedDirectionEntry } from "../../core/explorer/companionExplorer";
import type { CompStatsSnapshot } from "../../core/types/stats";
import { CompDetailPanel } from "./CompDetailPanel";

interface CompInspectorRailProps {
  modeId: string;
  entry: RankedDirectionEntry;
  statsSnapshot: CompStatsSnapshot | null;
  pinned: boolean;
  onPin: () => void;
}

export function CompInspectorRail(props: CompInspectorRailProps) {
  return <CompDetailPanel {...props} variant="rail" />;
}
