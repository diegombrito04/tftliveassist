interface OverlayActionBannerProps {
  label: string;
  detail: string;
  confidence: number;
}

export function OverlayActionBanner({
  label,
  detail,
  confidence
}: OverlayActionBannerProps) {
  return (
    <section className="rounded-[1.2rem] border border-aqua/20 bg-aqua/10 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[10px] uppercase tracking-[0.18em] text-aqua">Action</div>
          <div className="mt-2 text-lg font-semibold text-white">{label}</div>
          <p className="mt-2 text-sm leading-6 text-slate-200">{detail}</p>
        </div>
        <div className="shrink-0 rounded-full border border-white/10 bg-black/20 px-3 py-1.5 text-sm font-semibold text-white">
          {confidence}%
        </div>
      </div>
    </section>
  );
}
