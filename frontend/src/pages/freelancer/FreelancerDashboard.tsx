import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import {
  FaWallet,
  FaBriefcase,
  FaPlus,
  FaRocket,
  FaArrowRight,
} from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import apiClient from "../../lib/apiClient";
import useAuth from "../../hooks/useAuth";
import MatchBadge from "../../components/MatchBadge";
import type { RecommendedJob, RecommendedJobsResponse, WalletData } from "../../types";

interface GigItem {
  id: number;
  title: string;
  category: string;
  price: number;
}

interface JobItem {
  id: number;
  title: string;
  category?: string;
  deadline?: string;
}

const categoryColors: Record<string, string> = {
  "web development": "bg-blue-50 text-blue-600 border-blue-100",
  "graphic design": "bg-pink-50 text-pink-600 border-pink-100",
  marketing: "bg-green-50 text-green-600 border-green-100",
  "content writing": "bg-amber-50 text-amber-600 border-amber-100",
  design: "bg-purple-50 text-purple-600 border-purple-100",
};

const getCategoryStyle = (cat?: string) =>
  categoryColors[(cat ?? "").toLowerCase()] ?? "bg-slate-50 text-slate-600 border-slate-100";

const cardVariants = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.5, ease: "easeOut" },
  }),
};

const FreelancerDashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [walletBalance, setWalletBalance] = useState(0);
  const [gigs, setGigs] = useState<GigItem[]>([]);
  const [recentJobs, setRecentJobs] = useState<JobItem[]>([]);
  const [recommended, setRecommended] = useState<RecommendedJob[]>([]);
  const [loading, setLoading] = useState(true);

  const userId = localStorage.getItem("pg_user_id");
  const token = localStorage.getItem("access_token");
  const authHeaders = { headers: { Authorization: `Bearer ${token}` } };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [walletRes, jobsRes] = await Promise.all([
          apiClient.get<WalletData>("/wallet/", authHeaders),
          apiClient.get<JobItem[]>("/jobs/"),
        ]);
        setWalletBalance(walletRes.data.balance);
        setRecentJobs(jobsRes.data.slice(0, 5));

        if (userId) {
          const gigsRes = await apiClient.get<GigItem[]>(`/gigs/freelancer/${userId}`);
          setGigs(gigsRes.data);
        }

        try {
          const recRes = await apiClient.get<RecommendedJobsResponse>("/recommendations/jobs?limit=5", authHeaders);
          setRecommended(recRes.data.recommendations);
        } catch (err) {
          console.error("Error fetching job recommendations:", err);
        }
      } catch (err) {
        console.error("Error fetching dashboard data:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
          <p className="text-sm text-slate-400 font-medium">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <section className="space-y-8 max-w-6xl mx-auto">
      {/* Welcome Banner */}
      <motion.div
        className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-700 p-7 text-white shadow-lg shadow-indigo-500/20"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        {/* Decorative rings */}
        <div className="absolute -right-10 -top-16 w-56 h-56 rounded-full border-[28px] border-white/10 pointer-events-none" />
        <div className="absolute right-32 -bottom-20 w-40 h-40 rounded-full bg-white/10 blur-2xl pointer-events-none" />
        <h1 className="relative text-2xl font-bold mb-1">
          Welcome back, {user?.name?.split(" ")[0] ?? "there"}
        </h1>
        <p className="relative text-indigo-100 text-sm">
          {gigs.length} active gigs and {recentJobs.length} jobs available to apply.
        </p>
      </motion.div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          {
            label: "Wallet Balance",
            value: `৳${walletBalance.toFixed(2)}`,
            icon: <FaWallet size={15} className="text-slate-400" />,
          },
          {
            label: "My Gigs",
            value: gigs.length,
            icon: <FaBriefcase size={15} className="text-slate-400" />,
          },
          {
            label: "Available Jobs",
            value: recentJobs.length,
            icon: <FaRocket size={15} className="text-slate-400" />,
          },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            custom={i}
            variants={cardVariants}
            initial="hidden"
            animate="visible"
            className="bg-white rounded-2xl p-5 border border-slate-200 lift-card"
          >
            <div className={`mb-3 w-10 h-10 rounded-xl flex items-center justify-center ${["bg-indigo-50 [&_svg]:text-indigo-500!", "bg-emerald-50 [&_svg]:text-emerald-500!", "bg-amber-50 [&_svg]:text-amber-500!", "bg-rose-50 [&_svg]:text-rose-500!"][i % 4]}`}>{stat.icon}</div>
            <p className="text-2xl font-semibold text-slate-800">{stat.value}</p>
            <p className="text-xs text-slate-500 mt-0.5">{stat.label}</p>
          </motion.div>
        ))}
      </div>

      {/* Quick Actions */}
      <motion.div
        className="grid grid-cols-1 sm:grid-cols-2 gap-3"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <button
          type="button"
          onClick={() => navigate("/freelancer/new-gig")}
          className="group flex items-center gap-3 bg-gradient-to-r from-indigo-600 to-violet-600 text-white p-4 rounded-2xl shadow-lg shadow-indigo-500/25 hover:shadow-xl hover:shadow-indigo-500/30 hover:-translate-y-0.5 transition-all cursor-pointer text-left"
        >
          <span className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center transition-transform group-hover:rotate-90"><FaPlus size={14} /></span>
          <div>
            <p className="font-medium text-sm">Create New Gig</p>
            <p className="text-indigo-200 text-xs">Showcase your skills</p>
          </div>
        </button>
        <button
          type="button"
          onClick={() => navigate("/freelancer/browse-jobs")}
          className="group flex items-center gap-3 bg-white border border-slate-200 text-slate-700 p-4 rounded-2xl lift-card cursor-pointer text-left"
        >
          <FaRocket className="text-slate-400" size={14} />
          <div>
            <p className="font-medium text-sm">Browse Jobs</p>
            <p className="text-slate-400 text-xs">Find matching projects</p>
          </div>
        </button>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Job Postings */}
        <motion.div
          className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
        >
          <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-semibold text-slate-800 text-sm">
              {recommended.length > 0 ? "Recommended for You" : "Recent Jobs"}
            </h3>
            <button
              onClick={() => navigate("/freelancer/browse-jobs")}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer flex items-center gap-1"
            >
              View All <FaArrowRight size={10} />
            </button>
          </div>
          {recommended.length > 0 ? (
            <div className="divide-y divide-slate-50">
              {recommended.map((rec) => (
                <div key={rec.job.id} className="px-6 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/50 transition-colors">
                  <div className="min-w-0">
                    <span className="font-medium text-sm text-slate-700 truncate block">{rec.job.title}</span>
                    <span className="text-[10px] text-slate-400 truncate block">{rec.reasons[0] ?? rec.job.category}</span>
                  </div>
                  <MatchBadge percent={rec.score} />
                </div>
              ))}
            </div>
          ) : recentJobs.length === 0 ? (
            <div className="py-12 text-center">
              <FaRocket className="mx-auto text-slate-200 mb-3" size={28} />
              <p className="text-sm text-slate-400">No jobs available yet.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-50">
              {recentJobs.map((job) => (
                <div key={job.id} className="px-6 py-3.5 flex items-center justify-between hover:bg-slate-50/50 transition-colors">
                  <span className="font-medium text-sm text-slate-700 truncate pr-3">{job.title}</span>
                  <span className={`text-[10px] font-semibold px-2.5 py-1 rounded-full border shrink-0 ${getCategoryStyle(job.category)}`}>
                    {job.category ?? "General"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </motion.div>

        {/* My Gigs */}
        <motion.div
          className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-semibold text-slate-800 text-sm">My Gigs</h3>
            <button
              onClick={() => navigate("/freelancer/my-gigs")}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer flex items-center gap-1"
            >
              View All <FaArrowRight size={10} />
            </button>
          </div>
          {gigs.length === 0 ? (
            <div className="py-12 text-center">
              <FaBriefcase className="mx-auto text-slate-200 mb-3" size={28} />
              <p className="text-sm text-slate-400">You haven&apos;t created any gigs yet.</p>
              <button
                onClick={() => navigate("/freelancer/new-gig")}
                className="mt-3 text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
              >
                Create your first gig →
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-50">
              {gigs.map((gig) => (
                <div key={gig.id} className="px-6 py-3.5 flex items-center justify-between hover:bg-slate-50/50 transition-colors">
                  <div className="min-w-0 pr-3">
                    <span className="font-medium text-sm text-slate-700 truncate block">{gig.title}</span>
                    <span className="text-[10px] text-slate-400">{gig.category}</span>
                  </div>
                  <span className="text-sm font-bold text-indigo-600 shrink-0">৳{gig.price.toLocaleString()}</span>
                </div>
              ))}
            </div>
          )}
        </motion.div>
      </div>
    </section>
  );
};

export default FreelancerDashboard;
