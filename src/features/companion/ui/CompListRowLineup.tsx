import type { CompPresentation } from "../../../core/companion/compPresentation";
import { ChampionPortrait } from "./ChampionPortrait";
import { ItemIcon } from "./ItemIcon";

interface CompListRowLineupProps {
  presentation: CompPresentation;
}

function InlineLoadout({
  loadout,
  highlight = false
}: {
  loadout: CompPresentation["carryLoadout"];
  highlight?: boolean;
}) {
  if (!loadout) {
    return null;
  }

  return (
    <div
      className={`inline-flex items-center gap-1.5 rounded-[1rem] border px-2 py-1.5 ${
        highlight
          ? "border-aqua/18 bg-aqua/8"
          : "border-white/10 bg-white/[0.05]"
      }`}
    >
      <ChampionPortrait unit={loadout.champion} size="sm" />
      <div className="flex gap-1">
        {loadout.items.slice(0, 3).map((item) => (
          <ItemIcon key={item.apiName} item={item} size="sm" />
        ))}
      </div>
    </div>
  );
}

export function CompListRowLineup({
  presentation
}: CompListRowLineupProps) {
  const visibleCore = presentation.lineup.filter(
    (unit) =>
      unit.name !== presentation.carry.name &&
      unit.name !== presentation.frontline?.name
  );

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2.5">
      <InlineLoadout loadout={presentation.carryLoadout} highlight />
      <InlineLoadout loadout={presentation.frontlineLoadout ?? presentation.flexLoadout} />
      {visibleCore.slice(0, 6).map((unit) => (
        <ChampionPortrait key={`${unit.name}-${unit.role}`} unit={unit} size="sm" />
      ))}
    </div>
  );
}
