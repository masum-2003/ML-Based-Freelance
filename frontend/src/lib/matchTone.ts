/** Colour scale shared by every match / success-probability score. */
export const matchTone = (percent: number) =>
  percent >= 75
    ? { bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-200", bar: "bg-emerald-500" }
    : percent >= 50
    ? { bg: "bg-indigo-50", text: "text-indigo-700", border: "border-indigo-200", bar: "bg-indigo-500" }
    : percent >= 30
    ? { bg: "bg-amber-50", text: "text-amber-700", border: "border-amber-200", bar: "bg-amber-500" }
    : { bg: "bg-slate-50", text: "text-slate-500", border: "border-slate-200", bar: "bg-slate-400" };
