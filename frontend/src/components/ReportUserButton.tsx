import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { FaFlag, FaRobot, FaTimes } from "react-icons/fa";
import Swal from "sweetalert2";
import apiClient, { isAxiosError } from "../lib/apiClient";
import { REPORT_CATEGORIES, categoryLabel } from "../lib/reportCategories";

interface Prediction {
  predicted: string | null;
  confidence: number;
}

/**
 * "Report user" button with its form. Used wherever another user is shown
 * (chat, proposals, gigs, jobs). The modal is rendered in a portal and marked
 * with data-report-modal so pages with click-outside handlers can ignore it.
 */
export default function ReportUserButton({
  reportedUserId,
  reportedUserName,
  jobId,
  variant = "link",
}: {
  reportedUserId: number;
  reportedUserName: string;
  jobId?: number;
  variant?: "link" | "pill";
}) {
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [evidence, setEvidence] = useState("");
  const [busy, setBusy] = useState(false);
  const [prediction, setPrediction] = useState<Prediction | null>(null);

  const myId = Number(localStorage.getItem("pg_user_id"));
  const authHeaders = { headers: { Authorization: `Bearer ${localStorage.getItem("access_token")}` } };

  // Live ML suggestion of the report type while typing (debounced)
  useEffect(() => {
    if (!open || description.trim().length < 15) {
      setPrediction(null);
      return;
    }
    const id = setTimeout(() => {
      apiClient
        .post<Prediction>("/reports/classify", { text: description }, {
          headers: { Authorization: `Bearer ${localStorage.getItem("access_token")}` },
        })
        .then((res) => setPrediction(res.data))
        .catch(() => setPrediction(null));
    }, 600);
    return () => clearTimeout(id);
  }, [description, open]);

  if (!reportedUserId || reportedUserId === myId) return null;

  const close = () => {
    setOpen(false);
    setCategory("");
    setDescription("");
    setEvidence("");
    setPrediction(null);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiClient.post(
        "/reports/",
        { reported_user_id: reportedUserId, category, description, evidence: evidence || null, job_id: jobId ?? null },
        authHeaders
      );
      close();
      Swal.fire({
        icon: "success",
        title: "Report Submitted",
        text: "Thank you. An admin will review it. You can follow its status under My Reports.",
      });
    } catch (err) {
      const message =
        isAxiosError(err) && err.response?.data?.detail
          ? typeof err.response.data.detail === "string"
            ? err.response.data.detail
            : "Please describe what happened in at least 20 characters."
          : "Could not submit the report. Please try again.";
      Swal.fire({ icon: "error", title: "Report Failed", text: message });
    } finally {
      setBusy(false);
    }
  };

  const suggestion =
    prediction?.predicted && prediction.predicted !== category && prediction.predicted !== "other" ? prediction : null;

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen(true);
        }}
        className={
          variant === "pill"
            ? "inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-3 py-1.5 rounded-full cursor-pointer transition"
            : "inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-rose-600 cursor-pointer transition"
        }
        title={`Report ${reportedUserName}`}
      >
        <FaFlag size={10} /> Report
      </button>

      {createPortal(
        <AnimatePresence>
          {open && (
            <motion.div
              data-report-modal
              className="fixed inset-0 z-[1000] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onMouseDown={(e) => {
                if (e.target === e.currentTarget) close();
              }}
            >
              <motion.form
                onSubmit={submit}
                initial={{ y: 30, opacity: 0, scale: 0.97 }}
                animate={{ y: 0, opacity: 1, scale: 1 }}
                exit={{ y: 30, opacity: 0, scale: 0.97 }}
                transition={{ type: "spring", stiffness: 300, damping: 28 }}
                className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
              >
                <div className="relative bg-gradient-to-r from-rose-500 to-amber-500 px-6 py-5 text-white">
                  <button type="button" onClick={close} className="absolute top-4 right-4 text-white/80 hover:text-white cursor-pointer">
                    <FaTimes />
                  </button>
                  <div className="flex items-center gap-3">
                    <span className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
                      <FaFlag />
                    </span>
                    <div>
                      <h2 className="text-lg font-bold">Report {reportedUserName}</h2>
                      <p className="text-xs text-white/85">Reports are confidential and reviewed by an admin.</p>
                    </div>
                  </div>
                </div>

                <div className="p-6 space-y-5 overflow-y-auto">
                  <div>
                    <p className="text-sm font-medium text-slate-700 mb-2">What happened?</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {REPORT_CATEGORIES.map((c) => (
                        <label
                          key={c.value}
                          className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition ${
                            category === c.value ? "border-rose-400 bg-rose-50 ring-2 ring-rose-100" : "border-slate-200 hover:border-rose-200"
                          }`}
                        >
                          <input
                            type="radio"
                            name="report-category"
                            value={c.value}
                            checked={category === c.value}
                            onChange={() => setCategory(c.value)}
                            className="sr-only"
                            required
                          />
                          <span className={`mt-0.5 ${category === c.value ? "text-rose-500" : "text-slate-400"}`}>{c.icon}</span>
                          <span>
                            <span className="block text-sm font-semibold text-slate-700">{c.label}</span>
                            <span className="block text-[11px] text-slate-400 leading-snug">{c.hint}</span>
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-sm font-medium text-slate-700">Describe what happened</label>
                    <textarea
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      rows={4}
                      minLength={20}
                      required
                      placeholder="What did this user do? Include dates, amounts and how they contacted you."
                      className="w-full mt-1 p-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-rose-200 focus:border-rose-300"
                    />
                    <div className="flex items-center justify-between mt-1 min-h-6">
                      <AnimatePresence>
                        {suggestion && (
                          <motion.button
                            type="button"
                            initial={{ opacity: 0, y: -4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setCategory(suggestion.predicted!)}
                            className="inline-flex items-center gap-1.5 text-[11px] font-medium text-indigo-700 bg-indigo-50 border border-indigo-100 px-2.5 py-1 rounded-full cursor-pointer hover:bg-indigo-100"
                          >
                            <FaRobot size={10} /> Sounds like <b>{categoryLabel(suggestion.predicted)}</b> ({suggestion.confidence}%). Use it?
                          </motion.button>
                        )}
                      </AnimatePresence>
                      <span className={`text-[11px] ml-auto ${description.trim().length >= 20 ? "text-emerald-600" : "text-slate-400"}`}>
                        {description.trim().length}/20+
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="text-sm font-medium text-slate-700">Evidence (optional)</label>
                    <input
                      value={evidence}
                      onChange={(e) => setEvidence(e.target.value)}
                      placeholder="Links to screenshots, transaction IDs, phone numbers used…"
                      className="w-full mt-1 p-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-rose-200 focus:border-rose-300"
                    />
                  </div>
                </div>

                <div className="px-6 py-4 border-t border-slate-100 flex justify-end gap-3 bg-slate-50">
                  <button type="button" onClick={close} className="px-4 py-2 text-sm rounded-lg bg-white border border-slate-200 hover:bg-slate-100 cursor-pointer">
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={busy || !category || description.trim().length < 20}
                    className="px-5 py-2 text-sm font-semibold rounded-lg bg-rose-600 hover:bg-rose-700 text-white cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {busy ? "Submitting…" : "Submit Report"}
                  </button>
                </div>
              </motion.form>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </>
  );
}
