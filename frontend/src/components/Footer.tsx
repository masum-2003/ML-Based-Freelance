import { Link } from "react-router-dom";
import { FaGithub, FaLinkedin, FaTwitter, FaHeart } from "react-icons/fa";

export default function Footer() {
  return (
    <footer className="bg-slate-900 pt-14 pb-6">
      <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-4 gap-10">
        {/* Brand Section */}
        <div>
          <Link to="/" className="flex items-center gap-2 mb-4 group w-fit">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center group-hover:bg-indigo-500 transition-colors">
              <span className="text-white font-black text-sm">C</span>
            </div>
            <span className="text-white font-extrabold text-xl tracking-tight">CreativeHut</span>
          </Link>
          <p className="text-slate-400 text-sm leading-relaxed">
            Empowering Bangladesh's freelancers to connect with the world. Build, earn, and grow with us.
          </p>
          {/* Social links */}
          <div className="flex gap-4 mt-5">
            <a href="#" className="text-slate-500 hover:text-indigo-400 transition-colors" aria-label="Twitter"><FaTwitter size={18} /></a>
            <a href="#" className="text-slate-500 hover:text-indigo-400 transition-colors" aria-label="LinkedIn"><FaLinkedin size={18} /></a>
            <a href="#" className="text-slate-500 hover:text-indigo-400 transition-colors" aria-label="GitHub"><FaGithub size={18} /></a>
          </div>
        </div>

        {/* Quick Links */}
        <div>
          <h3 className="text-slate-200 font-semibold text-sm uppercase tracking-wider mb-4">Quick Links</h3>
          <ul className="space-y-2.5">
            <li><Link to="/" className="text-slate-400 hover:text-indigo-400 transition-colors text-sm">Home</Link></li>
            <li><Link to="/about-us" className="text-slate-400 hover:text-indigo-400 transition-colors text-sm">About Us</Link></li>
            <li><span className="text-slate-600 text-sm cursor-not-allowed">Services</span></li>
            <li><Link to="/contact-us" className="text-slate-400 hover:text-indigo-400 transition-colors text-sm">Contact Us</Link></li>
          </ul>
        </div>

        {/* Support */}
        <div>
          <h3 className="text-slate-200 font-semibold text-sm uppercase tracking-wider mb-4">Support</h3>
          <ul className="space-y-2.5">
            <li><span className="text-slate-600 text-sm cursor-not-allowed">Help Center</span></li>
            <li><Link to="/faq" className="text-slate-400 hover:text-indigo-400 transition-colors text-sm">FAQs</Link></li>
            <li><Link to="/privacy-policy" className="text-slate-400 hover:text-indigo-400 transition-colors text-sm">Terms &amp; Conditions</Link></li>
            <li><Link to="/privacy-policy" className="text-slate-400 hover:text-indigo-400 transition-colors text-sm">Privacy Policy</Link></li>
          </ul>
        </div>

        {/* Contact Info */}
        <div>
          <h3 className="text-slate-200 font-semibold text-sm uppercase tracking-wider mb-4">Contact Us</h3>
          <ul className="space-y-2.5 text-sm">
            <li className="flex items-start gap-2"><span className="text-slate-300 font-semibold min-w-fit">Email:</span><span className="text-slate-400">support@creativehut.com</span></li>
            <li className="flex items-start gap-2"><span className="text-slate-300 font-semibold min-w-fit">Phone:</span><span className="text-slate-400">+880 1398 745 632</span></li>
            <li className="flex items-start gap-2"><span className="text-slate-300 font-semibold min-w-fit">Address:</span><span className="text-slate-400">Mirpur, Dhaka, Bangladesh.</span></li>
          </ul>
        </div>
      </div>

      {/* Copyright */}
      <div className="mt-12 border-t border-slate-800 pt-5 text-center text-slate-500 text-sm flex flex-col sm:flex-row items-center justify-center gap-1">
        <span>&copy; {new Date().getFullYear()} <span className="font-semibold text-slate-400">CreativeHut</span>. All rights reserved.</span>
        <span className="hidden sm:inline">·</span>
        <span className="flex items-center gap-1">Made with <FaHeart className="text-red-500" size={12} /> in Bangladesh</span>
      </div>
    </footer>
  );
}
