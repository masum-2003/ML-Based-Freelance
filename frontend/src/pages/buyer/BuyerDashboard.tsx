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
  FaGavel,
  FaChartPie,
  FaCalendarAlt,
  FaSearch,
  FaRocket,
} from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import useAuth from "../../hooks/useAuth";
import type { Proposal, TopFreelancer, WalletData } from "../../types";
import { BarList, DashboardHero, Panel, StatCard } from "../../components/dashboard/DashboardWidgets";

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
  const [bidCounts, setBidCounts] = useState<Record<number, number>>({});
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
          // How many bids each project has received
          const counts = await Promise.all(
            jobsRes.data.map((job) =>
              apiClient
                .get<Proposal[]>(`/proposals/job/${job.id}`)
                .then((r) => [job.id, r.data.length] as const)
                .catch(() => [job.id, 0] as const)
            )
          );
          setBidCounts(Object.fromEntries(counts));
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

  const totalBids = Object.values(bidCounts).reduce((sum, n) => sum + n, 0);
  const firstName = user?.name?.split(" ")[0] ?? "there";
  const categoryCounts = Object.entries(
    jobs.reduce<Record<string, number>>((acc, j) => {
      const key = j.category || "General";
      acc[key] = (acc[key] ?? 0) + 1;
      return acc;
    }, {})
  )
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value);
  const upcoming = jobs
    .filter((j) => j.deadline && !Number.isNaN(new Date(j.deadline).getTime()))
    .map((j) => ({ ...j, days: Math.ceil((new Date(j.deadline!).getTime() - Date.now()) / 86_400_000) }))
    .filter((j) => j.days >= 0)
    .sort((a, b) => a.days - b.days)
    .slice(0, 4);

  return (
    <section className="space-y-6 max-w-6xl mx-auto">
      <DashboardHero
        title={`Welcome back, ${firstName}`}
        subtitle={`You have ${jobs.length} projects posted and ${totalBids} bids received so far.`}
        tips={[
          "Tip: projects with a clear budget range get more bids.",
          "Tip: list the exact skills you need so the right freelancers find you.",
          "Tip: check the \"% Match\" score in My Projects to pick the best proposal.",
          "Tip: keep your wallet funded so you can accept a bid right away.",
        ]}
        actions={[
          { label: "Post a New Job", icon: <FaPlus size={12} />, onClick: () => navigate("/buyer/post-job"), primary: true },
          { label: "Find Freelancers", icon: <FaSearch size={12} />, onClick: () => navigate("/buyer/find-freelancer") },
        ]}
        icons={[<FaBriefcase size={18} />, <FaGavel size={18} />, <FaUsers size={18} />, <FaRocket size={18} />]}
      />

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard index={0} icon={<FaWallet size={16} />} label="Wallet Balance" value={walletBalance} prefix="৳" decimals={2} onClick={() => navigate("/buyer/wallet")} />
        <StatCard index={1} icon={<FaBriefcase size={16} />} label="Projects Posted" value={jobs.length} onClick={() => navigate("/buyer/my-projects")} />
        <StatCard index={2} icon={<FaGavel size={16} />} label="Bids Received" value={totalBids} hint={jobs.length ? `~${(totalBids / jobs.length).toFixed(1)} / project` : undefined} onClick={() => navigate("/buyer/my-projects")} />
        <StatCard index={3} icon={<FaUsers size={16} />} label="Top Freelancers" value={topFreelancers.length} onClick={() => navigate("/buyer/find-freelancer")} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* My Projects with bid counts */}
        <Panel
          className="lg:col-span-2"
          title="My Projects"
          icon={<FaBriefcase size={13} />}
          action={
            <button
              onClick={() => navigate("/buyer/my-projects")}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer flex items-center gap-1 group"
            >
              View All <FaArrowRight size={10} className="transition-transform group-hover:translate-x-1" />
            </button>
          }
        >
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
              {jobs.slice(0, 6).map((job, i) => {
                const bids = bidCounts[job.id] ?? 0;
                return (
                  <motion.div
                    key={job.id}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.4 + i * 0.06 }}
                    onClick={() => navigate("/buyer/my-projects")}
                    className="px-5 py-3.5 flex items-center gap-4 hover:bg-indigo-50/40 transition-colors cursor-pointer group"
                  >
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-500 text-white flex items-center justify-center text-xs font-bold shrink-0 shadow-sm">
                      {job.title.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-sm text-slate-700 truncate group-hover:text-indigo-700 transition-colors">{job.title}</p>
                      <p className="text-[11px] text-slate-400 flex items-center gap-2">
                        <span>{job.category ?? "General"}</span>
                        {job.deadline && (
                          <span className="flex items-center gap-1">
                            <FaCalendarAlt size={9} /> {job.deadline}
                          </span>
                        )}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 text-xs font-semibold px-2.5 py-1 rounded-full ${
                        bids > 0 ? "bg-amber-50 text-amber-700 border border-amber-200" : "bg-slate-100 text-slate-400"
                      }`}
                    >
                      {bids} {bids === 1 ? "bid" : "bids"}
                    </span>
                  </motion.div>
                );
              })}
            </div>
          )}
        </Panel>

        {/* Right column */}
        <div className="space-y-6">
          <Panel title="Projects by Category" icon={<FaChartPie size={13} />} delay={0.4}>
            <div className="p-5">
              <BarList items={categoryCounts} empty="No projects yet." />
            </div>
          </Panel>
          <Panel title="Upcoming Deadlines" icon={<FaCalendarAlt size={13} />} delay={0.5}>
            {upcoming.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-6">No upcoming deadlines.</p>
            ) : (
              <ul className="divide-y divide-slate-50">
                {upcoming.map((j) => (
                  <li key={j.id} className="px-5 py-3 flex items-center gap-3">
                    <div className={`w-11 text-center rounded-lg py-1 shrink-0 ${j.days <= 7 ? "bg-amber-50 text-amber-700" : "bg-indigo-50 text-indigo-700"}`}>
                      <p className="text-sm font-bold leading-none">{j.days}</p>
                      <p className="text-[9px] uppercase font-semibold">days</p>
                    </div>
                    <p className="text-sm text-slate-700 truncate">{j.title}</p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>

      {/* Top Freelancers */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-slate-800 text-sm flex items-center gap-2">
            <FaStar className="text-amber-500" size={13} /> Top Freelancers
          </h3>
          <button
            onClick={() => navigate("/buyer/find-freelancer")}
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer flex items-center gap-1 group"
          >
            View All <FaArrowRight size={10} className="transition-transform group-hover:translate-x-1" />
          </button>
        </div>
        {topFreelancers.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-100 py-12 text-center">
            <FaUsers className="mx-auto text-slate-200 mb-3" size={32} />
            <p className="text-sm text-slate-400">No freelancers available yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {topFreelancers.map((freelancer, index) => (
              <motion.div
                key={index}
                custom={index + 5}
                variants={cardVariants}
                initial="hidden"
                animate="visible"
                className="group relative overflow-hidden bg-white rounded-2xl border border-slate-200 p-4 lift-card"
              >
                <div className="absolute -right-8 -top-8 w-24 h-24 rounded-full bg-gradient-to-br from-indigo-100 to-violet-100 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                <div className="relative flex items-center gap-3 mb-3">
                  <img
                    src={freelancer.avatar}
                    alt={freelancer.name}
                    className="w-11 h-11 rounded-full object-cover ring-2 ring-white shadow"
                  />
                  <div className="min-w-0">
                    <h4 className="font-semibold text-slate-800 text-sm truncate">{freelancer.name}</h4>
                    <p className="text-xs text-slate-400 truncate">{freelancer.skill}</p>
                  </div>
                  <div className="ml-auto flex items-center gap-1 text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full shrink-0">
                    <FaStar size={10} />
                    <span className="text-xs font-semibold">{freelancer.rating}</span>
                  </div>
                </div>
                {freelancer.gigs[0] && (
                  <div className="relative bg-slate-50 rounded-xl p-3">
                    <h5 className="font-medium text-slate-600 text-xs truncate">{freelancer.gigs[0].title}</h5>
                    <div className="flex items-center justify-between mt-1">
                      <span className="text-sm font-bold text-slate-800">৳{freelancer.gigs[0].price}</span>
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
