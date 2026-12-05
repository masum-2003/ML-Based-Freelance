import { Outlet, NavLink, Link, useNavigate, Navigate, useLocation } from "react-router-dom";
import { useState } from "react";
import { motion } from "framer-motion";
import {
  FaSignOutAlt,
  FaBars,
  FaArrowLeft,
  FaBriefcase,
  FaSearch,
  FaStar,
  FaUser,
  FaPlusCircle,
  FaFolder,
  FaUsers,
  FaTachometerAlt,
  FaWallet,
  FaChevronLeft,
  FaEnvelope,
  FaShieldAlt,
  FaPaperPlane,
  FaChevronRight,
  FaFlag,
} from "react-icons/fa";
import useAuth from "../hooks/useAuth";
import Loading from "../components/Loading";
import { getImageUrl } from "../lib/apiClient";
import type { UserRole } from "../types";

interface NavLinkItem {
  name: string;
  href: string;
  icon: React.ReactNode;
}

/**
 * Each page swings in slightly in 3D. Perspective is only applied while the
 * animation runs: a permanent perspective would break fixed-position modals.
 */
function PageEnter({ children }: { children: React.ReactNode }) {
  const [entering, setEntering] = useState(true);
  return (
    <div style={entering ? { perspective: 1400 } : undefined}>
      <motion.div
        initial={{ opacity: 0, y: 28, rotateX: 8, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        style={{ transformOrigin: "50% 0%" }}
        onAnimationComplete={() => setEntering(false)}
      >
        {children}
      </motion.div>
    </div>
  );
}

const Dashboard = () => {
  const [isSidebarOpen, setSidebarOpen] = useState(true);
  const { user, logout, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  if (loading) return <Loading />;
  if (!user) return <Navigate to="/login" replace />;

  const role: UserRole = user.role;

  const roleName =
    role === "freelancer" ? "Freelancer" : role === "buyer" ? "Buyer" : "Admin";

  const toggleSidebar = () => setSidebarOpen(!isSidebarOpen);

  const navLinks: NavLinkItem[][] = [
    role === "freelancer"
      ? [
          { name: "Dashboard", href: "/freelancer/dashboard", icon: <FaTachometerAlt size={18} /> },
          { name: "My Gigs", href: "my-gigs", icon: <FaBriefcase size={18} /> },
          { name: "Browse Jobs", href: "browse-jobs", icon: <FaSearch size={18} /> },
          { name: "My Skills", href: "my-skills", icon: <FaStar size={18} /> },
          { name: "Messages", href: "messages", icon: <FaEnvelope size={18} /> },
          { name: "Wallet", href: "wallet", icon: <FaWallet size={18} /> },
          { name: "My Reports", href: "reports", icon: <FaFlag size={17} /> },
          { name: "My Profile", href: "profile", icon: <FaUser size={18} /> },
        ]
      : role === "buyer"
      ? [
          { name: "Dashboard", href: "/buyer/dashboard", icon: <FaTachometerAlt size={18} /> },
          { name: "Post a Job", href: "post-job", icon: <FaPlusCircle size={18} /> },
          { name: "My Projects", href: "my-projects", icon: <FaFolder size={18} /> },
          { name: "Find Freelancers", href: "find-freelancer", icon: <FaUsers size={18} /> },
          { name: "Messages", href: "messages", icon: <FaEnvelope size={18} /> },
          { name: "Wallet", href: "wallet", icon: <FaWallet size={18} /> },
          { name: "My Reports", href: "reports", icon: <FaFlag size={17} /> },
          { name: "My Profile", href: "/buyer/profile", icon: <FaUser size={18} /> },
        ]
      : [
          { name: "Dashboard", href: "/admin/dashboard", icon: <FaTachometerAlt size={18} /> },
          { name: "Users", href: "users", icon: <FaUsers size={18} /> },
          { name: "User Reports", href: "reports", icon: <FaFlag size={17} /> },
          { name: "Fraud Detection", href: "fraud-detection", icon: <FaShieldAlt size={18} /> },
          { name: "Projects", href: "all-projects", icon: <FaFolder size={18} /> },
          { name: "Payout Requests", href: "payout-requests", icon: <FaWallet size={18} /> },
          { name: "Wallet", href: "wallet", icon: <FaWallet size={18} /> },
        ],
  ];

  // Header shown above every page except the dashboard home
  const PAGE_INFO: Record<string, { name?: string; icon?: React.ReactNode; description: string }> = {
    "post-job": { description: "Describe your project, set a budget and start receiving bids." },
    "my-projects": { description: "Review the bids on your projects and pick the best freelancer." },
    "find-freelancer": { description: "Discover skilled freelancers that match your needs." },
    messages: { description: "Chat with your clients and freelancers in one place." },
    wallet: { description: "Check your balance, add funds and track every transaction." },
    profile: { description: "Keep your profile up to date so others know who you are." },
    "my-gigs": { description: "Manage the services you offer to buyers." },
    "new-gig": { name: "Create New Gig", icon: <FaPlusCircle size={18} />, description: "Showcase a new service with a title, price and image." },
    "browse-jobs": { description: "Find projects that match your skills and place your bid." },
    "my-skills": { description: "Pass a short test to add a verified skill to your profile." },
    "proposal-submission": { name: "Submit Proposal", icon: <FaPaperPlane size={16} />, description: "See the current bids, then send your own proposal." },
    users: { description: "View, verify and manage every registered account." },
    "fraud-detection": { description: "Accounts the model flagged as suspicious, with the reasons." },
    "all-projects": { description: "Browse and moderate every project on the platform." },
    "payout-requests": { description: "Approve or reject freelancer withdrawal requests." },
    reports: role === "admin"
      ? { description: "Fraud reports ranked by ML risk. ML recommends, you decide." }
      : { description: "Track the reports you have filed and their outcome." },
  };
  const segment = location.pathname.split("/").filter(Boolean).pop() ?? "";
  const navMatch = navLinks[0].find((l) => l.href.split("/").pop() === segment);
  const pageInfo = segment !== "dashboard" && PAGE_INFO[segment]
    ? { name: PAGE_INFO[segment].name ?? navMatch?.name ?? segment, icon: PAGE_INFO[segment].icon ?? navMatch?.icon, description: PAGE_INFO[segment].description }
    : null;

  const handleLogOut = () => {
    logout();
    navigate("/");
  };

  const profileHref =
    role === "freelancer"
      ? "/freelancer/profile"
      : role === "buyer"
      ? "/buyer/profile"
      : "admin-profile";

  const avatarSrc = user.profile_pic
    ? getImageUrl(user.profile_pic)
    : "/pro-pic.webp";

  const greeting = (() => {
    const h = new Date().getHours();
    return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
  })();
  const today = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Sidebar */}
      <motion.aside
        animate={{ width: isSidebarOpen ? 260 : 72 }}
        transition={{ duration: 0.3, ease: "easeInOut" }}
        className="bg-gradient-to-b from-slate-900 via-slate-900 to-indigo-950 flex flex-col overflow-hidden shrink-0 shadow-xl relative"
      >
        {/* Soft glow behind the brand */}
        <div className="absolute -top-20 -left-20 w-56 h-56 rounded-full bg-indigo-600/20 blur-3xl pointer-events-none" />

        {/* Brand + Toggle */}
        <div className="relative flex items-center justify-between px-4 pt-5 pb-4">
          {isSidebarOpen && (
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-lg flex items-center justify-center shadow-lg shadow-indigo-600/40">
                <span className="text-white font-black text-sm">C</span>
              </div>
              <span className="text-lg font-bold text-white tracking-tight">CreativeHut</span>
            </div>
          )}
          <button
            onClick={toggleSidebar}
            className="text-slate-400 hover:text-indigo-400 cursor-pointer transition-colors p-1.5 rounded-lg hover:bg-white/5"
          >
            {isSidebarOpen ? <FaChevronLeft size={14} /> : <FaBars size={18} />}
          </button>
        </div>

        {/* User card */}
        <div className={`relative mx-3 mb-4 rounded-xl overflow-hidden ${isSidebarOpen ? "bg-white/5 border border-white/[0.06] p-3" : "flex justify-center py-2"}`}>
          <Link to={profileHref} className={`flex items-center gap-3 ${!isSidebarOpen ? "justify-center" : ""}`}>
            <img
              src={avatarSrc}
              alt={user.name}
              className="w-9 h-9 rounded-lg object-cover shrink-0 ring-2 ring-indigo-500/40"
            />
            {isSidebarOpen && (
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white truncate">{user.name}</p>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-indigo-400">{role}</span>
              </div>
            )}
          </Link>
        </div>

        {/* Back to Home */}
        <div className="px-3 mb-2">
          <Link
            to="/"
            className={`flex items-center gap-3 py-2 rounded-lg transition text-slate-500 hover:text-slate-300 hover:bg-white/5 text-xs font-medium ${
              isSidebarOpen ? "px-3" : "justify-center"
            }`}
          >
            <FaArrowLeft size={12} className="shrink-0" />
            {isSidebarOpen && <span className="whitespace-nowrap">Back to Home</span>}
          </Link>
        </div>

        {/* Divider */}
        <div className="mx-4 mb-2 border-t border-white/5" />

        {/* Navigation */}
        {isSidebarOpen && (
          <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-slate-500 px-6 mb-2">Menu</p>
        )}
        <nav className="flex flex-col gap-0.5 w-full px-3 flex-1">
          {navLinks[0].map((link) => (
            <NavLink
              key={link.name}
              to={link.href}
              end
              className={({ isActive }) =>
                `flex items-center gap-3 py-2.5 rounded-lg transition-all text-sm relative group ${
                  isActive
                    ? "text-white font-semibold"
                    : "text-slate-400 hover:text-white hover:bg-white/5 hover:translate-x-0.5"
                } ${isSidebarOpen ? "px-3" : "justify-center"}`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.span
                      layoutId="sidebar-active-pill"
                      className="absolute inset-0 rounded-lg bg-gradient-to-r from-indigo-600 to-indigo-500 shadow-lg shadow-indigo-600/30"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    />
                  )}
                  <span className="relative shrink-0 transition-transform group-hover:scale-110">{link.icon}</span>
                  {isSidebarOpen && <span className="relative whitespace-nowrap">{link.name}</span>}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Logout */}
        <div className="mt-auto px-3 pb-5">
          <div className="mx-1 mb-3 border-t border-white/5" />
          <button
            onClick={handleLogOut}
            className={`flex items-center gap-3 w-full text-red-400 hover:bg-red-500/10 hover:text-red-300 py-2.5 rounded-lg cursor-pointer transition text-sm ${
              isSidebarOpen ? "px-3" : "justify-center"
            }`}
          >
            <FaSignOutAlt className="shrink-0" />
            {isSidebarOpen && <span>Logout</span>}
          </button>
        </div>
      </motion.aside>

      {/* Content area */}
      <div className="relative flex-1 flex flex-col overflow-hidden">
        {/* Aurora: soft colour blobs drifting behind every page */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
          <div className="aurora-blob absolute -top-24 right-[10%] w-[420px] h-[420px] rounded-full bg-indigo-300/20 blur-3xl" />
          <div className="aurora-blob absolute bottom-[-120px] left-[15%] w-[380px] h-[380px] rounded-full bg-violet-300/15 blur-3xl" style={{ animationDelay: "-8s" }} />
          <div className="aurora-blob absolute top-1/3 right-[-80px] w-[300px] h-[300px] rounded-full bg-amber-200/20 blur-3xl" style={{ animationDelay: "-15s" }} />
        </div>
        {/* Topbar */}
        <header className="relative bg-white/80 backdrop-blur-md border-b border-slate-200/80 px-6 py-3 flex items-center justify-between sticky top-0 z-30">
          <div>
            <h1 className="text-lg font-semibold text-slate-800 leading-tight">
              {roleName} Dashboard
            </h1>
            <p className="text-xs text-slate-400">
              {greeting}, {user.name.split(" ")[0]} · {today}
            </p>
          </div>
          <Link
            to={profileHref}
            className="flex items-center gap-2.5 hover:bg-slate-50 rounded-lg px-2.5 py-1.5 cursor-pointer transition-colors"
          >
            <img
              src={avatarSrc}
              alt={user.name}
              className="w-8 h-8 rounded-full object-cover ring-2 ring-indigo-100"
            />
            <span className="text-sm font-medium text-slate-700">{user.name}</span>
          </Link>
        </header>

        {/* Page content */}
        <main className="dash-main relative flex-1 p-6 overflow-y-auto bg-[radial-gradient(ellipse_at_top_right,_rgba(19,181,161,0.08)_0%,_transparent_55%)]">
          <PageEnter key={location.pathname}>
            {pageInfo && (
              <div className="relative mb-6 overflow-hidden rounded-2xl bg-white border border-slate-200 shadow-sm px-5 py-4 flex items-center gap-4">
                {/* Moving colour strip along the bottom */}
                <div className="absolute z-10 inset-x-0 bottom-0 h-[3px] bg-gradient-to-r from-indigo-500 via-violet-500 to-amber-400 gradient-pan" />
                <div className="absolute -right-10 -top-12 w-40 h-40 rounded-full bg-indigo-50 pointer-events-none" />
                <motion.div
                  className="absolute right-24 top-3 w-3 h-3 rounded-full bg-amber-300/70 pointer-events-none"
                  animate={{ y: [0, 14, 0], opacity: [0.4, 1, 0.4] }}
                  transition={{ duration: 3.5, repeat: Infinity, ease: "easeInOut" }}
                />
                <motion.div
                  className="absolute right-12 bottom-4 w-2 h-2 rounded-full bg-violet-400/70 pointer-events-none"
                  animate={{ y: [0, -12, 0], opacity: [0.4, 1, 0.4] }}
                  transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut", delay: 1 }}
                />
                <motion.div
                  initial={{ scale: 0.6, rotate: -20, opacity: 0 }}
                  animate={{ scale: 1, rotate: 0, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 260, damping: 16 }}
                  className="relative w-12 h-12 shrink-0 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center shadow-lg shadow-indigo-500/30"
                >
                  <span className="absolute inset-0 rounded-2xl bg-indigo-400 animate-ping opacity-20" />
                  <span className="relative">{pageInfo.icon}</span>
                </motion.div>
                <div className="relative min-w-0">
                  <p className="text-[11px] font-medium text-slate-400 flex items-center gap-1.5">
                    {roleName} <FaChevronRight size={8} /> <span className="text-indigo-600">{pageInfo.name}</span>
                  </p>
                  <motion.p
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.15 }}
                    className="text-sm text-slate-600 truncate"
                  >
                    {pageInfo.description}
                  </motion.p>
                </div>
              </div>
            )}
            <Outlet />
          </PageEnter>
        </main>
      </div>
    </div>
  );
};

export default Dashboard;

