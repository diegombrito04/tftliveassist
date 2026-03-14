import type { TftCatalogEntrySummary } from "../../../core/types/catalog";
import { GameAssetImage } from "./GameAssetImage";

interface ItemIconProps {
  item: TftCatalogEntrySummary;
  size?: "sm" | "md";
  showLabel?: boolean;
}

const sizeMap = {
  sm: "h-8 w-8 rounded-xl",
  md: "h-10 w-10 rounded-[0.9rem]"
} satisfies Record<NonNullable<ItemIconProps["size"]>, string>;

export function ItemIcon({
  item,
  size = "sm",
  showLabel = false
}: ItemIconProps) {
  return (
    <div className="flex min-w-0 items-center gap-2" title={item.name}>
      <div className={`overflow-hidden border border-white/12 bg-white/[0.06] ${sizeMap[size]}`}>
        <GameAssetImage
          assetPath={item.icon}
          alt={item.name}
          fallbackLabel={item.name}
          className="h-full w-full"
          imageClassName="h-full w-full object-cover"
        />
      </div>
      {showLabel ? <div className="truncate text-[11px] font-medium text-slate-200">{item.name}</div> : null}
    </div>
  );
}

interface ItemIconStripProps {
  items: TftCatalogEntrySummary[];
  size?: "sm" | "md";
}

export function ItemIconStrip({
  items,
  size = "sm"
}: ItemIconStripProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((item) => (
        <ItemIcon key={item.apiName} item={item} size={size} />
      ))}
    </div>
  );
}
