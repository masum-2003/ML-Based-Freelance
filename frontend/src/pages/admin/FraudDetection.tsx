import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FaShieldAlt, FaCheck, FaBan, FaUndo, FaChevronDown, FaChevronUp } from "react-icons/fa";
import Swal from "sweetalert2";
import apiClient, { isAxiosError } from "../../lib/apiClient";
import type { FraudOverview, FraudReport, RiskLevel } from "../../types";

const authHeaders = () => ({ headers: { Authorization: `Bearer ${localStorage.getItem("access_token")}` } });

const fetchOverview = async (): Promise<FraudOverview> => {
  const res = await apiClient.get<FraudOverview>("/admin/fraud/", authHeaders());
  return res.data;
};

const levelStyles: Record<RiskLevel, { badge: string; bar: string }> = {
  high: { badge: "bg-red-100 text-red-700", bar: "bg-red-500" },
  medium: { badge: "bg-amber-100 text-amber-700", bar: "bg-amber-500" },
  low: { badge: "bg-emerald-100 text-emerald-700", bar: "bg-emerald-500" },
};

const signalLabels: Record<string, string> = {
  account_age_days: "Account age (days)",
  proposals: "Proposals sent",
  max_proposals_24h: "Most proposals in 24h",
  cover_letter_similarity: "Cover letter similarity",
  reviews: "Reviews received",
  max_reviews_24h: "Most reviews in 24h",
  contact_leaks: "Off-platform contact mentions",
  scam_phrases: "Scam phrases",
};

type Filter = "all" | RiskLevel | "labelled";

