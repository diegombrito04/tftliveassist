import { getTierBadgeClass } from "./visualTokens";

interface TierBadgeProps {
  tier: "S" | "A" | "B" | "C";
  size?: "sm" | "md" | "lg";
}

const sizeMap = {
  sm: "h-10 w-10 rounded-[0.9rem] text-sm",
  md: "h-12 w-12 rounded-[1rem] text-lg",
  lg: "h-[4.1rem] w-[4.1rem] rounded-[1.1rem] text-[1.55rem]"
} satisfies Record<NonNullable<TierBadgeProps["size"]>, string>;

export function TierBadge({
  tier,
  size = "md"
}: TierBadgeProps) {
  return (
    <div className={`flex items-center justify-center border font-semibold ${sizeMap[size]} ${getTierBadgeClass(tier)}`}>
      {tier}
    </div>
  );
}
