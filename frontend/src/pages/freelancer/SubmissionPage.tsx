import { useEffect, useState } from "react";
import { celebrate } from "../../lib/confetti";
import { useForm } from "react-hook-form";
import { motion } from "framer-motion";
import { useLocation, useNavigate } from "react-router-dom";
import apiClient, { isAxiosError } from "../../lib/apiClient";
import Swal from "sweetalert2";
import type { Proposal } from "../../types";

interface JobDetails {
  id: number;
  title: string;
  description: string | null;
  budget_min: number | null;
  budget_max: number | null;
  deadline: string | null;
  skills: string | null;
}

const taka = (n: number) => `৳${Math.round(n).toLocaleString()}`;

const formatBudget = (job: JobDetails) => {
  if (job.budget_min && job.budget_max) return `${taka(job.budget_min)}–${taka(job.budget_max)}`;
  if (job.budget_max) return `Up to ${taka(job.budget_max)}`;
  if (job.budget_min) return `From ${taka(job.budget_min)}`;
  return "Not specified";
};

const formatDeadline = (deadline: string | null) => {
  if (!deadline) return "No deadline";
  const due = new Date(deadline);
  if (Number.isNaN(due.getTime())) return deadline;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days = Math.ceil((due.getTime() - today.getTime()) / 86_400_000);
  if (days < 0) return `${deadline} (passed)`;
  return `${days} Day${days === 1 ? "" : "s"} (${deadline})`;
};

interface ProposalFormValues {
  coverLetter: string;
  deliveryTime: number;
  bidAmount: number;
  remarks?: string;
}

