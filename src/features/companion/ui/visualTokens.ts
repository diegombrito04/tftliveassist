import type { UiTone } from "../../../core/types/game";

export function getCostFrameClass(cost: number | null | undefined) {
  if (cost === 5) {
    return "border-amber-300/70 bg-amber-500/14 text-amber-50 shadow-[0_0_26px_rgba(251,191,36,0.22)]";
  }

  if (cost === 4) {
    return "border-rose-300/55 bg-rose-500/14 text-rose-50 shadow-[0_0_22px_rgba(251,113,133,0.18)]";
  }

  if (cost === 3) {
    return "border-sky-300/60 bg-sky-500/14 text-sky-50 shadow-[0_0_20px_rgba(56,189,248,0.18)]";
  }

  if (cost === 2) {
    return "border-emerald-300/55 bg-emerald-500/14 text-emerald-50 shadow-[0_0_20px_rgba(16,185,129,0.16)]";
  }

  return "border-white/14 bg-white/[0.07] text-slate-100";
}

export function getRoleGlowClass(role: "carry" | "frontline" | "support" | "core") {
  if (role === "carry") {
    return "ring-2 ring-aqua/60 shadow-[0_0_0_1px_rgba(74,215,209,0.22),0_0_24px_rgba(74,215,209,0.2)]";
  }

  if (role === "frontline") {
    return "ring-2 ring-gold/50 shadow-[0_0_0_1px_rgba(246,182,78,0.18),0_0_24px_rgba(246,182,78,0.16)]";
  }

  if (role === "support") {
    return "ring-1 ring-white/10";
  }

  return "";
}

export function getToneTextClass(tone: UiTone | "white" = "white") {
  if (tone === "aqua") {
    return "text-aqua";
  }

  if (tone === "gold") {
    return "text-gold";
  }

  if (tone === "ember") {
    return "text-ember";
  }

  if (tone === "slate") {
    return "text-slate-200";
  }

  return "text-white";
}

export function getToneChipClass(tone: UiTone | "white" = "white") {
  if (tone === "aqua") {
    return "border-aqua/25 bg-aqua/10 text-aqua";
  }

  if (tone === "gold") {
    return "border-gold/25 bg-gold/10 text-gold";
  }

  if (tone === "ember") {
    return "border-ember/25 bg-ember/10 text-ember";
  }

  if (tone === "slate") {
    return "border-white/10 bg-white/6 text-slate-200";
  }

  return "border-white/12 bg-white/[0.06] text-white";
}

export function getTraitBadgeClass(style: number, primary = false) {
  if (style >= 4) {
    return primary
      ? "border-amber-300/55 bg-[linear-gradient(135deg,rgba(251,191,36,0.22),rgba(251,113,133,0.2))] text-amber-50"
      : "border-amber-300/35 bg-amber-500/12 text-amber-100";
  }

  if (style === 3) {
    return primary
      ? "border-sky-300/45 bg-sky-500/14 text-sky-50"
      : "border-sky-300/28 bg-sky-500/10 text-sky-100";
  }

  if (style === 2) {
    return primary
      ? "border-aqua/35 bg-aqua/12 text-aqua"
      : "border-aqua/20 bg-aqua/8 text-[#a6f1ec]";
  }

  if (style === 1) {
    return primary
      ? "border-gold/32 bg-gold/12 text-gold"
      : "border-gold/20 bg-gold/8 text-[#f8d38b]";
  }

  return primary
    ? "border-white/16 bg-white/[0.07] text-white"
    : "border-white/10 bg-white/[0.05] text-slate-200";
}

export function getTierBadgeClass(tier: "S" | "A" | "B" | "C") {
  if (tier === "S") {
    return "border-aqua/35 bg-[linear-gradient(180deg,rgba(74,215,209,0.3),rgba(10,24,30,0.72))] text-aqua";
  }

  if (tier === "A") {
    return "border-gold/35 bg-[linear-gradient(180deg,rgba(246,182,78,0.26),rgba(25,16,10,0.72))] text-gold";
  }

  if (tier === "B") {
    return "border-white/18 bg-[linear-gradient(180deg,rgba(148,163,184,0.2),rgba(16,22,28,0.72))] text-slate-100";
  }

  return "border-rose-300/20 bg-[linear-gradient(180deg,rgba(251,113,133,0.18),rgba(24,14,18,0.7))] text-rose-100";
}
