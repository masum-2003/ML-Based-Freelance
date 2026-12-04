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
          { name: "My Profile", href: "/buyer/profile", icon: <FaUser size={18} /> },
        ]
      : [
          { name: "Dashboard", href: "/admin/dashboard", icon: <FaTachometerAlt size={18} /> },
          { name: "Users", href: "users", icon: <FaUsers size={18} /> },
          { name: "Fraud Detection", href: "fraud-detection", icon: <FaShieldAlt size={18} /> },
          { name: "Projects", href: "all-projects", icon: <FaFolder size={18} /> },
          { name: "Payout Requests", href: "payout-requests", icon: <FaWallet size={18} /> },
          { name: "Wallet", href: "wallet", icon: <FaWallet size={18} /> },
        ],
  ];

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
                    ? "bg-gradient-to-r from-indigo-600 to-indigo-500 text-white font-semibold shadow-lg shadow-indigo-600/20"
                    : "text-slate-400 hover:text-white hover:bg-white/5 hover:translate-x-0.5"
                } ${isSidebarOpen ? "px-3" : "justify-center"}`
              }
            >
              {() => (
                <>
                  <span className="shrink-0">{link.icon}</span>
                  {isSidebarOpen && <span className="whitespace-nowrap">{link.name}</span>}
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
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Topbar */}
        <header className="bg-white/80 backdrop-blur-md border-b border-slate-200/80 px-6 py-3 flex items-center justify-between sticky top-0 z-30">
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
        <main className="flex-1 p-6 overflow-y-auto bg-[radial-gradient(ellipse_at_top_right,_rgba(99,102,241,0.07)_0%,_transparent_55%)]">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>
    </div>
  );
};

export default Dashboard;