const SubmissionPage = () => {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ProposalFormValues>();
  const location = useLocation();
  const navigate = useNavigate();
  const { jobId, jobTitle } = (location.state as { jobId?: number; jobTitle?: string }) || {};
  const myId = Number(localStorage.getItem("pg_user_id"));
  const [job, setJob] = useState<JobDetails | null>(null);
  const [bids, setBids] = useState<Proposal[]>([]);
  const [loadingBids, setLoadingBids] = useState(true);

  // Load the project and every bid already placed on it, so the freelancer
  // can see the competition before submitting their own bid.
  useEffect(() => {
    if (!jobId) return;
    apiClient
      .get<JobDetails>(`/jobs/${jobId}`)
      .then((res) => setJob(res.data))
      .catch((err) => console.error("Failed to load job:", err));
    apiClient
      .get<Proposal[]>(`/proposals/job/${jobId}`)
      .then((res) => setBids([...res.data].sort((a, b) => a.bid_amount - b.bid_amount)))
      .catch((err) => console.error("Failed to load bids:", err))
      .finally(() => setLoadingBids(false));
  }, [jobId]);

  const myBid = bids.find((b) => b.freelancer_id === myId);
  const lowestBid = bids.length ? Math.min(...bids.map((b) => b.bid_amount)) : null;
  const averageBid = bids.length ? bids.reduce((sum, b) => sum + b.bid_amount, 0) / bids.length : null;

  if (!jobId) {
    return (
      <div className="max-w-3xl mx-auto mt-12 text-center">
        <p className="text-gray-500">No job selected. Please browse jobs first.</p>
        <button
          onClick={() => navigate("/freelancer/browse-jobs")}
          className="mt-4 bg-indigo-600 text-white px-6 py-2 rounded-lg hover:bg-indigo-700 cursor-pointer"
        >
          Browse Jobs
        </button>
      </div>
    );
  }

  const onSubmit = async (data: ProposalFormValues) => {
    const token = localStorage.getItem("access_token");
    try {
      await apiClient.post(
        "/proposals/",
        {
          job_id: jobId,
          cover_letter: data.coverLetter + (data.remarks ? `\n\nRemarks: ${data.remarks}` : ""),
          delivery_days: data.deliveryTime,
          bid_amount: data.bidAmount,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      celebrate();
      Swal.fire({
        icon: "success",
        title: "Proposal Submitted!",
        text: "Your proposal has been sent to the buyer.",
        timer: 2000,
        showConfirmButton: false,
      });
      navigate("/freelancer/browse-jobs");
    } catch (err) {
      const message =
        isAxiosError(err) && err.response?.data?.detail
          ? err.response.data.detail
          : "Failed to submit proposal. Please try again.";
      Swal.fire({ icon: "error", title: "Submission Failed", text: message });
    }
  };

  return (
    <div className="max-w-3xl mx-auto mt-12 pb-10 space-y-6">
      {/* Project being bid on */}
      {job && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
          <p className="text-xs font-semibold text-indigo-500 uppercase tracking-wide">Project</p>
          <h2 className="text-xl font-semibold text-slate-800">{job.title}</h2>
          <ul className="mt-3 space-y-1 text-sm text-slate-600">
            <li><span className="font-medium text-slate-700">Budget:</span> {formatBudget(job)}</li>
            <li><span className="font-medium text-slate-700">Deadline:</span> {formatDeadline(job.deadline)}</li>
            <li><span className="font-medium text-slate-700">Skills:</span> {job.skills || "—"}</li>
            <li><span className="font-medium text-slate-700">Description:</span> {job.description || "—"}</li>
          </ul>
        </div>
      )}

      {/* Bids other freelancers have already placed */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
          <h2 className="text-lg font-semibold text-slate-800">Current Bids ({bids.length})</h2>
          {lowestBid !== null && averageBid !== null && (
            <p className="text-xs text-slate-500">
              Lowest: <span className="font-semibold text-slate-700">{taka(lowestBid)}</span>
              {" · "}Average: <span className="font-semibold text-slate-700">{taka(averageBid)}</span>
            </p>
          )}
        </div>
        {loadingBids ? (
          <p className="text-sm text-slate-400">Loading bids…</p>
        ) : bids.length === 0 ? (
          <p className="text-sm text-slate-400">No bids yet. Be the first to bid on this project!</p>
        ) : (
          <div className="space-y-3">
            {bids.map((bid) => {
              const isMine = bid.freelancer_id === myId;
              return (
                <div
                  key={bid.id}
                  className={`rounded-lg border p-4 ${isMine ? "border-indigo-300 bg-indigo-50/50" : "border-slate-200"}`}
                >
                  <p className="font-semibold text-slate-800 mb-1.5">
                    {bid.freelancer_name ?? `Freelancer #${bid.freelancer_id}`}
                    {isMine && <span className="ml-2 text-xs font-medium text-indigo-600">(Your bid)</span>}
                  </p>
                  <ul className="space-y-1 text-sm text-slate-600">
                    <li><span className="font-medium text-slate-700">Bid Amount:</span> {taka(bid.bid_amount)}</li>
                    <li><span className="font-medium text-slate-700">Delivery:</span> {bid.delivery_days} Day{bid.delivery_days === 1 ? "" : "s"}</li>
                    <li className="whitespace-pre-line"><span className="font-medium text-slate-700">Proposal:</span> {bid.cover_letter}</li>
                  </ul>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {myBid ? (
        <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-6 text-center">
          <p className="font-semibold text-indigo-700">You have already placed a bid on this project.</p>
          <p className="text-sm text-slate-600 mt-1">
            Your bid: {taka(myBid.bid_amount)} · {myBid.delivery_days} Days · Status: {myBid.status}
          </p>
          <button
            onClick={() => navigate("/freelancer/browse-jobs")}
            className="mt-4 bg-indigo-600 text-white px-6 py-2 rounded-lg hover:bg-indigo-700 cursor-pointer"
          >
            Back to Browse Jobs
          </button>
        </div>
      ) : (
    <motion.div
      className="bg-white shadow-lg rounded-xl p-8 space-y-6"
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
    >
      <h1 className="text-2xl font-bold text-indigo-600 text-center mb-2">
        Submit Your Proposal
      </h1>
      {jobTitle && (
        <p className="text-center text-sm text-gray-500 -mt-2">
          Applying for: <span className="font-semibold text-gray-700">{jobTitle}</span>
        </p>
      )}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Cover Letter */}
        <div>
          <label className="block font-medium text-gray-700 mb-1">
            Cover Letter <span className="text-red-500">*</span>
          </label>
          <textarea
            {...register("coverLetter", {
              required: "Cover letter is required",
              minLength: { value: 20, message: "Must be at least 20 characters" },
            })}
            rows={5}
            placeholder="Why are you the best fit for this job?"
            className="w-full p-3 border rounded focus:outline-none focus:ring-2 focus:ring-indigo-500"
          ></textarea>
          {errors.coverLetter && (
            <p className="text-red-500 text-sm mt-1">{errors.coverLetter.message}</p>
          )}
        </div>

        {/* Delivery Time */}
        <div>
          <label className="block font-medium text-gray-700 mb-1">
            Estimated Delivery Time (in days) <span className="text-red-500">*</span>
          </label>
          <input
            type="number"
            {...register("deliveryTime", {
              required: "Delivery time is required",
              min: { value: 1, message: "Minimum 1 day" },
              valueAsNumber: true,
            })}
            className="w-full p-3 border rounded focus:outline-none focus:ring-2 focus:ring-indigo-500"
            placeholder="e.g., 7"
          />
          {errors.deliveryTime && (
            <p className="text-red-500 text-sm mt-1">{errors.deliveryTime.message}</p>
          )}
        </div>

        {/* Bid Amount */}
        <div>
          <label className="block font-medium text-gray-700 mb-1">
            Bid Amount (৳) <span className="text-red-500">*</span>
          </label>
          <input
            type="number"
            {...register("bidAmount", {
              required: "Bid amount is required",
              min: { value: 1, message: "Minimum bid is ৳1" },
              valueAsNumber: true,
            })}
            className="w-full p-3 border rounded focus:outline-none focus:ring-2 focus:ring-indigo-500"
            placeholder={lowestBid !== null ? `Current lowest bid: ${taka(lowestBid)}` : "e.g., 18000"}
          />
          {errors.bidAmount && (
            <p className="text-red-500 text-sm mt-1">{errors.bidAmount.message}</p>
          )}
        </div>

        {/* Remarks */}
        <div>
          <label className="block font-medium text-gray-700 mb-1">Remarks (Optional)</label>
          <textarea
            {...register("remarks")}
            rows={3}
            placeholder="Any final notes for the client..."
            className="w-full p-3 border rounded focus:outline-none focus:ring-2 focus:ring-indigo-500"
          ></textarea>
        </div>

        <motion.button
          type="submit"
          disabled={isSubmitting}
          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 rounded-lg transition-all cursor-pointer disabled:opacity-60"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          {isSubmitting ? "Submitting…" : "Submit Proposal"}
        </motion.button>
      </form>
    </motion.div>
      )}
    </div>
  );
};

export default SubmissionPage;
