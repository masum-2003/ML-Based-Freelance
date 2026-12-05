import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  FaUserTie,
  FaUsers,
  FaBriefcase,
  FaArrowRight,
  FaMoneyBillWave,
  FaShieldAlt,
  FaChartPie,
  FaUserPlus,
  FaLaptopCode,
  FaFlag,
} from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import apiClient from "../../lib/apiClient";
import useAuth from "../../hooks/useAuth";
import type { PgUser } from "../../types";
import { BarList, DashboardHero, Donut, Panel, StatCard } from "../../components/dashboard/DashboardWidgets";

interface JobItem {
  id: number;
  title: string;
  category?: string;
}

const AdminDashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [buyers, setBuyers] = useState(0);
  const [freelancers, setFreelancers] = useState(0);
  const [projects, setProjects] = useState<JobItem[]>([]);
  const [totalUsers, setTotalUsers] = useState(0);
  const [users, setUsers] = useState<PgUser[]>([]);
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
        setUsers(usersRes.data);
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

  const admins = totalUsers - buyers - freelancers;
  const firstName = user?.name?.split(" ")[0] ?? "Admin";
  const categoryCounts = Object.entries(
    projects.reduce<Record<string, number>>((acc, j) => {
      const key = j.category || "General";
      acc[key] = (acc[key] ?? 0) + 1;
      return acc;
    }, {})
  )
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 6);
  const newestUsers = [...users].sort((a, b) => b.id - a.id).slice(0, 5);
  const roleBadge: Record<string, string> = {
    buyer: "bg-indigo-50 text-indigo-700",
    freelancer: "bg-amber-50 text-amber-700",
    admin: "bg-violet-50 text-violet-700",
  };

  const quickActions = [
    {
      title: "User Management",
      description: "View, verify, and manage all registered users.",
      icon: <FaUsers size={16} />,
      tone: "bg-indigo-50 text-indigo-600",
      action: () => navigate("/admin/users"),
    },
    {
      title: "User Reports",
      description: "Fraud reports ranked by ML risk score.",
      icon: <FaFlag size={16} />,
      tone: "bg-violet-50 text-violet-600",
      action: () => navigate("/admin/reports"),
    },
    {
      title: "Fraud Detection",
      description: "Review accounts flagged as suspicious.",
      icon: <FaShieldAlt size={16} />,
      tone: "bg-rose-50 text-rose-600",
      action: () => navigate("/admin/fraud-detection"),
    },
    {
      title: "Payout Requests",
      description: "Review and process freelancer withdrawals.",
      icon: <FaMoneyBillWave size={16} />,
      tone: "bg-emerald-50 text-emerald-600",
      action: () => navigate("/admin/payout-requests"),
    },
    {
      title: "All Projects",
      description: "Browse and monitor all platform projects.",
      icon: <FaBriefcase size={16} />,
      tone: "bg-amber-50 text-amber-600",
      action: () => navigate("/admin/all-projects"),
    },
  ];

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <DashboardHero
        title={`Welcome back, ${firstName}`}
        subtitle={`${totalUsers} users and ${projects.length} projects on the platform.`}
        tips={[
          `${freelancers} freelancers and ${buyers} buyers are registered.`,
          "Check Fraud Detection regularly for suspicious accounts.",
          "Payout requests are waiting for your review in Payout Requests.",
          `On average there are ${buyers ? (projects.length / buyers).toFixed(1) : 0} projects per buyer.`,
        ]}
        actions={[
          { label: "Review Reports", icon: <FaFlag size={12} />, onClick: () => navigate("/admin/reports"), primary: true },
          { label: "Fraud Detection", icon: <FaShieldAlt size={12} />, onClick: () => navigate("/admin/fraud-detection") },
          { label: "Payout Requests", icon: <FaMoneyBillWave size={12} />, onClick: () => navigate("/admin/payout-requests") },
        ]}
        icons={[<FaUsers size={18} />, <FaShieldAlt size={18} />, <FaBriefcase size={18} />, <FaChartPie size={18} />]}
      />

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard index={0} icon={<FaUsers size={16} />} label="Total Users" value={totalUsers} onClick={() => navigate("/admin/users")} />
        <StatCard index={1} icon={<FaUserTie size={16} />} label="Buyers" value={buyers} onClick={() => navigate("/admin/users")} />
        <StatCard index={2} icon={<FaLaptopCode size={16} />} label="Freelancers" value={freelancers} onClick={() => navigate("/admin/users")} />
        <StatCard index={3} icon={<FaBriefcase size={16} />} label="Total Projects" value={projects.length} onClick={() => navigate("/admin/all-projects")} />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Panel title="User Mix" icon={<FaUsers size={13} />} delay={0.35}>
          <div className="p-5">
            <Donut
              centerLabel="users"
              segments={[
                { label: "Buyers", value: buyers },
                { label: "Freelancers", value: freelancers },
                { label: "Admins", value: Math.max(0, admins) },
              ]}
            />
          </div>
        </Panel>
        <Panel title="Projects by Category" icon={<FaChartPie size={13} />} delay={0.4}>
          <div className="p-5">
            <BarList items={categoryCounts} empty="No projects yet." />
          </div>
        </Panel>
      </div>

      {/* Quick actions */}
      <div>
        <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {quickActions.map((action, i) => (
            <motion.div
              key={action.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.45 + i * 0.07 }}
              onClick={action.action}
              className="group bg-white border border-slate-200 rounded-2xl p-4 cursor-pointer lift-card"
            >
              <div className="flex items-center justify-between mb-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110 group-hover:-rotate-6 ${action.tone}`}>
                  {action.icon}
                </div>
                <FaArrowRight className="text-slate-300 transition-all group-hover:translate-x-1 group-hover:text-indigo-500" size={11} />
              </div>
              <h3 className="font-semibold text-slate-800 text-sm mb-0.5">{action.title}</h3>
              <p className="text-xs text-slate-400 leading-relaxed">{action.description}</p>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Recent projects + newest members */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Panel
          className="lg:col-span-2"
          title="Recent Projects"
          icon={<FaBriefcase size={13} />}
          delay={0.5}
          action={
            <button
              onClick={() => navigate("/admin/all-projects")}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer flex items-center gap-1 group"
            >
              View All <FaArrowRight size={10} className="transition-transform group-hover:translate-x-1" />
            </button>
          }
        >
          <div className="divide-y divide-slate-50">
            {projects.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-8">No projects yet.</p>
            ) : (
              projects.slice(0, 6).map((job, i) => (
                <motion.div
                  key={job.id}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.55 + i * 0.06 }}
                  className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-indigo-50/40 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-8 h-8 shrink-0 rounded-lg bg-gradient-to-br from-indigo-500 to-violet-500 flex items-center justify-center text-white font-bold text-xs shadow-sm">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="font-medium text-sm text-slate-700 truncate">{job.title}</span>
                  </div>
                  <span className="shrink-0 text-xs font-medium text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
                    {job.category ?? "General"}
                  </span>
                </motion.div>
              ))
            )}
          </div>
        </Panel>

        <Panel title="Newest Members" icon={<FaUserPlus size={13} />} delay={0.55}>
          <ul className="divide-y divide-slate-50">
            {newestUsers.map((u, i) => (
              <motion.li
                key={u.id}
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.6 + i * 0.06 }}
                className="px-5 py-3 flex items-center gap-3"
              >
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-400 to-violet-500 text-white flex items-center justify-center text-xs font-bold shrink-0">
                  {u.name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-slate-700 truncate">{u.name}</p>
                  <p className="text-[11px] text-slate-400 truncate">{u.email}</p>
                </div>
                <span className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full ${roleBadge[u.role] ?? "bg-slate-100 text-slate-500"}`}>
                  {u.role}
                </span>
              </motion.li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
};

export default AdminDashboard;
