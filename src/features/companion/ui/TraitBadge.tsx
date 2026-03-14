import type { CompTraitVisual } from "../../../core/companion/compPresentation";
import { GameAssetImage } from "./GameAssetImage";
import { getTraitBadgeClass } from "./visualTokens";

interface TraitBadgeProps {
  trait: CompTraitVisual;
  compact?: boolean;
}

export function TraitBadge({
  trait,
  compact = false
}: TraitBadgeProps) {
  return (
    <div
      className={`inline-flex items-center gap-2 rounded-full border px-3 ${
        compact ? "py-1.5" : "py-2"
      } ${getTraitBadgeClass(trait.style, trait.isPrimary)}`}
      title={`${trait.name} ${trait.count}`}
    >
      {trait.icon ? (
        <div className="h-4 w-4 overflow-hidden rounded-full border border-black/10 bg-black/20">
          <GameAssetImage
            assetPath={trait.icon}
            alt={trait.name}
            fallbackLabel={trait.name}
            className="h-full w-full"
            imageClassName="h-full w-full object-cover"
          />
        </div>
      ) : null}
      <span className="text-[11px] font-semibold uppercase tracking-[0.16em]">{trait.name}</span>
      <span className="rounded-full border border-black/10 bg-black/20 px-1.5 py-0.5 text-[10px] font-semibold leading-none">
        {trait.count}
      </span>
    </div>
  );
}
