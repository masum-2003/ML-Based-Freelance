import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import CountUp from "react-countup";
import {
  FaArrowDown,
  FaArrowRight,
  FaArrowUp,
  FaBan,
  FaBrain,
  FaCheck,
  FaExclamationTriangle,
  FaFlag,
  FaGavel,
  FaRobot,
  FaSearch,
  FaShieldAlt,
  FaTimes,
  FaUnlock,
  FaUserCheck,
} from "react-icons/fa";
import Swal from "sweetalert2";
import apiClient, { isAxiosError } from "../../lib/apiClient";
import { REPORT_CATEGORIES, categoryLabel } from "../../lib/reportCategories";
import type { UserReport } from "../shared/MyReports";

type Level = "high" | "medium" | "low";

interface QueueItem {
  report: UserReport;
  risk_score: number;
  risk_level: Level;
  suggested_action: "dismiss" | "warn" | "suspend";
  predicted_category: string;
  category_confidence: number;
  total_reports: number;
  top_signals: string[];
}

interface ModelInfo {
  classifier: string;
  anomaly_model: string;
  risk_model: string;
  verified_reports: number;
  synthetic_samples: number;
  classifier_labelled_reports: number;
  classifier_synthetic_texts: number;
}

interface QueueResponse {
  summary: { open: number; investigating: number; resolved: number; high_risk_open: number; suspended_users: number };
  model_info: ModelInfo;
  items: QueueItem[];
}

interface Signal {
  code: string;
  message: string;
  severity: number;
}

interface Analysis {
  risk_score: number;
  risk_level: Level;
  recommendation: string;
  suggested_action: "dismiss" | "warn" | "suspend";
  supervised_score: number;
  anomaly_score: number;
  rule_score: number;
  signals: Signal[];
  features: Record<string, number | boolean>;
  category: {
    predicted: string;
    confidence: number;
    probabilities: Record<string, number>;
    reported_as: string;
    matches_reporter: boolean;
  };
  reporter: { reports_filed: number; confirmed: number; dismissed: number; credibility: number };
}

interface Detail {
  report: UserReport;
  analysis: Analysis;
  reported_user: {
    id: number;
    name: string;
    email: string;
    role: string;
    created_at: string | null;
    is_verified: boolean;
    is_suspended: boolean;
    warning_count: number;
  } | null;
  reporter: { id: number; name: string; email: string; role: string } | null;
  other_reports: UserReport[];
}

const LEVEL_STYLE: Record<Level, { text: string; badge: string; ring: string; stroke: string; title: string }> = {
  high: { text: "text-rose-600", badge: "bg-rose-50 text-rose-700 border-rose-200", ring: "ring-rose-200", stroke: "#e11d48", title: "High Risk — Review Required" },
  medium: { text: "text-amber-600", badge: "bg-amber-50 text-amber-700 border-amber-200", ring: "ring-amber-200", stroke: "var(--color-amber-500)", title: "Medium Risk — Investigate" },
  low: { text: "text-emerald-600", badge: "bg-emerald-50 text-emerald-700 border-emerald-200", ring: "ring-emerald-200", stroke: "#10b981", title: "Low Risk — Likely Safe" },
};

const STATUS_STYLE: Record<string, string> = {
  open: "bg-sky-50 text-sky-700 border-sky-200",
  investigating: "bg-violet-50 text-violet-700 border-violet-200",
  resolved: "bg-slate-100 text-slate-600 border-slate-200",
};
const STATUS_LABEL: Record<string, string> = { open: "Open", investigating: "Under Investigation", resolved: "Resolved" };

const FEATURE_LABELS: [string, string, (v: number | boolean) => string][] = [
  ["total_reports", "Total reports", (v) => String(v)],
  ["unique_reporters", "Different reporters", (v) => String(v)],
  ["previous_confirmed_reports", "Previous confirmed reports", (v) => String(v)],
  ["previous_dismissed_reports", "Previous dismissed reports", (v) => String(v)],
  ["account_age_days", "Account age", (v) => `${Math.round(Number(v))} days`],
  ["job_posting_frequency", "Job posting frequency", (v) => `${v} / month`],
  ["completed_jobs", "Completed jobs", (v) => String(v)],
  ["transaction_count", "Transactions", (v) => String(v)],
  ["message_spam_score", "Message spam score", (v) => Number(v).toFixed(2)],
  ["complaint_similarity", "Complaint similarity", (v) => `${Math.round(Number(v) * 100)}%`],
  ["reporter_credibility", "Reporter credibility", (v) => `${Math.round(Number(v) * 100)}%`],
  ["lookalike_accounts", "Look-alike accounts", (v) => String(v)],
  ["previous_violation", "Previous violation", (v) => (v ? "Yes" : "No")],
  ["profile_risk", "Profile fraud score", (v) => `${v}/100`],
];

