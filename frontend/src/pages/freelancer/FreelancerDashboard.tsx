import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import {
  FaWallet,
  FaBriefcase,
  FaPlus,
  FaRocket,
  FaArrowRight,
  FaStar,
} from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import apiClient from "../../lib/apiClient";
import useAuth from "../../hooks/useAuth";
import MatchBadge from "../../components/MatchBadge";
import { DashboardHero, StatCard } from "../../components/dashboard/DashboardWidgets";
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
    <section className="space-y-6 max-w-6xl mx-auto">
      <DashboardHero
        title={`Welcome back, ${user?.name?.split(" ")[0] ?? "there"}`}
        subtitle={`${gigs.length} active gigs and ${recentJobs.length} jobs available to apply.`}
        tips={[
          "Tip: pass skill tests in My Skills to get a \"Test passed\" badge.",
          "Tip: jobs marked with a high % Match fit your skills best.",
          "Tip: look at other bids before placing yours to price it well.",
          "Tip: gigs with a clear title and image get more attention.",
        ]}
        actions={[
          { label: "Create New Gig", icon: <FaPlus size={12} />, onClick: () => navigate("/freelancer/new-gig"), primary: true },
          { label: "Browse Jobs", icon: <FaRocket size={12} />, onClick: () => navigate("/freelancer/browse-jobs") },
        ]}
        icons={[<FaBriefcase size={18} />, <FaStar size={18} />, <FaWallet size={18} />, <FaRocket size={18} />]}
      />

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard index={0} icon={<FaWallet size={16} />} label="Wallet Balance" value={walletBalance} prefix="৳" decimals={2} onClick={() => navigate("/freelancer/wallet")} />
        <StatCard index={1} icon={<FaBriefcase size={16} />} label="My Gigs" value={gigs.length} onClick={() => navigate("/freelancer/my-gigs")} />
        <StatCard index={2} icon={<FaRocket size={16} />} label="Available Jobs" value={recentJobs.length} onClick={() => navigate("/freelancer/browse-jobs")} />
      </div>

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
