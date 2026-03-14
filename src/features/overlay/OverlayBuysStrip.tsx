interface OverlayBuysStripProps {
  label: string;
  units: string[];
}

export function OverlayBuysStrip({
  label,
  units
}: OverlayBuysStripProps) {
  return (
    <div className="rounded-[1rem] border border-white/10 bg-black/20 p-3">
      <div className="text-[10px] uppercase tracking-[0.16em] text-aqua">{label}</div>
      <div className="mt-3 flex flex-wrap gap-2">
        {(units.length > 0 ? units : ["No strong signal yet."]).map((unit) => (
          <div key={unit} className="rounded-full border border-white/10 bg-white/[0.05] px-3 py-1.5 text-xs text-slate-200">
            {unit}
          </div>
        ))}
      </div>
    </div>
  );
}
