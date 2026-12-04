import { useState } from "react";
import { Menu, X } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import useRole from "../hooks/useRole";

interface NavLinkItem {
  name: string;
  href?: string;
}

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { user, logout } = useAuth();
  const { role } = useRole();
  const navigate = useNavigate();

  const navLinks: NavLinkItem[] = user
    ? role === "buyer"
      ? [
          { name: "Dashboard", href: "/buyer/dashboard" },
          { name: "Create Job", href: "/buyer/post-job" },
          { name: "My Projects", href: "/buyer/my-projects" },
          { name: "Courses", href: "/courses" },
          { name: "Profile", href: "/buyer/profile" },
          { name: "Sign Out" },
        ]
      : role === "admin"
      ? [
          { name: "Dashboard", href: "/admin/dashboard" },
          { name: "Users", href: "/admin/users" },
          { name: "Projects", href: "/admin/all-projects" },
          { name: "Payouts", href: "/admin/payout-requests" },
          { name: "Sign Out" },
        ]
      : [
          { name: "Dashboard", href: "/freelancer/dashboard" },
          { name: "Browse Jobs", href: "/freelancer/browse-jobs" },
          { name: "My Gigs", href: "/freelancer/my-gigs" },
          { name: "Courses", href: "/courses" },
          { name: "Profile", href: "/freelancer/profile" },
          { name: "Sign Out" },
        ]
    : [
        { name: "Home", href: "/" },
        { name: "About Us", href: "/about-us" },
        { name: "Courses", href: "/courses" },
        { name: "Log In", href: "/login" },
        { name: "Sign Up", href: "/sign-up" },
      ];

  const handleSignOut = () => {
    logout();
    navigate("/");
  };

  return (
    <nav className="bg-white/95 backdrop-blur-md fixed w-full z-50 border-b border-slate-200 shadow-sm">
      <div className="px-4 py-3 max-w-7xl mx-auto">
        <div className="flex justify-between items-center">
          {/* Brand */}
          <Link
            to="/"
            className="flex items-center gap-2 group"
          >
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center group-hover:bg-indigo-700 transition-colors">
              <span className="text-white font-black text-sm">C</span>
            </div>
            <span className="text-xl font-extrabold text-indigo-600 tracking-tight">CreativeHut</span>
          </Link>

          {/* Desktop menu */}
          <div className="hidden md:flex items-center gap-1">
            {navLinks.map((link) =>
              link.name === "Sign Out" ? (
                <button
                  key={link.name}
                  onClick={handleSignOut}
                  className="text-slate-500 hover:text-red-500 font-medium text-sm px-4 py-2 rounded-md transition-colors cursor-pointer"
                >
                  {link.name}
                </button>
              ) : link.name === "Sign Up" ? (
                <Link
                  key={link.name}
                  to={link.href!}
                  className="bg-amber-400 hover:bg-amber-500 text-slate-900 font-semibold text-sm px-4 py-2 rounded-full transition-colors ml-2"
                >
                  {link.name}
                </Link>
              ) : link.name === "Log In" ? (
                <Link
                  key={link.name}
                  to={link.href!}
                  className="text-indigo-600 font-semibold text-sm px-4 py-2 rounded-full border border-indigo-200 hover:bg-indigo-50 transition-colors"
                >
                  {link.name}
                </Link>
              ) : (
                <Link
                  key={link.name}
                  to={link.href!}
                  className="text-slate-600 hover:text-indigo-600 font-medium text-sm px-4 py-2 rounded-md transition-colors"
                >
                  {link.name}
                </Link>
              )
            )}
          </div>

          {/* Hamburger */}
          <div className="md:hidden">
            <button
              className="text-slate-600 hover:text-indigo-600 cursor-pointer p-1 rounded-md hover:bg-slate-100 transition-colors"
              onClick={() => setIsOpen(!isOpen)}
            >
              {isOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {isOpen && (
          <div className="md:hidden mt-3 space-y-1 pb-3 border-t border-slate-100 pt-3">
            {navLinks.map((link) =>
              link.name === "Sign Out" ? (
                <button
                  key={link.name}
                  onClick={() => { handleSignOut(); setIsOpen(false); }}
                  className="block w-full text-left px-3 py-2 rounded-md text-slate-500 hover:text-red-500 hover:bg-red-50 transition-colors cursor-pointer font-medium text-sm"
                >
                  {link.name}
                </button>
              ) : link.name === "Sign Up" ? (
                <Link
                  key={link.name}
                  to={link.href!}
                  onClick={() => setIsOpen(false)}
                  className="block px-3 py-2 rounded-md bg-amber-400 hover:bg-amber-500 text-slate-900 font-semibold text-sm text-center transition-colors"
                >
                  {link.name}
                </Link>
              ) : (
                <Link
                  key={link.name}
                  to={link.href!}
                  className="block px-3 py-2 rounded-md text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 transition-colors font-medium text-sm"
                  onClick={() => setIsOpen(false)}
                >
                  {link.name}
                </Link>
              )
            )}
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
