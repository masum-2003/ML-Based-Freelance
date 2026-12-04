import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  FaUserTie,
  FaUsers,
  FaBriefcase,
  FaArrowRight,
  FaMoneyBillWave,
} from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import apiClient from "../../lib/apiClient";
import useAuth from "../../hooks/useAuth";
import type { PgUser } from "../../types";

interface JobItem {
  id: number;
  title: string;
  category?: string;
}

const cardVariants = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.5, ease: "easeOut" },
  }),
};

const AdminDashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [buyers, setBuyers] = useState(0);
  const [freelancers, setFreelancers] = useState(0);
  const [projects, setProjects] = useState<JobItem[]>([]);
  const [totalUsers, setTotalUsers] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [usersRes, jobsRes] = await Promise.all([
          apiClient.get<PgUser[]>("/users/"),
          apiClient.get<JobItem[]>("/jobs/"),
        ]);

        const buyerCount = usersRes.data.filter((u) => u.role === "buyer").length;
        const freelancerCount = usersRes.data.filter((u) => u.role === "freelancer").length;

        setBuyers(buyerCount);
        setFreelancers(freelancerCount);
        setTotalUsers(usersRes.data.length);
        setProjects(jobsRes.data);
      } catch (err) {
        console.error("Error fetching admin data:", err);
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

  const stats = [
    {
      label: "Total Users",
      value: totalUsers,
      icon: <FaUsers size={16} className="text-slate-400" />,
      action: () => navigate("/admin/users"),
    },
    {
      label: "Buyers",
      value: buyers,
      icon: <FaUserTie size={16} className="text-slate-400" />,
      action: () => navigate("/admin/users"),
    },
    {
      label: "Freelancers",
      value: freelancers,
      icon: <FaUsers size={16} className="text-slate-400" />,
      action: () => navigate("/admin/users"),
    },
    {
      label: "Total Projects",
      value: projects.length,
      icon: <FaBriefcase size={16} className="text-slate-400" />,
      action: () => navigate("/admin/all-projects"),
    },
  ];

  const quickActions = [
    {
      title: "User Management",
      description: "View, verify, and manage all registered users.",
      icon: <FaUsers className="text-slate-500" size={18} />,
      action: () => navigate("/admin/users"),
    },
    {
      title: "Payout Requests",
      description: "Review and process freelancer withdrawals.",
      icon: <FaMoneyBillWave className="text-slate-500" size={18} />,
      action: () => navigate("/admin/payout-requests"),
    },
    {
      title: "All Projects",
      description: "Browse and monitor all platform projects.",
      icon: <FaBriefcase className="text-slate-500" size={18} />,
      action: () => navigate("/admin/all-projects"),
    },
  ];

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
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
        <h1 className="relative text-2xl font-bold mb-1">Welcome back, {user?.name?.split(" ")[0] ?? "Admin"}</h1>
        <p className="relative text-indigo-100 text-sm">
          {totalUsers} users and {projects.length} projects on the platform.
        </p>
      </motion.div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, i) => (
          <motion.div
            key={stat.label}
            custom={i}
            variants={cardVariants}
            initial="hidden"
            animate="visible"
            onClick={stat.action}
            className="group bg-white rounded-2xl p-5 cursor-pointer border border-slate-200 lift-card"
          >
            <div className="flex items-center justify-between mb-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${["bg-indigo-50 [&_svg]:text-indigo-500!", "bg-emerald-50 [&_svg]:text-emerald-500!", "bg-amber-50 [&_svg]:text-amber-500!", "bg-rose-50 [&_svg]:text-rose-500!"][i % 4]}`}>{stat.icon}</div>
              <FaArrowRight className="text-slate-300 transition-transform group-hover:translate-x-1 group-hover:text-indigo-400" size={10} />
            </div>
            <p className="text-2xl font-semibold text-slate-800">{stat.value}</p>
            <p className="text-xs text-slate-500 mt-0.5">{stat.label}</p>
          </motion.div>
        ))}
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-3">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {quickActions.map((action, i) => (
            <motion.div
              key={action.title}
              custom={i + 4}
              variants={cardVariants}
              initial="hidden"
              animate="visible"
              onClick={action.action}
              className="bg-white border border-slate-200 rounded-2xl p-4 cursor-pointer lift-card group"
            >
              <div className="mb-2">{action.icon}</div>
              <h3 className="font-medium text-slate-800 text-sm mb-0.5">{action.title}</h3>
              <p className="text-xs text-slate-400 leading-relaxed">{action.description}</p>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Recent Projects */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm"
      >
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
          <h2 className="font-semibold text-slate-800 text-sm">Recent Projects</h2>
          <button
            onClick={() => navigate("/admin/all-projects")}
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer flex items-center gap-1"
          >
            View All <FaArrowRight size={10} />
          </button>
        </div>
        <div className="divide-y divide-slate-50">
          {projects.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-8">No projects yet.</p>
          ) : (
            projects.slice(0, 5).map((job, i) => (
              <div
                key={job.id}
                className="px-5 py-3 flex items-center justify-between hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600 font-bold text-xs">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="font-medium text-sm text-slate-700">{job.title}</span>
                </div>
                <span className="text-xs font-medium text-slate-400 bg-slate-100 px-2.5 py-1 rounded-full">
                  {job.category ?? "General"}
                </span>
              </div>
            ))
          )}
        </div>
      </motion.div>
    </div>
  );
};

export default AdminDashboard;