const authHeaders = () => ({ headers: { Authorization: `Bearer ${localStorage.getItem("access_token")}` } });
const errorText = (err: unknown, fallback: string) =>
  isAxiosError(err) && typeof err.response?.data?.detail === "string" ? err.response.data.detail : fallback;
const timeAgo = (value: string | null) => {
  if (!value) return "";
  const hours = (Date.now() - new Date(value).getTime()) / 3_600_000;
  if (hours < 1) return "just now";
  if (hours < 24) return `${Math.round(hours)}h ago`;
  return `${Math.round(hours / 24)}d ago`;
};

/* ── Small visual pieces ──────────────────────────────────────────────────── */

function RiskGauge({ score, level, size = 160 }: { score: number; level: Level; size?: number }) {
  const radius = 64;
  const circumference = Math.PI * radius; // half circle
  return (
    <div className="relative" style={{ width: size, height: size * 0.62 }}>
      <svg viewBox="0 0 160 96" className="w-full h-full">
        <path d="M 16 88 A 64 64 0 0 1 144 88" fill="none" stroke="#f1f5f9" strokeWidth="14" strokeLinecap="round" />
        <motion.path
          d="M 16 88 A 64 64 0 0 1 144 88"
          fill="none"
          stroke={LEVEL_STYLE[level].stroke}
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: circumference * (1 - score / 100) }}
          transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <div className="absolute inset-x-0 bottom-0 text-center">
        <p className={`text-4xl font-extrabold tabular-nums leading-none ${LEVEL_STYLE[level].text}`}>
          <CountUp end={score} duration={1.2} />
          <span className="text-base text-slate-400 font-semibold">/100</span>
        </p>
      </div>
    </div>
  );
}

function MiniRisk({ score, level }: { score: number; level: Level }) {
  const r = 18;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative w-12 h-12 shrink-0">
      <svg viewBox="0 0 44 44" className="w-full h-full -rotate-90">
        <circle cx="22" cy="22" r={r} fill="none" stroke="#f1f5f9" strokeWidth="5" />
        <motion.circle
          cx="22" cy="22" r={r} fill="none" stroke={LEVEL_STYLE[level].stroke} strokeWidth="5" strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - score / 100) }}
          transition={{ duration: 0.9 }}
        />
      </svg>
      <span className={`absolute inset-0 flex items-center justify-center text-xs font-bold ${LEVEL_STYLE[level].text}`}>{score}</span>
    </div>
  );
}

function ScoreBar({ label, sub, value, color, delay }: { label: string; sub: string; value: number; color: string; delay: number }) {
  return (
    <div>
      <div className="flex items-baseline justify-between text-xs mb-1">
        <span className="font-medium text-slate-600">{label} <span className="text-slate-400 font-normal">· {sub}</span></span>
        <span className="font-semibold text-slate-800 tabular-nums">{value}</span>
      </div>
      <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
        <motion.div className={`h-full rounded-full ${color}`} initial={{ width: 0 }} animate={{ width: `${value}%` }} transition={{ delay, duration: 0.8 }} />
      </div>
    </div>
  );
}

const PIPELINE = ["User Reports", "Feature Extraction", "ML Models", "Risk Prediction", "Admin Review", "Final Action"];

