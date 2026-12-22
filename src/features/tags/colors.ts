const TAG_DOT_CLASSES: Record<string, string> = {
  slate: "bg-slate-400",
  indigo: "bg-indigo-400",
  teal: "bg-teal-400",
  amber: "bg-amber-400",
  rose: "bg-rose-400",
  violet: "bg-violet-400",
};

/** Cor da tag é apenas um reforço visual: nome e contador sempre acompanham o ponto. */
export function tagDotClass(color?: string | null): string {
  return (color && TAG_DOT_CLASSES[color]) || "bg-[var(--border)]";
}
