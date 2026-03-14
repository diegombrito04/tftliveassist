interface CompListRowActionsProps {
  pinned: boolean;
  onPin: () => void;
  onOpen: () => void;
}

export function CompListRowActions({
  pinned,
  onPin,
  onOpen
}: CompListRowActionsProps) {
  return (
    <div className="flex items-center justify-end gap-2 xl:flex-col xl:items-stretch">
      <button
        type="button"
        onClick={onPin}
        className={`rounded-[0.95rem] border px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.16em] transition ${
          pinned
            ? "border-gold/25 bg-gold/10 text-gold"
            : "border-white/10 bg-white/[0.05] text-slate-200 hover:border-white/18"
        }`}
      >
        {pinned ? "Pinned" : "Pin"}
      </button>
      <button
        type="button"
        onClick={onOpen}
        className="rounded-[0.95rem] border border-aqua/25 bg-aqua/10 px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-aqua transition hover:bg-aqua/14"
      >
        Open
      </button>
      <button
        type="button"
        onClick={onOpen}
        className="rounded-[0.95rem] border border-white/10 bg-black/20 px-3 py-2 text-[11px] font-semibold text-white transition hover:border-white/18"
        aria-label="Expand comp"
      >
        &gt;
      </button>
    </div>
  );
}