function Pipeline({ info }: { info: ModelInfo }) {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-5 text-white">
      <div className="absolute inset-0 opacity-[0.07] pointer-events-none" style={{ backgroundImage: "radial-gradient(circle, white 1px, transparent 1px)", backgroundSize: "20px 20px" }} />
      <div className="relative flex items-center gap-2 mb-4">
        <FaBrain className="text-indigo-300" />
        <h3 className="text-sm font-semibold">How the ML helps</h3>
        <span className="text-[11px] text-slate-400">It ranks and explains reports. The admin makes every decision.</span>
      </div>
      <div className="relative flex flex-wrap items-center gap-y-3">
        {PIPELINE.map((step, i) => (
          <div key={step} className="flex items-center">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 * i }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                i === 2 || i === 3 ? "bg-indigo-500/25 border-indigo-400/40 text-indigo-100" : "bg-white/5 border-white/10 text-slate-200"
              }`}
            >
              {step}
            </motion.div>
            {i < PIPELINE.length - 1 && (
              <div className="relative w-8 h-px bg-white/15 mx-1 overflow-hidden">
                <motion.span
                  className="absolute top-[-2px] w-1.5 h-1.5 rounded-full bg-amber-300"
                  animate={{ x: [-6, 32] }}
                  transition={{ duration: 1.4, repeat: Infinity, delay: i * 0.25, ease: "easeInOut" }}
                />
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="relative grid grid-cols-1 md:grid-cols-3 gap-3 mt-4">
        {[
          { title: "1 · Report classification", model: info.classifier, note: `${info.classifier_synthetic_texts} sample texts + ${info.classifier_labelled_reports} admin-labelled reports` },
          { title: "2 · Suspicious activity", model: info.anomaly_model, note: "Unusual report bursts, posting and messaging" },
          { title: "3 · Fraud risk prediction", model: info.risk_model, note: `${info.verified_reports} admin-verified reports + ${info.synthetic_samples} bootstrap rows` },
        ].map((m) => (
          <div key={m.title} className="rounded-xl bg-white/5 border border-white/10 p-3">
            <p className="text-[11px] text-slate-400">{m.title}</p>
            <p className="text-sm font-semibold text-white">{m.model}</p>
            <p className="text-[11px] text-slate-400 mt-0.5">{m.note}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── Detail drawer ────────────────────────────────────────────────────────── */

function ReportDrawer({ reportId, onClose, onChanged }: { reportId: number; onClose: () => void; onChanged: () => void }) {
  const [detail, setDetail] = useState<Detail | null>(null);
  const [note, setNote] = useState("");
  const [finalCategory, setFinalCategory] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await apiClient.get<Detail>(`/admin/reports/${reportId}`, authHeaders());
      setDetail(res.data);
      setFinalCategory(res.data.report.final_category ?? res.data.analysis.category.predicted ?? res.data.report.category);
    } catch (err) {
      Swal.fire({ icon: "error", title: "Could not load report", text: errorText(err, "Please try again.") });
      onClose();
    }
  }, [reportId, onClose]);

  useEffect(() => {
    load();
  }, [load]);

  const investigate = async () => {
    setBusy(true);
    try {
      await apiClient.put(`/admin/reports/${reportId}/investigate`, {}, authHeaders());
      await load();
      onChanged();
    } finally {
      setBusy(false);
    }
  };

  const decide = async (action: "dismiss" | "warn" | "suspend") => {
    const name = detail?.reported_user?.name ?? "this user";
    const text = {
      dismiss: "The report will be closed with no action against the user.",
      warn: `${name} will receive a warning. The report is recorded as confirmed.`,
      suspend: `${name} will be suspended and can no longer sign in. The report is recorded as confirmed.`,
    }[action];
    const confirm = await Swal.fire({
      icon: action === "suspend" ? "warning" : "question",
      title: `${action[0].toUpperCase()}${action.slice(1)} this report?`,
      text,
      showCancelButton: true,
      confirmButtonText: action[0].toUpperCase() + action.slice(1),
      confirmButtonColor: action === "suspend" ? "#e11d48" : action === "warn" ? "#e54a22" : "#0c9284",
    });
    if (!confirm.isConfirmed) return;
    setBusy(true);
    try {
      await apiClient.post(`/admin/reports/${reportId}/decision`, { action, note: note || null, final_category: finalCategory || null }, authHeaders());
      Swal.fire({ icon: "success", title: "Decision saved", text: "The risk model will learn from this decision.", timer: 1800, showConfirmButton: false });
      await load();
      onChanged();
    } catch (err) {
      Swal.fire({ icon: "error", title: "Could not save decision", text: errorText(err, "Please try again.") });
    } finally {
      setBusy(false);
    }
  };

  const unsuspend = async () => {
    if (!detail?.reported_user) return;
    setBusy(true);
    try {
      await apiClient.put(`/admin/users/${detail.reported_user.id}/unsuspend`, {}, authHeaders());
      await load();
      onChanged();
    } finally {
      setBusy(false);
    }
  };

  const a = detail?.analysis;
  const style = a ? LEVEL_STYLE[a.risk_level] : null;

  return (
    <motion.div
      className="fixed inset-0 z-[900] bg-slate-900/40 backdrop-blur-sm flex justify-end"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.aside
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={{ type: "spring", stiffness: 260, damping: 30 }}
        className="w-full max-w-2xl h-full bg-slate-50 shadow-2xl overflow-y-auto"
      >
        {!detail || !a || !style ? (
          <div className="h-full flex items-center justify-center">
            <div className="flex flex-col items-center gap-3 text-slate-400">
              <FaRobot className="animate-bounce text-indigo-400" size={28} />
              <p className="text-sm">Analysing report…</p>
            </div>
          </div>
        ) : (
          <div className="p-6 space-y-5">
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs text-slate-400">Submitted {timeAgo(detail.report.created_at)} by {detail.report.reporter_name}</p>
                <h2 className="text-2xl font-bold text-slate-800">Report #{detail.report.id}</h2>
                <span className={`inline-block mt-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${STATUS_STYLE[detail.report.status]}`}>
                  {STATUS_LABEL[detail.report.status]}
                </span>
              </div>
              <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-white cursor-pointer">
                <FaTimes />
              </button>
            </div>

            {/* People */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className={`bg-white rounded-2xl border border-slate-200 p-4 ring-4 ${style.ring}`}>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Reported user</p>
                <p className="font-semibold text-slate-800 mt-1">{detail.reported_user?.name}</p>
                <p className="text-xs text-slate-500"><span className="capitalize">{detail.reported_user?.role}</span> · {detail.reported_user?.email}</p>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {detail.reported_user?.is_suspended && <span className="text-[10px] font-semibold bg-rose-600 text-white px-2 py-0.5 rounded-full">Suspended</span>}
                  {!!detail.reported_user?.warning_count && (
                    <span className="text-[10px] font-semibold bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">{detail.reported_user.warning_count} warning(s)</span>
                  )}
                  {!detail.reported_user?.is_verified && <span className="text-[10px] font-semibold bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full">Email not verified</span>}
                </div>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Reporter</p>
                <p className="font-semibold text-slate-800 mt-1">{detail.reporter?.name}</p>
                <p className="text-xs text-slate-500 capitalize">{detail.reporter?.role}</p>
                <p className="text-xs text-slate-500 mt-2">
                  {a.reporter.reports_filed} report(s) filed · {a.reporter.confirmed} confirmed · {a.reporter.dismissed} dismissed
                </p>
                <div className="mt-1.5 flex items-center gap-2">
                  <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                    <motion.div className="h-full bg-indigo-500" initial={{ width: 0 }} animate={{ width: `${a.reporter.credibility}%` }} transition={{ duration: 0.8 }} />
                  </div>
                  <span className="text-[11px] text-slate-500">credibility {a.reporter.credibility}%</span>
                </div>
              </div>
            </div>

            {/* Complaint */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4">
              <div className="flex items-center justify-between gap-2 mb-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Complaint</p>
                <span className="text-[11px] font-semibold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full">Reported as {categoryLabel(detail.report.category)}</span>
              </div>
              {detail.report.job_title && <p className="text-xs text-slate-500 mb-1">Related job: <b>{detail.report.job_title}</b></p>}
              <p className="text-sm text-slate-700 leading-relaxed">{detail.report.description}</p>
              {detail.report.evidence && (
                <p className="mt-2 text-xs text-slate-600 bg-slate-50 border border-slate-100 rounded-lg px-3 py-2">
                  <b>Evidence:</b> {detail.report.evidence}
                </p>
              )}
            </div>

            {/* ML analysis */}
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-2">
                <FaBrain className="text-indigo-500" />
                <h3 className="text-sm font-semibold text-slate-800">ML Analysis</h3>
              </div>
              <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-5 items-center">
                <div className="flex flex-col items-center">
                  <p className="text-xs text-slate-400 mb-1">Fraud Risk Score</p>
                  <RiskGauge score={a.risk_score} level={a.risk_level} />
                  <p className={`mt-2 text-sm font-bold ${style.text} flex items-center gap-1.5`}>
                    {a.risk_level === "low" ? <FaUserCheck /> : <FaExclamationTriangle />} {style.title}
                  </p>
                </div>
                <div className="space-y-3">
                  <ScoreBar label="Fraud prediction" sub="XGBoost" value={a.supervised_score} color="bg-rose-500" delay={0.2} />
                  <ScoreBar label="Unusual activity" sub="Isolation Forest" value={a.anomaly_score} color="bg-violet-500" delay={0.35} />
                  <ScoreBar label="Rule signals" sub="explainable checks" value={a.rule_score} color="bg-amber-500" delay={0.5} />
                </div>
              </div>

              {/* Report type */}
              <div className="px-4 pb-4">
                <p className="text-xs font-semibold text-slate-600 mb-2 flex items-center gap-1.5">
                  <FaRobot className="text-indigo-500" /> Report type (TF-IDF + Logistic Regression):{" "}
                  <span className="text-indigo-700">{categoryLabel(a.category.predicted)}</span>
                  {!a.category.matches_reporter && (
                    <span className="text-[10px] font-medium text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">differs from reporter's choice</span>
                  )}
                </p>
                <div className="space-y-1.5">
                  {Object.entries(a.category.probabilities).map(([cat, p], i) => (
                    <div key={cat} className="flex items-center gap-2 text-xs">
                      <span className="w-24 text-slate-500">{categoryLabel(cat)}</span>
                      <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                        <motion.div
                          className={`h-full rounded-full ${i === 0 ? "bg-indigo-500" : "bg-slate-300"}`}
                          initial={{ width: 0 }}
                          animate={{ width: `${p}%` }}
                          transition={{ delay: 0.3 + i * 0.08, duration: 0.6 }}
                        />
                      </div>
                      <span className="w-9 text-right tabular-nums text-slate-600">{p}%</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Signals */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4">
              <h3 className="text-sm font-semibold text-slate-800 mb-3">Detected Signals</h3>
              {a.signals.length === 0 ? (
                <p className="text-sm text-slate-400">No notable signals.</p>
              ) : (
                <ul className="space-y-2">
                  {a.signals.map((s) => (
                    <li
                      key={s.code}
                      className={`flex items-start gap-2.5 text-sm px-3 py-2 rounded-lg ${
                        s.severity > 0 ? "bg-rose-50/60 text-rose-800" : "bg-emerald-50/70 text-emerald-800"
                      }`}
                    >
                      {s.severity > 0 ? <FaArrowUp className="mt-1 shrink-0" size={10} /> : <FaArrowDown className="mt-1 shrink-0" size={10} />}
                      <span className="flex-1">{s.message}</span>
                      <span className="text-[10px] font-semibold opacity-70 shrink-0">{s.severity > 0 ? "raises risk" : "lowers risk"}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Features */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4">
              <h3 className="text-sm font-semibold text-slate-800 mb-3">Features used by the model</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {FEATURE_LABELS.filter(([key]) => key in a.features).map(([key, label, fmt]) => (
                  <div key={key} className="rounded-lg bg-slate-50 border border-slate-100 px-3 py-2">
                    <p className="text-[10px] text-slate-400">{label}</p>
                    <p className="text-sm font-semibold text-slate-800">{fmt(a.features[key])}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Other reports */}
            {detail.other_reports.length > 0 && (
              <div className="bg-white rounded-2xl border border-slate-200 p-4">
                <h3 className="text-sm font-semibold text-slate-800 mb-3">Other reports against {detail.reported_user?.name} ({detail.other_reports.length})</h3>
                <ul className="space-y-2">
                  {detail.other_reports.map((r) => (
                    <li key={r.id} className="text-xs border border-slate-100 rounded-lg px-3 py-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-700">#{r.id} · {r.reporter_name} · {categoryLabel(r.category)}</span>
                        <span className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold ${STATUS_STYLE[r.status]}`}>
                          {r.status === "resolved" ? `Resolved: ${r.admin_action}` : STATUS_LABEL[r.status]}
                        </span>
                      </div>
                      <p className="text-slate-500 mt-1 line-clamp-2">{r.description}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Decision */}
            <div className="bg-white rounded-2xl border-2 border-indigo-100 p-4 space-y-3">
              <div className="flex items-center gap-2">
                <FaGavel className="text-indigo-600" />
                <h3 className="text-sm font-semibold text-slate-800">Admin Decision</h3>
              </div>
              <p className="text-xs text-slate-500 bg-indigo-50/60 rounded-lg px-3 py-2">
                <FaRobot className="inline mr-1 text-indigo-500" />
                ML only gives a recommendation: <b>{a.recommendation}</b> The final decision is yours.
              </p>

              {detail.report.status === "resolved" ? (
                <div className="text-sm space-y-2">
                  <p>
                    Decision: <b className="capitalize">{detail.report.admin_action}</b>
                    {detail.report.final_category && <> · Type: <b>{categoryLabel(detail.report.final_category)}</b></>}
                  </p>
                  {detail.report.admin_note && <p className="text-slate-600">Note: {detail.report.admin_note}</p>}
                  {detail.reported_user?.is_suspended && (
                    <button
                      onClick={unsuspend}
                      disabled={busy}
                      className="inline-flex items-center gap-2 text-xs font-semibold px-3 py-2 rounded-lg bg-slate-800 text-white cursor-pointer disabled:opacity-50"
                    >
                      <FaUnlock /> Lift suspension
                    </button>
                  )}
                </div>
              ) : (
                <>
                  {detail.report.status === "open" && (
                    <button
                      onClick={investigate}
                      disabled={busy}
                      className="inline-flex items-center gap-2 text-xs font-semibold px-3 py-2 rounded-lg bg-violet-50 text-violet-700 border border-violet-200 hover:bg-violet-100 cursor-pointer disabled:opacity-50"
                    >
                      <FaSearch size={11} /> Mark as under investigation
                    </button>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="text-xs text-slate-500">
                      Confirmed report type
                      <select
                        value={finalCategory}
                        onChange={(e) => setFinalCategory(e.target.value)}
                        className="w-full mt-1 p-2 border border-slate-200 rounded-lg text-sm"
                      >
                        {REPORT_CATEGORIES.map((c) => (
                          <option key={c.value} value={c.value}>{c.label}</option>
                        ))}
                      </select>
                    </label>
                    <label className="text-xs text-slate-500">
                      Note (internal)
                      <input
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="What did you find?"
                        className="w-full mt-1 p-2 border border-slate-200 rounded-lg text-sm"
                      />
                    </label>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    {([
                      { action: "dismiss", label: "Dismiss", icon: <FaCheck />, cls: "bg-white border border-slate-300 text-slate-700 hover:bg-slate-50" },
                      { action: "warn", label: "Warn", icon: <FaExclamationTriangle />, cls: "bg-amber-500 hover:bg-amber-600 text-white" },
                      { action: "suspend", label: "Suspend", icon: <FaBan />, cls: "bg-rose-600 hover:bg-rose-700 text-white" },
                    ] as const).map((b) => (
                      <button
                        key={b.action}
                        onClick={() => decide(b.action)}
                        disabled={busy}
                        className={`relative inline-flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold cursor-pointer disabled:opacity-50 ${b.cls} ${
                          a.suggested_action === b.action ? "ring-4 ring-indigo-200" : ""
                        }`}
                      >
                        {b.icon} {b.label}
                        {a.suggested_action === b.action && (
                          <span className="absolute -top-2 -right-2 text-[9px] font-bold bg-indigo-600 text-white px-1.5 py-0.5 rounded-full shadow">
                            ML pick
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </motion.aside>
    </motion.div>
  );
}

/* ── Page ─────────────────────────────────────────────────────────────────── */

const TABS = [
  { key: "review", label: "Needs review" },
  { key: "resolved", label: "Resolved" },
  { key: "all", label: "All" },
] as const;

export default function AdminReports() {
  const [data, setData] = useState<QueueResponse | null>(null);
  const [tab, setTab] = useState<(typeof TABS)[number]["key"]>("review");
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await apiClient.get<QueueResponse>("/admin/reports/", authHeaders());
      setData(res.data);
    } catch (err) {
      Swal.fire({ icon: "error", title: "Could not load reports", text: errorText(err, "Please try again.") });
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const items = useMemo(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();
    return data.items.filter((i) => {
      const inTab =
        tab === "all" || (tab === "resolved" ? i.report.status === "resolved" : i.report.status !== "resolved");
      const inSearch =
        !q ||
        (i.report.reported_user_name ?? "").toLowerCase().includes(q) ||
        (i.report.reporter_name ?? "").toLowerCase().includes(q) ||
        i.report.description.toLowerCase().includes(q);
      return inTab && inSearch;
    });
  }, [data, tab, query]);

  const closeDrawer = useCallback(() => setOpenId(null), []);

  if (!data) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-3 text-slate-400">
        <FaRobot className="animate-bounce text-indigo-400" size={30} />
        <p className="text-sm">Training the models and scoring reports…</p>
      </div>
    );
  }

  return (
    <section className="max-w-6xl mx-auto space-y-6">
      {/* Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: "Open", value: data.summary.open, icon: <FaFlag />, tone: "bg-sky-50 text-sky-600" },
          { label: "Under investigation", value: data.summary.investigating, icon: <FaSearch />, tone: "bg-violet-50 text-violet-600" },
          { label: "High risk (unresolved)", value: data.summary.high_risk_open, icon: <FaExclamationTriangle />, tone: "bg-rose-50 text-rose-600" },
          { label: "Resolved", value: data.summary.resolved, icon: <FaCheck />, tone: "bg-emerald-50 text-emerald-600" },
          { label: "Suspended users", value: data.summary.suspended_users, icon: <FaBan />, tone: "bg-slate-100 text-slate-600" },
        ].map((s) => (
          <div key={s.label} className="bg-white rounded-2xl border border-slate-200 p-4">
            <span className={`w-9 h-9 rounded-xl flex items-center justify-center ${s.tone}`}>{s.icon}</span>
            <p className="text-2xl font-bold text-slate-800 mt-3 tabular-nums">
              <CountUp end={s.value} duration={1.2} />
            </p>
            <p className="text-xs text-slate-500">{s.label}</p>
          </div>
        ))}
      </div>

      <Pipeline info={data.model_info} />

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex gap-1 bg-white border border-slate-200 rounded-xl p-1 w-fit">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`relative px-4 py-1.5 text-sm rounded-lg cursor-pointer ${tab === t.key ? "text-white" : "text-slate-500 hover:text-slate-700"}`}
            >
              {tab === t.key && (
                <motion.span layoutId="report-tab" className="absolute inset-0 rounded-lg bg-indigo-600" transition={{ type: "spring", stiffness: 400, damping: 32 }} />
              )}
              <span className="relative">{t.label}</span>
            </button>
          ))}
        </div>
        <div className="relative sm:w-72">
          <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-300" size={13} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search user or text…"
            className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
        </div>
      </div>

      {/* Queue */}
      {items.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 py-14 text-center">
          <FaShieldAlt className="mx-auto text-slate-200 mb-3" size={34} />
          <p className="text-slate-500">No reports here.</p>
        </div>
      ) : (
        <div className="space-y-3">
          <AnimatePresence initial={false}>
            {items.map((item, index) => {
              const r = item.report;
              const style = LEVEL_STYLE[item.risk_level];
              return (
                <motion.button
                  key={r.id}
                  layout
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ delay: Math.min(index, 10) * 0.04 }}
                  onClick={() => setOpenId(r.id)}
                  className="group w-full text-left bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-4 lift-card cursor-pointer"
                >
                  {r.status !== "resolved" && (
                    <span className="hidden sm:flex w-7 text-xs font-bold text-slate-300 group-hover:text-indigo-400">#{index + 1}</span>
                  )}
                  <MiniRisk score={item.risk_score} level={item.risk_level} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-slate-800">{r.reported_user_name}</span>
                      <span className="text-[11px] text-slate-400 capitalize">{r.reported_user_role}</span>
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${style.badge}`}>{item.risk_level.toUpperCase()}</span>
                      <span className="text-[10px] font-semibold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full">{categoryLabel(r.category)}</span>
                      {item.predicted_category !== r.category && item.predicted_category !== "other" && (
                        <span className="text-[10px] font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full">
                          <FaRobot className="inline mr-1" size={9} />ML: {categoryLabel(item.predicted_category)}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 truncate mt-0.5">
                      #{r.id} · by {r.reporter_name} · {timeAgo(r.created_at)} · {item.total_reports} report(s) against this user
                    </p>
                    {item.top_signals.length > 0 && (
                      <p className="text-[11px] text-slate-400 truncate mt-0.5">⚑ {item.top_signals.join(" · ")}</p>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${STATUS_STYLE[r.status]}`}>
                      {r.status === "resolved" ? `Resolved · ${r.admin_action}` : STATUS_LABEL[r.status]}
                    </span>
                    <FaArrowRight className="text-slate-300 group-hover:text-indigo-500 group-hover:translate-x-1 transition-all" size={12} />
                  </div>
                </motion.button>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      {createPortal(
        <AnimatePresence>
          {openId !== null && <ReportDrawer key={openId} reportId={openId} onClose={closeDrawer} onChanged={load} />}
        </AnimatePresence>,
        document.body
      )}
    </section>
  );
}
