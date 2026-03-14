import type { RankedDirectionEntry } from "../../core/explorer/companionExplorer";
import type { CompStatsSnapshot } from "../../core/types/stats";
import { PinnedCompCard } from "../companion/ui/PinnedCompCard";

interface PinnedCompOverlayCardProps {
  modeId: string;
  entry: RankedDirectionEntry;
  statsSnapshot: CompStatsSnapshot | null;
  pinned: boolean;
  onPin: () => void;
}

export function PinnedCompOverlayCard({
  modeId,
  entry,
  statsSnapshot,
  pinned,
  onPin
}: PinnedCompOverlayCardProps) {
  return (
    <PinnedCompCard
      modeId={modeId}
      entry={entry}
      statsSnapshot={statsSnapshot}
      pinned={pinned}
      onPin={onPin}
      variant="compact"
    />
  );
}
