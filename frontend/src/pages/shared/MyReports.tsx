import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { FaCheck, FaFlag, FaGavel, FaHourglassHalf, FaPaperPlane } from "react-icons/fa";
import apiClient from "../../lib/apiClient";
import { categoryLabel } from "../../lib/reportCategories";

export interface UserReport {
  id: number;
  reporter_id: number;
  reported_user_id: number;
  job_id: number | null;
  category: string;
  description: string;
  evidence: string | null;
  status: "open" | "investigating" | "resolved";
  admin_action: "dismiss" | "warn" | "suspend" | null;
  admin_note: string | null;
  confirmed: boolean | null;
  final_category: string | null;
  created_at: string | null;
  resolved_at: string | null;
  reporter_name: string | null;
  reported_user_name: string | null;
  reported_user_role: string | null;
  job_title: string | null;
}

const STEPS = [
  { key: "open", label: "Submitted", icon: <FaPaperPlane size={11} /> },
  { key: "investigating", label: "Under review", icon: <FaHourglassHalf size={11} /> },
  { key: "resolved", label: "Resolved", icon: <FaGavel size={11} /> },
];

const OUTCOME: Record<string, { text: string; tone: string }> = {
  dismiss: { text: "Reviewed: no violation was found.", tone: "bg-slate-100 text-slate-600" },
  warn: { text: "Action taken: the user was warned.", tone: "bg-amber-50 text-amber-700" },
  suspend: { text: "Action taken: the account was suspended.", tone: "bg-rose-50 text-rose-700" },
};

const formatDate = (value: string | null) =>
  value ? new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "";

export default function MyReports() {
  const [reports, setReports] = useState<UserReport[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient
      .get<UserReport[]>("/reports/mine", {
        headers: { Authorization: `Bearer ${localStorage.getItem("access_token")}` },
      })
      .then((res) => setReports(res.data))
      .catch((err) => console.error("Failed to load reports", err))
      .finally(() => setLoading(false));
  }, []);

  const counts = {
    total: reports.length,
    pending: reports.filter((r) => r.status !== "resolved").length,
    actioned: reports.filter((r) => r.confirmed).length,
  };

  return (
    <section className="max-w-4xl mx-auto space-y-6">
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "Reports filed", value: counts.total, tone: "text-indigo-600 bg-indigo-50" },
          { label: "Waiting for review", value: counts.pending, tone: "text-amber-600 bg-amber-50" },
          { label: "Action taken", value: counts.actioned, tone: "text-emerald-600 bg-emerald-50" },
        ].map((c) => (
          <div key={c.label} className="bg-white rounded-2xl border border-slate-200 p-4">
            <p className={`inline-flex w-10 h-10 rounded-xl items-center justify-center text-lg font-bold ${c.tone}`}>{c.value}</p>
            <p className="text-xs text-slate-500 mt-2">{c.label}</p>
          </div>
        ))}
      </div>

      {loading ? (
        <p className="text-sm text-slate-400 text-center py-10">Loading your reports…</p>
      ) : reports.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 py-14 text-center">
          <FaFlag className="mx-auto text-slate-200 mb-3" size={34} />
          <p className="text-slate-500 font-medium">You haven't reported anyone.</p>
          <p className="text-xs text-slate-400 mt-1">
            If someone scams or harasses you, use the <b>Report</b> button in Messages, on a proposal, gig or job.
          </p>
        </div>
      ) : (
        <ul className="space-y-4">
          {reports.map((r) => {
            const stepIndex = STEPS.findIndex((s) => s.key === r.status);
            return (
              <li key={r.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-slate-400">Report #{r.id} · {formatDate(r.created_at)}</p>
                    <p className="font-semibold text-slate-800 mt-0.5">
                      {r.reported_user_name ?? "User"}{" "}
                      <span className="text-xs font-normal text-slate-400 capitalize">({r.reported_user_role})</span>
                    </p>
                    {r.job_title && <p className="text-xs text-slate-500">Job: {r.job_title}</p>}
                  </div>
                  <span className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-100 px-2.5 py-1 rounded-full">
                    {categoryLabel(r.category)}
                  </span>
                </div>
                <p className="text-sm text-slate-600 mt-3 leading-relaxed">{r.description}</p>

                {/* Status stepper */}
                <div className="mt-5 flex items-center">
                  {STEPS.map((step, i) => {
                    const done = i <= stepIndex;
                    return (
                      <div key={step.key} className="flex items-center flex-1 last:flex-none">
                        <div className="flex flex-col items-center gap-1">
                          <motion.span
                            initial={{ scale: 0.6, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            transition={{ delay: 0.15 * i, type: "spring", stiffness: 300, damping: 18 }}
                            className={`relative w-8 h-8 rounded-full flex items-center justify-center ${
                              done ? "bg-indigo-600 text-white shadow-md shadow-indigo-500/30" : "bg-slate-100 text-slate-400"
                            }`}
                          >
                            {i < stepIndex || r.status === "resolved" ? <FaCheck size={11} /> : step.icon}
                            {i === stepIndex && r.status !== "resolved" && (
                              <span className="absolute inset-0 rounded-full bg-indigo-400 animate-ping opacity-30" />
                            )}
                          </motion.span>
                          <span className={`text-[10px] font-medium ${done ? "text-indigo-700" : "text-slate-400"}`}>{step.label}</span>
                        </div>
                        {i < STEPS.length - 1 && (
                          <div className="flex-1 h-1 mx-2 mb-4 rounded-full bg-slate-100 overflow-hidden">
                            <motion.div
                              className="h-full bg-indigo-500"
                              initial={{ width: 0 }}
                              animate={{ width: i < stepIndex ? "100%" : "0%" }}
                              transition={{ delay: 0.2 + 0.2 * i, duration: 0.6 }}
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {r.status === "resolved" && r.admin_action && (
                  <p className={`mt-3 text-sm font-medium px-3 py-2 rounded-lg ${OUTCOME[r.admin_action].tone}`}>
                    {OUTCOME[r.admin_action].text}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
