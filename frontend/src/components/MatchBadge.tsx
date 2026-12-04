import { matchTone } from "../lib/matchTone";

interface MatchBadgeProps {
  /** 0–100 */
  percent: number;
  label?: string;
  size?: "sm" | "md";
}

const MatchBadge = ({ percent, label = "Match", size = "sm" }: MatchBadgeProps) => {
  const tone = matchTone(percent);
  const sizing = size === "md" ? "text-sm px-3 py-1" : "text-[11px] px-2 py-0.5";
  return (
    <span className={`inline-flex items-center gap-1 font-semibold rounded-full border shrink-0 ${tone.bg} ${tone.text} ${tone.border} ${sizing}`}>
      {percent}% {label}
    </span>
  );
};

export default MatchBadge;
