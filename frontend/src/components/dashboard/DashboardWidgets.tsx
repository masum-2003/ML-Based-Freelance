import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import CountUp from "react-countup";
import Tilt from "../Tilt";

/* ── Hero banner with rotating tips ───────────────────────────────────────── */

interface HeroAction {
  label: string;
  icon: ReactNode;
  onClick: () => void;
  primary?: boolean;
}

export function DashboardHero({
  title,
  subtitle,
  tips,
  actions,
  icons,
}: {
  title: string;
  subtitle: string;
  tips: string[];
  actions: HeroAction[];
  /** Small icons that float around the right side of the banner. */
  icons: ReactNode[];
}) {
  const [tip, setTip] = useState(0);
  useEffect(() => {
    if (tips.length < 2) return;
    const id = setInterval(() => setTip((t) => (t + 1) % tips.length), 4500);
    return () => clearInterval(id);
  }, [tips.length]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-700 via-indigo-500 to-violet-600 gradient-pan p-7 md:p-8 text-white shadow-xl shadow-indigo-600/20"
    >
      {/* Decorative shapes */}
      <div className="absolute -right-16 -top-20 w-72 h-72 rounded-full border-[36px] border-white/10 pointer-events-none" />
      <div className="absolute right-40 -bottom-24 w-56 h-56 rounded-full bg-amber-400/25 blur-3xl pointer-events-none" />
      <div className="absolute inset-0 opacity-[0.08] pointer-events-none" style={{ backgroundImage: "radial-gradient(circle, white 1px, transparent 1px)", backgroundSize: "22px 22px" }} />

      {/* Spinning glass cube with the page's icons, plus orbiting dots */}
      <div className="hidden md:flex absolute right-16 top-1/2 -translate-y-1/2 w-48 h-48 items-center justify-center pointer-events-none" style={{ perspective: 700 }} aria-hidden="true">
        <div className="cube-3d">
          {[...icons.slice(0, 4), <span key="c" className="font-black text-2xl">C</span>, icons[0]].map((icon, i) => (
            <span key={i}>{icon}</span>
          ))}
        </div>
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            className="absolute w-2.5 h-2.5 rounded-full bg-amber-300 shadow-[0_0_12px_rgba(255,175,154,0.9)]"
            animate={{ rotate: 360 }}
            transition={{ duration: 6 + i * 2, repeat: Infinity, ease: "linear", delay: i * 0.7 }}
            style={{ originX: `${-60 - i * 10}px`, originY: "0px", left: "50%", top: "50%", x: 70 + i * 10 }}
          />
        ))}
        <div className="absolute bottom-0 w-28 h-5 rounded-[50%] bg-black/20 blur-md" />
      </div>

      <div className="relative md:max-w-[60%]">
        <h1 className="text-2xl md:text-3xl font-bold mb-1">{title}</h1>
        <p className="text-indigo-50/90 text-sm">{subtitle}</p>

        {/* Rotating tip */}
        <div className="mt-4 h-9 flex items-center">
          <AnimatePresence mode="wait">
            <motion.p
              key={tip}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.35 }}
              className="inline-flex items-center gap-2 text-xs font-medium bg-white/15 border border-white/20 backdrop-blur-sm rounded-full px-3.5 py-1.5"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-amber-300 animate-pulse" />
              {tips[tip]}
            </motion.p>
          </AnimatePresence>
        </div>

        <div className="flex flex-wrap gap-3 mt-5">
          {actions.map((a) => (
            <button
              key={a.label}
              type="button"
              onClick={a.onClick}
              className={`group inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer hover:-translate-y-0.5 ${
                a.primary
                  ? "btn-shine bg-white text-indigo-700 shadow-lg shadow-indigo-900/20 hover:shadow-xl"
                  : "bg-white/10 border border-white/25 text-white hover:bg-white/20"
              }`}
            >
              <span className="transition-transform group-hover:scale-110">{a.icon}</span>
              {a.label}
            </button>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

/* ── Stat card with counting number ───────────────────────────────────────── */

const TONES = [
  { tile: "bg-indigo-50 text-indigo-600", bar: "from-indigo-500 to-indigo-300" },
  { tile: "bg-violet-50 text-violet-600", bar: "from-violet-500 to-violet-300" },
  { tile: "bg-amber-50 text-amber-600", bar: "from-amber-500 to-amber-300" },
  { tile: "bg-emerald-50 text-emerald-600", bar: "from-emerald-500 to-emerald-300" },
];

export function StatCard({
  index,
  icon,
  label,
  value,
  prefix = "",
  decimals = 0,
  hint,
  onClick,
}: {
  index: number;
  icon: ReactNode;
  label: string;
  value: number;
  prefix?: string;
  decimals?: number;
  hint?: string;
  onClick?: () => void;
}) {
  const tone = TONES[index % TONES.length];
  return (
    <motion.div
      initial={{ opacity: 0, y: 30, rotateX: -40 }}
      animate={{ opacity: 1, y: 0, rotateX: 0 }}
      transition={{ delay: 0.1 + index * 0.08, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      style={{ transformPerspective: 900 }}
      onClick={onClick}
      className={onClick ? "cursor-pointer" : ""}
    >
    <Tilt max={8} className="group relative overflow-hidden bg-white rounded-2xl border border-slate-200 p-5">
      <div className={`absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r ${tone.bar} scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-500`} />
      <div className="flex items-start justify-between">
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6 ${tone.tile}`}>
          {icon}
        </div>
        {hint && <span className="text-[10px] font-semibold text-slate-400 bg-slate-50 border border-slate-100 px-2 py-0.5 rounded-full">{hint}</span>}
      </div>
      <p className="mt-4 text-2xl font-bold text-slate-800 tabular-nums">
        <CountUp end={value} duration={1.6} decimals={decimals} prefix={prefix} separator="," />
      </p>
      <p className="text-xs text-slate-500 mt-0.5">{label}</p>
    </Tilt>
    </motion.div>
  );
}

/* ── Panel wrapper ────────────────────────────────────────────────────────── */

export function Panel({
  title,
  icon,
  action,
  children,
  delay = 0.3,
  className = "",
}: {
  title: string;
  icon?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.45 }}
      className={`bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden ${className}`}
    >
      <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
        <h3 className="font-semibold text-slate-800 text-sm flex items-center gap-2">
          {icon && <span className="text-indigo-500">{icon}</span>}
          {title}
        </h3>
        {action}
      </div>
      {children}
    </motion.div>
  );
}

/* ── Animated horizontal bars ─────────────────────────────────────────────── */

const BAR_COLORS = ["bg-indigo-500", "bg-violet-500", "bg-amber-500", "bg-emerald-500", "bg-rose-500", "bg-sky-500"];

export function BarList({ items, empty }: { items: { label: string; value: number }[]; empty: string }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  if (items.length === 0) return <p className="text-sm text-slate-400 text-center py-6">{empty}</p>;
  return (
    <ul className="space-y-3.5">
      {items.map((item, i) => (
        <li key={item.label}>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="font-medium text-slate-600 capitalize">{item.label}</span>
            <span className="font-semibold text-slate-800 tabular-nums">{item.value}</span>
          </div>
          <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
            <motion.div
              className={`h-full rounded-full ${BAR_COLORS[i % BAR_COLORS.length]}`}
              initial={{ width: 0 }}
              animate={{ width: `${(item.value / max) * 100}%` }}
              transition={{ delay: 0.4 + i * 0.1, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

/* ── Animated donut chart ─────────────────────────────────────────────────── */

const DONUT_COLORS = ["var(--color-indigo-500)", "var(--color-amber-500)", "var(--color-violet-500)", "var(--color-emerald-500)"];
const DOT_COLORS = ["bg-indigo-500", "bg-amber-500", "bg-violet-500", "bg-emerald-500"];

export function Donut({ segments, centerLabel }: { segments: { label: string; value: number }[]; centerLabel: string }) {
  const total = segments.reduce((sum, s) => sum + s.value, 0);
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;
  return (
    <div className="flex items-center gap-6">
      <div className="relative w-36 h-36 shrink-0">
        <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
          <circle cx="70" cy="70" r={radius} fill="none" stroke="#f1f5f9" strokeWidth="16" />
          {total > 0 &&
            segments.map((s, i) => {
              const length = (s.value / total) * circumference;
              const circle = (
                <motion.circle
                  key={s.label}
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke={DONUT_COLORS[i % DONUT_COLORS.length]}
                  strokeWidth="16"
                  strokeLinecap="butt"
                  strokeDashoffset={-offset}
                  initial={{ strokeDasharray: `0 ${circumference}` }}
                  animate={{ strokeDasharray: `${length} ${circumference - length}` }}
                  transition={{ delay: 0.4 + i * 0.25, duration: 0.9, ease: "easeOut" }}
                />
              );
              offset += length;
              return circle;
            })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold text-slate-800 tabular-nums">
            <CountUp end={total} duration={1.4} />
          </span>
          <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">{centerLabel}</span>
        </div>
      </div>
      <ul className="space-y-2.5 flex-1">
        {segments.map((s, i) => (
          <li key={s.label} className="flex items-center gap-2 text-sm">
            <span className={`w-2.5 h-2.5 rounded-full ${DOT_COLORS[i % DOT_COLORS.length]}`} />
            <span className="text-slate-600 flex-1">{s.label}</span>
            <span className="font-semibold text-slate-800 tabular-nums">{s.value}</span>
            <span className="text-xs text-slate-400 w-10 text-right tabular-nums">{total ? Math.round((s.value / total) * 100) : 0}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