const FraudDetection = () => {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<Filter>("all");
  const [expanded, setExpanded] = useState<number | null>(null);

  const { data, isLoading, error } = useQuery<FraudOverview, Error>({
    queryKey: ["fraud-overview"],
    queryFn: fetchOverview,
  });

  const labelMutation = useMutation({
    mutationFn: ({ userId, label }: { userId: number; label: "fraud" | "legit" | null }) =>
      apiClient.put<FraudReport>(`/admin/fraud/${userId}/label`, { label }, authHeaders()),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["fraud-overview"] }),
    onError: (err) => {
      const message =
        isAxiosError(err) && err.response?.data?.detail ? err.response.data.detail : "Could not save the verdict.";
      Swal.fire({ icon: "error", title: "Update Failed", text: message });
    },
  });

  const setLabel = async (report: FraudReport, label: "fraud" | "legit" | null) => {
    if (label === "fraud") {
      const { isConfirmed } = await Swal.fire({
        title: `Confirm ${report.name} as fraudulent?`,
        text: "The verdict is used to retrain the detection model and hides this account from recommendations.",
        icon: "warning",
        showCancelButton: true,
        confirmButtonColor: "#dc2626",
        confirmButtonText: "Confirm fraud",
      });
      if (!isConfirmed) return;
    }
    labelMutation.mutate({ userId: report.user_id, label });
  };

  if (isLoading) return <p className="text-center mt-10">Running fraud models...</p>;
  if (error || !data) return <p className="text-center text-red-500 mt-10">Error loading fraud reports.</p>;

  const reports = data.reports.filter((r) =>
    filter === "all" ? true : filter === "labelled" ? r.label !== null : r.risk_level === filter
  );

  const summaryCards = [
    { key: "high", label: "High risk", value: data.summary.high, tone: "text-red-600" },
    { key: "medium", label: "Medium risk", value: data.summary.medium, tone: "text-amber-600" },
    { key: "low", label: "Low risk", value: data.summary.low, tone: "text-emerald-600" },
    { key: "labelled", label: "Confirmed fraud", value: data.summary.confirmed_fraud, tone: "text-slate-800" },
  ] as const;

  return (
    <div className="max-w-6xl mx-auto px-4 py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-indigo-600 flex items-center gap-2">
            <FaShieldAlt /> Fraud &amp; Fake Profile Detection
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Accounts scored by behaviour, review velocity and text signals. Your verdicts retrain the model.
          </p>
        </div>
        <p className="text-[11px] text-slate-400 sm:text-right">
          {data.model_info.supervised_model} + {data.model_info.anomaly_model}
          <br />
          {data.model_info.labelled_accounts} admin label{data.model_info.labelled_accounts === 1 ? "" : "s"} ·{" "}
          {data.model_info.synthetic_samples} synthetic samples
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {summaryCards.map((c) => (
          <button
            key={c.key}
            onClick={() => setFilter(filter === c.key ? "all" : c.key)}
            className={`bg-white rounded-xl border p-4 text-left transition cursor-pointer ${
              filter === c.key ? "border-indigo-400 ring-2 ring-indigo-100" : "border-slate-200 hover:border-slate-300"
            }`}
          >
            <p className={`text-2xl font-semibold ${c.tone}`}>{c.value}</p>
            <p className="text-xs text-slate-500">{c.label}</p>
          </button>
        ))}
      </div>

      <div className="bg-white rounded-xl shadow overflow-hidden">
        {reports.length === 0 ? (
          <p className="text-center text-slate-500 py-10 text-sm">No accounts in this view.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {reports.map((r) => {
              const style = levelStyles[r.risk_level];
              const isOpen = expanded === r.user_id;
              return (
                <div key={r.user_id} className="p-4">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-slate-800 truncate">{r.name}</p>
                      <p className="text-xs text-slate-400 truncate">
                        {r.email} · <span className="capitalize">{r.role}</span>
                      </p>
                    </div>

                    <div className="sm:w-44">
                      <div className="flex items-center gap-2">
                        <span className="text-lg font-semibold text-slate-800 w-8">{r.risk_score}</span>
                        <span className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full ${style.badge}`}>
                          {r.risk_level}
                        </span>
                      </div>
                      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden mt-1">
                        <div className={`h-full ${style.bar}`} style={{ width: `${r.risk_score}%` }} />
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {r.label === "fraud" && (
                        <span className="text-[10px] font-semibold bg-red-600 text-white px-2 py-0.5 rounded-full">Confirmed fraud</span>
                      )}
                      {r.label === "legit" && (
                        <span className="text-[10px] font-semibold bg-emerald-600 text-white px-2 py-0.5 rounded-full">Verified legit</span>
                      )}
                      {r.label === null ? (
                        <>
                          <button
                            onClick={() => setLabel(r, "fraud")}
                            disabled={labelMutation.isPending}
                            className="flex items-center gap-1 text-xs text-red-600 border border-red-200 px-2 py-1 rounded hover:bg-red-50 cursor-pointer disabled:opacity-50"
                          >
                            <FaBan size={10} /> Fraud
                          </button>
                          <button
                            onClick={() => setLabel(r, "legit")}
                            disabled={labelMutation.isPending}
                            className="flex items-center gap-1 text-xs text-emerald-700 border border-emerald-200 px-2 py-1 rounded hover:bg-emerald-50 cursor-pointer disabled:opacity-50"
                          >
                            <FaCheck size={10} /> Legit
                          </button>
                        </>
                      ) : (
                        <button
                          onClick={() => setLabel(r, null)}
                          disabled={labelMutation.isPending}
                          className="flex items-center gap-1 text-xs text-slate-500 border border-slate-200 px-2 py-1 rounded hover:bg-slate-50 cursor-pointer disabled:opacity-50"
                        >
                          <FaUndo size={10} /> Clear
                        </button>
                      )}
                      <button
                        onClick={() => setExpanded(isOpen ? null : r.user_id)}
                        className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                        aria-label={isOpen ? "Hide details" : "Show details"}
                      >
                        {isOpen ? <FaChevronUp size={12} /> : <FaChevronDown size={12} />}
                      </button>
                    </div>
                  </div>

                  <p className="mt-2 text-xs text-slate-600">
                    {r.flags.length === 0 ? (
                      <span className="text-slate-400">No suspicious signals</span>
                    ) : (
                      <>
                        {r.flags.slice(0, 2).map((f) => f.message).join(" · ")}
                        {r.flags.length > 2 && <span className="text-slate-400"> · +{r.flags.length - 2} more</span>}
                      </>
                    )}
                  </p>

                  {isOpen && (
                    <div className="mt-4 grid md:grid-cols-3 gap-4 bg-slate-50 rounded-lg p-4">
                      <div>
                        <h4 className="text-xs font-semibold text-slate-500 uppercase mb-2">Model scores</h4>
                        {[
                          ["Supervised classifier", r.supervised_score],
                          ["Anomaly detector", r.anomaly_score],
                          ["Rule signals", r.rule_score],
                        ].map(([label, value]) => (
                          <div key={label as string} className="mb-2">
                            <div className="flex justify-between text-xs text-slate-600">
                              <span>{label}</span>
                              <span>{value}</span>
                            </div>
                            <div className="h-1 bg-slate-200 rounded-full overflow-hidden">
                              <div className="h-full bg-indigo-500" style={{ width: `${value}%` }} />
                            </div>
                          </div>
                        ))}
                      </div>
                      <div>
                        <h4 className="text-xs font-semibold text-slate-500 uppercase mb-2">Why flagged</h4>
                        {r.flags.length === 0 ? (
                          <p className="text-xs text-slate-400">Nothing unusual.</p>
                        ) : (
                          <ul className="space-y-1">
                            {r.flags.map((f) => (
                              <li key={f.code} className="text-xs text-slate-600">• {f.message}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                      <div>
                        <h4 className="text-xs font-semibold text-slate-500 uppercase mb-2">Signals</h4>
                        <dl className="space-y-1">
                          {Object.entries(r.signals).map(([key, value]) => (
                            <div key={key} className="flex justify-between gap-2 text-xs">
                              <dt className="text-slate-500">{signalLabels[key] ?? key}</dt>
                              <dd className="text-slate-700 font-medium text-right">
                                {Array.isArray(value) ? value.join(", ") || "—" : value}
                              </dd>
                            </div>
                          ))}
                        </dl>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default FraudDetection;
