import type { CompVisualUnit } from "../../../core/companion/compPresentation";
import { GameAssetImage } from "./GameAssetImage";
import { getCostFrameClass, getRoleGlowClass } from "./visualTokens";

interface ChampionPortraitProps {
  unit: CompVisualUnit;
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
}

const sizeMap = {
  sm: "h-11 w-11",
  md: "h-14 w-14",
  lg: "h-[4.25rem] w-[4.25rem]"
} satisfies Record<NonNullable<ChampionPortraitProps["size"]>, string>;

export function ChampionPortrait({
  unit,
  size = "md",
  showLabel = false
}: ChampionPortraitProps) {
  const frameClass = getCostFrameClass(unit.champion?.cost ?? null);
  const roleClass = getRoleGlowClass(unit.role);

  return (
    <div className="flex min-w-0 flex-col items-center gap-1.5">
      <div
        className={`relative overflow-hidden rounded-[1.1rem] border ${sizeMap[size]} ${frameClass} ${roleClass}`}
        title={unit.name}
      >
        <GameAssetImage
          assetPath={unit.champion?.squareIcon ?? unit.champion?.icon}
          alt={unit.name}
          fallbackLabel={unit.name}
          className="h-full w-full"
          imageClassName="h-full w-full object-cover"
        />
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,transparent,rgba(3,7,12,0.14)_55%,rgba(3,7,12,0.56))]" />
        <div className="pointer-events-none absolute left-1.5 top-1.5 rounded-full border border-black/20 bg-black/35 px-1.5 py-0.5 text-[9px] font-semibold leading-none text-white/90">
          {unit.champion?.cost ?? "?"}
        </div>
      </div>
      {showLabel ? (
        <div className="max-w-[4.75rem] truncate text-center text-[11px] font-medium text-slate-200">{unit.name}</div>
      ) : null}
    </div>
  );
}

interface ChampionPortraitStripProps {
  units: CompVisualUnit[];
  size?: "sm" | "md" | "lg";
  max?: number;
  showLabels?: boolean;
}

export function ChampionPortraitStrip({
  units,
  size = "md",
  max = 8,
  showLabels = false
}: ChampionPortraitStripProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {units.slice(0, max).map((unit) => (
        <ChampionPortrait key={`${unit.name}-${unit.role}`} unit={unit} size={size} showLabel={showLabels} />
      ))}
    </div>
  );
}
