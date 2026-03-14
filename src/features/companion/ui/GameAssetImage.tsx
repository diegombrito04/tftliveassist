import { useEffect, useMemo, useState } from "react";
import { getCdragonAssetCandidates } from "../../../core/assets/cdragonAssets";

interface GameAssetImageProps {
  assetPath: string | null | undefined;
  alt: string;
  fallbackLabel: string;
  className?: string;
  imageClassName?: string;
}

const fallbackLabelFromName = (value: string) =>
  value
    .split(" ")
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("")
    .slice(0, 2);

export function GameAssetImage({
  assetPath,
  alt,
  fallbackLabel,
  className = "",
  imageClassName = "h-full w-full object-cover"
}: GameAssetImageProps) {
  const candidates = useMemo(() => getCdragonAssetCandidates(assetPath), [assetPath]);
  const [candidateIndex, setCandidateIndex] = useState(0);

  useEffect(() => {
    setCandidateIndex(0);
  }, [assetPath]);

  const src = candidates[candidateIndex] ?? null;

  if (!src) {
    return (
      <div
        className={`flex h-full w-full items-center justify-center bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.12),rgba(255,255,255,0.03))] text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-100 ${className}`}
      >
        {fallbackLabelFromName(fallbackLabel)}
      </div>
    );
  }

  return (
    <div className={className}>
      <img
        src={src}
        alt={alt}
        className={imageClassName}
        loading="lazy"
        onError={() => {
          if (candidateIndex < candidates.length - 1) {
            setCandidateIndex(candidateIndex + 1);
          } else {
            setCandidateIndex(candidates.length);
          }
        }}
      />
      {candidateIndex >= candidates.length ? (
        <div className="flex h-full w-full items-center justify-center bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.12),rgba(255,255,255,0.03))] text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-100">
          {fallbackLabelFromName(fallbackLabel)}
        </div>
      ) : null}
    </div>
  );
}
