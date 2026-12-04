import { useCallback, useEffect, useState } from "react";
import { celebrate } from "../../lib/confetti";
import { useForm } from "react-hook-form";
import { motion } from "framer-motion";
import apiClient, { isAxiosError } from "../../lib/apiClient";
import Swal from "sweetalert2";
import type { Proposal } from "../../types";

interface PostedJob {
  id: number;
  title: string;
  description: string | null;
  budget_min: number | null;
  budget_max: number | null;
  deadline: string | null;
  skills: string | null;
}

interface JobWithBids extends PostedJob {
  bids: Proposal[];
}

const taka = (n: number) => `৳${n.toLocaleString()}`;

const formatBudget = (job: PostedJob) => {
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

const statusStyle: Record<string, string> = {
  accepted: "bg-emerald-50 text-emerald-700 border-emerald-200",
  rejected: "bg-red-50 text-red-600 border-red-200",
  pending: "bg-amber-50 text-amber-700 border-amber-200",
};

interface PostJobFormValues {
  title: string;
  category: string;
  budgetType: "fixed" | "hourly";
  budgetMin: string;
  budgetMax: string;
  deadline: string;
  skills: string;
  description: string;
}

const PostJob = () => {
  const {
    register,
    handleSubmit,
    reset,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<PostJobFormValues>();
  const [postedJobs, setPostedJobs] = useState<JobWithBids[]>([]);
  const [loadingJobs, setLoadingJobs] = useState(true);

  const loadPostedJobs = useCallback(async () => {
    const buyerId = localStorage.getItem("pg_user_id");
    if (!buyerId) {
      setLoadingJobs(false);
      return;
    }
    try {
      const res = await apiClient.get<PostedJob[]>(`/jobs/buyer/${buyerId}`);
      const withBids = await Promise.all(
        res.data.map(async (job) => {
          try {
            const bids = await apiClient.get<Proposal[]>(`/proposals/job/${job.id}`);
            return { ...job, bids: bids.data };
          } catch {
            return { ...job, bids: [] };
          }
        })
      );
      setPostedJobs(withBids.sort((a, b) => b.id - a.id));
    } catch (err) {
      console.error("Failed to load posted jobs:", err);
    } finally {
      setLoadingJobs(false);
    }
  }, []);

  useEffect(() => {
    loadPostedJobs();
  }, [loadPostedJobs]);

  const onSubmit = async (data: PostJobFormValues) => {
    const buyerId = localStorage.getItem("pg_user_id");
    if (!buyerId) {
      console.error("No buyer ID found in localStorage");
      return;
    }

    const formData = new URLSearchParams();
    formData.append("title", data.title);
    formData.append("description", data.description);
    formData.append("category", data.category);
    formData.append("budget_type", data.budgetType);
    if (data.budgetMin) formData.append("budget_min", data.budgetMin);
    if (data.budgetMax) formData.append("budget_max", data.budgetMax);
    formData.append("deadline", data.deadline);
    formData.append("skills", data.skills);
    formData.append("buyer_id", buyerId);

    try {
      await apiClient.post("/jobs/", formData, {
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
      });
      reset();
      loadPostedJobs();
      celebrate();
      Swal.fire({
        icon: "success",
        title: "Job Posted!",
        text: "Your job has been posted successfully.",
        timer: 2000,
        showConfirmButton: false,
      });
    } catch (error) {
      const message =
        isAxiosError(error) && error.response?.data?.detail
          ? error.response.data.detail
          : "Failed to post job. Please try again.";
      Swal.fire({ icon: "error", title: "Post Failed", text: message });
    }
  };

  return (
    <div className="pb-10">
    <motion.div
      className="bg-white p-8 rounded-xl shadow-lg max-w-3xl mx-auto mt-10"
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
    >
      <h2 className="text-3xl font-bold text-center text-indigo-600 mb-8">Post a New Job</h2>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        {/* Job Title */}
        <div>
          <label className="font-medium text-gray-700">Job Title</label>
          <input
            type="text"
            {...register("title", { required: "Job title is required" })}
            className="w-full p-3 mt-1 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            placeholder="e.g., Build a React Dashboard"
          />
          {errors.title && <p className="text-red-500 text-sm">{errors.title.message}</p>}
        </div>

        {/* Category */}
        <div>
          <label className="font-medium text-gray-700">Category</label>
          <select
            {...register("category", { required: "Please select a category" })}
            defaultValue=""
            className="w-full p-3 mt-1 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="" disabled>-- Select Category --</option>
            <option value="web">Web Development</option>
            <option value="design">Graphic Design</option>
            <option value="marketing">Digital Marketing</option>
            <option value="writing">Content Writing</option>
            <option value="video">Video Editing</option>
          </select>
          {errors.category && <p className="text-red-500 text-sm">{errors.category.message}</p>}
        </div>

        {/* Budget Type */}
        <div>
          <label className="font-medium text-gray-700">Budget Type</label>
          <div className="flex gap-4 mt-2">
            <label className="flex items-center gap-2">
              <input type="radio" value="fixed" {...register("budgetType", { required: true })} />
              <span>Fixed</span>
            </label>
            <label className="flex items-center gap-2">
              <input type="radio" value="hourly" {...register("budgetType", { required: true })} />
              <span>Hourly</span>
            </label>
          </div>
          {errors.budgetType && <p className="text-red-500 text-sm">Please select a budget type</p>}
        </div>

        {/* Budget Range — used to rank proposals by budget fit */}
        <div>
          <label className="font-medium text-gray-700">Budget Range (৳)</label>
          <div className="grid grid-cols-2 gap-4 mt-1">
            <input
              type="number"
              min={0}
              step="any"
              {...register("budgetMin", {
                min: { value: 0, message: "Budget cannot be negative" },
              })}
              placeholder="Min, e.g. 10000"
              className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <input
              type="number"
              min={0}
              step="any"
              {...register("budgetMax", {
                validate: (value) =>
                  !value || !getValues("budgetMin") || Number(value) >= Number(getValues("budgetMin")) ||
                  "Maximum must be at least the minimum",
              })}
              placeholder="Max, e.g. 20000"
              className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <p className="text-xs text-gray-400 mt-1">Optional. Helps us show you which proposals fit your budget.</p>
          {errors.budgetMin && <p className="text-red-500 text-sm">{errors.budgetMin.message}</p>}
          {errors.budgetMax && <p className="text-red-500 text-sm">{errors.budgetMax.message}</p>}
        </div>

        {/* Deadline */}
        <div>
          <label className="font-medium text-gray-700">Deadline</label>
          <input
            type="date"
            {...register("deadline", { required: "Please select a deadline" })}
            className="w-full p-3 mt-1 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          {errors.deadline && <p className="text-red-500 text-sm">{errors.deadline.message}</p>}
        </div>

        {/* Required Skills */}
        <div>
          <label className="font-medium text-gray-700">Required Skills</label>
          <input
            type="text"
            {...register("skills", { required: "Please enter skills" })}
            placeholder="e.g., React, Tailwind, Firebase"
            className="w-full p-3 mt-1 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          {errors.skills && <p className="text-red-500 text-sm">{errors.skills.message}</p>}
        </div>

        {/* Description */}
        <div>
          <label className="font-medium text-gray-700">Project Description</label>
          <textarea
            {...register("description", { required: "Description is required" })}
            rows={5}
            placeholder="Describe the job in detail..."
            className="w-full p-3 mt-1 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
          ></textarea>
          {errors.description && <p className="text-red-500 text-sm">{errors.description.message}</p>}
        </div>

        {/* Submit */}
        <motion.button
          type="submit"
          disabled={isSubmitting}
          className="w-full bg-indigo-600 text-white py-3 rounded-lg font-semibold hover:bg-indigo-700 transition-all cursor-pointer disabled:opacity-60"
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
        >
          {isSubmitting ? "Posting…" : "Post Job"}
        </motion.button>
      </form>
    </motion.div>

      {/* Posted projects and the bids freelancers have submitted on them */}
      <section className="max-w-3xl mx-auto mt-10 space-y-5">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Your Projects &amp; Bids</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Freelancers see your project in Browse Jobs and submit their bids here.
          </p>
        </div>

        {loadingJobs ? (
          <p className="text-sm text-slate-400">Loading your projects…</p>
        ) : postedJobs.length === 0 ? (
          <p className="text-sm text-slate-400 bg-white rounded-xl border border-slate-200 p-6 text-center">
            You haven't posted any project yet.
          </p>
        ) : (
          postedJobs.map((job) => (
            <div key={job.id} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-5 border-b border-slate-100">
                <p className="text-xs font-semibold text-indigo-500 uppercase tracking-wide">Project</p>
                <h3 className="text-lg font-semibold text-slate-800">{job.title}</h3>
                <ul className="mt-3 space-y-1 text-sm text-slate-600">
                  <li><span className="font-medium text-slate-700">Budget:</span> {formatBudget(job)}</li>
                  <li><span className="font-medium text-slate-700">Deadline:</span> {formatDeadline(job.deadline)}</li>
                  <li><span className="font-medium text-slate-700">Skills:</span> {job.skills || "—"}</li>
                  <li><span className="font-medium text-slate-700">Description:</span> {job.description || "—"}</li>
                </ul>
              </div>

              <div className="p-5 bg-slate-50/60">
                <p className="text-sm font-semibold text-slate-700 mb-3">
                  Bids ({job.bids.length})
                </p>
                {job.bids.length === 0 ? (
                  <p className="text-sm text-slate-400">No bids yet.</p>
                ) : (
                  <div className="space-y-3">
                    {job.bids.map((bid) => (
                      <div key={bid.id} className="bg-white rounded-lg border border-slate-200 p-4">
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="font-semibold text-slate-800">
                            {bid.freelancer_name ?? `Freelancer #${bid.freelancer_id}`}
                          </span>
                          <span
                            className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full border ${
                              statusStyle[bid.status] ?? statusStyle.pending
                            }`}
                          >
                            {bid.status}
                          </span>
                        </div>
                        <ul className="space-y-1 text-sm text-slate-600">
                          <li><span className="font-medium text-slate-700">Bid Amount:</span> {taka(bid.bid_amount)}</li>
                          <li><span className="font-medium text-slate-700">Delivery:</span> {bid.delivery_days} Day{bid.delivery_days === 1 ? "" : "s"}</li>
                          <li className="whitespace-pre-line"><span className="font-medium text-slate-700">Proposal:</span> {bid.cover_letter}</li>
                        </ul>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </section>
    </div>
  );
};

export default PostJob;
