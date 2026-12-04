import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import useAuth from "../hooks/useAuth";
import useRole from "../hooks/useRole";

// Staggered container — children animate in sequence
const heroContainer = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.15, delayChildren: 0.1 } },
};

const heroItem = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } },
};

export default function Banner() {
  const { user } = useAuth();
  const { role } = useRole();

  return (
    <div className="relative bg-gradient-to-br from-slate-900 via-indigo-950 to-indigo-900 min-h-screen flex flex-col items-center justify-center text-center px-4 overflow-hidden">
      {/* Decorative radial glow */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(79,70,229,0.25)_0%,_transparent_65%)] pointer-events-none" />
      {/* Subtle dot-grid pattern */}
      <div
        className="absolute inset-0 opacity-[0.06] pointer-events-none"
        style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg width='30' height='30' viewBox='0 0 30 30' xmlns='http://www.w3.org/2000/svg'%3E%3Ccircle cx='2' cy='2' r='1.5' fill='%23ffffff'/%3E%3C/svg%3E\")" }}
      />

      {/* Orchestrated entrance — one parent drives all children */}
      <motion.div
        className="relative flex flex-col items-center"
        variants={heroContainer}
        initial="hidden"
        animate="visible"
      >
        {/* Badge */}
        <motion.div
          variants={heroItem}
          className="mb-6 inline-flex items-center gap-2 bg-indigo-500/20 border border-indigo-400/30 rounded-full px-4 py-2 text-indigo-300 text-sm font-medium backdrop-blur-sm"
        >
          <span>🇧🇩</span>
          <span>Bangladesh's #1 Freelancing Platform</span>
        </motion.div>

        {/* Heading */}
        <motion.h1
          variants={heroItem}
          className="text-5xl md:text-7xl font-extrabold leading-tight text-white mb-6 max-w-4xl"
        >
          Find the Right{" "}
          <span className="text-amber-400">Talent</span>
          ,<br className="hidden md:block" /> Right Now
        </motion.h1>

        {/* Subtitle */}
        <motion.p
          variants={heroItem}
          className="text-slate-300 text-lg md:text-xl mb-10 max-w-2xl leading-relaxed"
        >
          Connect with top Bangladeshi freelancers and bring your project to life
          — affordably, professionally, and efficiently.
        </motion.p>

        {/* CTAs */}
        <motion.div variants={heroItem} className="flex flex-col sm:flex-row gap-4">
        {user?.email ? (
          <>
            {role === "buyer" ? (
              <>
                <Link to="/buyer/dashboard">
                  <button className="bg-amber-400 hover:bg-amber-500 text-slate-900 font-bold py-4 px-8 rounded-xl shadow-lg shadow-amber-400/30 transition-all duration-300 hover:scale-105 cursor-pointer">
                    Go to Dashboard
                  </button>
                </Link>
                <Link to="/buyer/profile">
                  <button className="border border-white/20 text-white hover:bg-white/10 font-semibold py-4 px-8 rounded-xl backdrop-blur-sm transition-all duration-300 cursor-pointer">
                    My Profile
                  </button>
                </Link>
              </>
            ) : (
              <>
                <Link to="/freelancer/dashboard">
                  <button className="bg-amber-400 hover:bg-amber-500 text-slate-900 font-bold py-4 px-8 rounded-xl shadow-lg shadow-amber-400/30 transition-all duration-300 hover:scale-105 cursor-pointer">
                    Go to Dashboard
                  </button>
                </Link>
                <Link to="/freelancer/profile">
                  <button className="border border-white/20 text-white hover:bg-white/10 font-semibold py-4 px-8 rounded-xl backdrop-blur-sm transition-all duration-300 cursor-pointer">
                    My Profile
                  </button>
                </Link>
              </>
            )}
          </>
        ) : (
          <>
            <Link to="/sign-up">
              <button className="bg-amber-400 hover:bg-amber-500 text-slate-900 font-bold py-4 px-8 rounded-xl shadow-lg shadow-amber-400/30 transition-all duration-300 hover:scale-105 cursor-pointer">
                Get Started — It's Free
              </button>
            </Link>
            <Link to="/about-us">
              <button className="border border-white/20 text-white hover:bg-white/10 font-semibold py-4 px-8 rounded-xl backdrop-blur-sm transition-all duration-300 cursor-pointer">
                Learn More
              </button>
            </Link>
          </>
        )}
      </motion.div>

      {/* Bottom stats hint */}
        <motion.div
          variants={heroItem}
          className="mt-16 flex flex-col sm:flex-row gap-8 text-center text-slate-400 text-sm"
        >
          <div><span className="text-white font-bold text-lg">1,200+</span><br />Freelancers</div>
          <div className="hidden sm:block w-px bg-slate-700" />
          <div><span className="text-white font-bold text-lg">320+</span><br />Projects Done</div>
          <div className="hidden sm:block w-px bg-slate-700" />
          <div><span className="text-white font-bold text-lg">99%</span><br />Satisfaction Rate</div>
        </motion.div>
      </motion.div>

      {/* Scroll indicator — gentle infinite nudge */}
      <motion.div
        className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 text-slate-500"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2, duration: 0.8 }}
      >
        <motion.div
          animate={{ y: [0, 6, 0] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
          className="w-5 h-8 border-2 border-slate-600 rounded-full flex items-start justify-center pt-1"
        >
          <div className="w-1 h-2 bg-slate-500 rounded-full" />
        </motion.div>
      </motion.div>
    </div>
  );
}
