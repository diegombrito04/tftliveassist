import type { CompBoardVisual } from "../../../core/companion/compPresentation";
import { BoardPreview } from "./BoardPreview";

interface LevelBoardStripProps {
  boards: CompBoardVisual[];
}

export function LevelBoardStrip({
  boards
}: LevelBoardStripProps) {
  return (
    <div className="space-y-3">
      {boards.map((board) => (
        <BoardPreview key={board.label} label={board.label} units={board.units} note={board.note} compact />
      ))}
    </div>
  );
}
