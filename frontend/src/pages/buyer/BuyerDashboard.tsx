import apiClient, { getImageUrl } from "../../lib/apiClient";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import {
  FaBriefcase,
  FaWallet,
  FaPlus,
  FaUsers,
  FaStar,
  FaArrowRight,
} from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import useAuth from "../../hooks/useAuth";
import type { TopFreelancer, WalletData } from "../../types";

interface BuyerJob {
  id: number;
  title: string;
  category?: string;
  deadline?: string;
}

const cardVariants = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.5, ease: "easeOut" },
  }),
};

const BuyerDashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [topFreelancers, setTopFreelancers] = useState<TopFreelancer[]>([]);
  const [jobs, setJobs] = useState<BuyerJob[]>([]);
  const [walletBalance, setWalletBalance] = useState(0);
  const [loading, setLoading] = useState(true);

  const buyerId = localStorage.getItem("pg_user_id");
  const token = localStorage.getItem("access_token");
  const authHeaders = { headers: { Authorization: `Bearer ${token}` } };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [freelancersRes, walletRes] = await Promise.all([
          apiClient.get<Array<TopFreelancer & { profile_pic?: string }>>("/top-freelancers/"),
          apiClient.get<WalletData>("/wallet/", authHeaders),
        ]);

        setWalletBalance(walletRes.data.balance);

        const enriched: TopFreelancer[] = freelancersRes.data.map((u) => ({
          name: u.name,
          skill: u.skill,
          rating: u.rating,
          reviews: u.reviews,
          gigs: u.gigs,
          avatar: u.profile_pic ? getImageUrl(u.profile_pic) : "/pro-pic.webp",
        }));
        setTopFreelancers(enriched);

        if (buyerId) {
          const jobsRes = await apiClient.get<BuyerJob[]>(`/jobs/buyer/${buyerId}`);
          setJobs(jobsRes.data);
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
          You have {jobs.length} projects posted. Find the perfect freelancer for your next idea.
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
            label: "Projects Posted",
            value: jobs.length,
            icon: <FaBriefcase size={15} className="text-slate-400" />,
          },
          {
            label: "Top Freelancers",
            value: topFreelancers.length,
            icon: <FaUsers size={15} className="text-slate-400" />,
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
          onClick={() => navigate("/buyer/post-job")}
          className="group flex items-center gap-3 bg-gradient-to-r from-indigo-600 to-violet-600 text-white p-4 rounded-2xl shadow-lg shadow-indigo-500/25 hover:shadow-xl hover:shadow-indigo-500/30 hover:-translate-y-0.5 transition-all cursor-pointer text-left"
        >
          <span className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center transition-transform group-hover:rotate-90"><FaPlus size={14} /></span>
          <div>
            <p className="font-medium text-sm">Post a New Job</p>
            <p className="text-indigo-200 text-xs">Find the perfect freelancer</p>
          </div>
        </button>
        <button
          type="button"
          onClick={() => navigate("/buyer/find-freelancer")}
          className="group flex items-center gap-3 bg-white border border-slate-200 text-slate-700 p-4 rounded-2xl lift-card cursor-pointer text-left"
        >
          <FaUsers className="text-slate-400" size={14} />
          <div>
            <p className="font-medium text-sm">Find Freelancers</p>
            <p className="text-slate-400 text-xs">Browse talented professionals</p>
          </div>
        </button>
      </motion.div>

      {/* My Projects */}
      <motion.div
        className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35 }}
      >
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-semibold text-slate-800 text-sm">My Projects</h3>
          <button
            onClick={() => navigate("/buyer/my-projects")}
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer flex items-center gap-1"
          >
            View All <FaArrowRight size={10} />
          </button>
        </div>
        {jobs.length === 0 ? (
          <div className="py-12 text-center">
            <FaBriefcase className="mx-auto text-slate-200 mb-3" size={32} />
            <p className="text-sm text-slate-400">No projects posted yet.</p>
            <button
              onClick={() => navigate("/buyer/post-job")}
              className="mt-3 text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
            >
              Post your first job →
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-50">
            {jobs.slice(0, 5).map((job) => (
              <div key={job.id} className="px-6 py-3.5 flex items-center justify-between hover:bg-slate-50/50 transition-colors">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-2 h-2 bg-indigo-500 rounded-full shrink-0" />
                  <span className="font-medium text-sm text-slate-700 truncate">{job.title}</span>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-xs font-medium text-slate-400 bg-slate-100 px-2.5 py-1 rounded-full">
                    {job.category ?? "General"}
                  </span>
                  {job.deadline && (
                    <span className="text-xs text-slate-400">{job.deadline}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </motion.div>

      {/* Top Freelancers */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-slate-800 text-sm">Top Freelancers</h3>
          <button
            onClick={() => navigate("/buyer/find-freelancer")}
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer flex items-center gap-1"
          >
            View All <FaArrowRight size={10} />
          </button>
        </div>
        {topFreelancers.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-100 py-12 text-center">
            <FaUsers className="mx-auto text-slate-200 mb-3" size={32} />
            <p className="text-sm text-slate-400">No freelancers available yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {topFreelancers.map((freelancer, index) => (
              <motion.div
                key={index}
                custom={index + 5}
                variants={cardVariants}
                initial="hidden"
                animate="visible"
                className="bg-white rounded-xl border border-slate-200 p-4 hover:border-slate-300 hover:shadow-sm transition-all"
              >
                <div className="flex items-center gap-3 mb-3">
                  <img
                    src={freelancer.avatar}
                    alt={freelancer.name}
                    className="w-10 h-10 rounded-full object-cover"
                  />
                  <div className="min-w-0">
                    <h4 className="font-medium text-slate-800 text-sm truncate">{freelancer.name}</h4>
                    <p className="text-xs text-slate-400 truncate">{freelancer.skill}</p>
                  </div>
                  <div className="ml-auto flex items-center gap-1 text-amber-500 shrink-0">
                    <FaStar size={10} />
                    <span className="text-xs font-medium">{freelancer.rating}</span>
                  </div>
                </div>
                {freelancer.gigs[0] && (
                  <div className="bg-slate-50 rounded-lg p-2.5">
                    <h5 className="font-medium text-slate-600 text-xs truncate">{freelancer.gigs[0].title}</h5>
                    <div className="flex items-center justify-between mt-1">
                      <span className="text-sm font-semibold text-slate-800">৳{freelancer.gigs[0].price}</span>
                      <span className="text-[10px] text-slate-400">{freelancer.gigs[0].delivery}d delivery</span>
                    </div>
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>
    </section>
  );
};

export default BuyerDashboard;
