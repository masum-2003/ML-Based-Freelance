import { Link } from "react-router-dom";
import { lazy, Suspense, useEffect, useState } from "react";
import { AnimatePresence, motion, useMotionTemplate, useMotionValue, useSpring, type MotionValue } from "framer-motion";
import { FaBolt, FaBriefcase, FaCheckCircle, FaGavel, FaStar, FaWallet } from "react-icons/fa";
import useAuth from "../hooks/useAuth";
import useRole from "../hooks/useRole";

// The WebGL globe is loaded separately so it doesn't slow down the first paint
const HeroGlobe = lazy(() => import("./three/HeroGlobe"));

// Staggered container — children animate in sequence
const heroContainer = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.15, delayChildren: 0.1 } },
};

const heroItem = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } },
};

/** Returns a counter that increases every `ms` milliseconds (drives looping animations). */
function useTicker(ms: number) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), ms);
    return () => clearInterval(id);
  }, [ms]);
  return tick;
}

const ROTATING_WORDS = ["Talent", "Developer", "Designer", "Writer", "Marketer"];

const LIVE_EVENTS = [
  { icon: <FaCheckCircle className="text-emerald-500" size={18} />, title: "React skill verified", sub: "Test passed · 10/10" },
  { icon: <FaGavel className="text-violet-500" size={16} />, title: "New bid received", sub: "Freelancer B · ৳22,000" },
  { icon: <FaWallet className="text-indigo-500" size={16} />, title: "Payment released", sub: "৳18,000 to Freelancer A" },
  { icon: <FaBriefcase className="text-amber-500" size={16} />, title: "New project posted", sub: "Logo Design · ৳5,000" },
];

/** The word after "Find the Right", swapping every few seconds. */
function RotatingWord() {
  const tick = useTicker(2600);
  const word = ROTATING_WORDS[tick % ROTATING_WORDS.length];
  return (
    <span className="relative inline-block">
      <AnimatePresence mode="wait">
        <motion.span
          key={word}
          initial={{ y: "60%", opacity: 0, filter: "blur(6px)" }}
          animate={{ y: "0%", opacity: 1, filter: "blur(0px)" }}
          exit={{ y: "-60%", opacity: 0, filter: "blur(6px)" }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="inline-block bg-gradient-to-r from-amber-300 via-amber-400 to-amber-500 bg-clip-text text-transparent"
        >
          {word}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

// Floating preview cards on the right side of the hero (decorative only)
const floatAnim = (delay: number, distance = 10) => ({
  animate: { y: [0, -distance, 0] },
  transition: { duration: 5, repeat: Infinity, ease: "easeInOut" as const, delay },
});

function HeroPreview({ rotateX, rotateY }: { rotateX: MotionValue<number>; rotateY: MotionValue<number> }) {
  const tick = useTicker(3200);
  const showThirdBid = tick % 2 === 1;
  const event = LIVE_EVENTS[tick % LIVE_EVENTS.length];
  return (
    <motion.div
      className="relative w-full max-w-md h-[460px] mx-auto select-none"
      style={{ rotateX, rotateY, transformStyle: "preserve-3d", transformPerspective: 1100 }}
      aria-hidden="true"
    >
      {/* Main card: a project with incoming bids */}
      <motion.div
        initial={{ opacity: 0, y: 30, rotate: -2 }}
        animate={{ opacity: 1, y: 0, rotate: -2 }}
        transition={{ delay: 0.5, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        className="absolute left-4 right-4 top-12"
        style={{ z: 20 }}
      >
        <motion.div {...floatAnim(0, 8)} className="bg-white/95 backdrop-blur rounded-2xl shadow-2xl shadow-indigo-950/50 p-5 text-left">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-500">New Project</span>
            <span className="text-[10px] font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">● Open</span>
          </div>
          <p className="font-bold text-slate-800">E-commerce Website Development</p>
          <p className="text-xs text-slate-500 mt-1">৳15,000–৳25,000 · 15 days</p>
          <div className="flex gap-1.5 mt-3">
            {["React", "Node.js", "MongoDB"].map((s) => (
              <span key={s} className="text-[10px] font-medium bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded-md">{s}</span>
            ))}
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 space-y-2.5">
            {[
              { n: "Freelancer A", bid: "৳18,000", d: "12 days", c: "from-indigo-500 to-violet-500" },
              { n: "Freelancer B", bid: "৳22,000", d: "10 days", c: "from-amber-400 to-orange-500" },
            ].map((b) => (
              <div key={b.n} className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-full bg-gradient-to-br ${b.c} flex items-center justify-center text-white text-xs font-bold`}>
                  {b.n.slice(-1)}
                </div>
                <div className="flex-1">
                  <p className="text-xs font-semibold text-slate-700">{b.n}</p>
                  <p className="text-[10px] text-slate-400">Delivery in {b.d}</p>
                </div>
                <span className="text-sm font-bold text-slate-800">{b.bid}</span>
              </div>
            ))}
            <AnimatePresence>
              {showThirdBid && (
                <motion.div
                  initial={{ opacity: 0, height: 0, x: -20 }}
                  animate={{ opacity: 1, height: "auto", x: 0 }}
                  exit={{ opacity: 0, height: 0, x: 20 }}
                  transition={{ duration: 0.4 }}
                  className="flex items-center gap-3 overflow-hidden"
                >
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-400 to-indigo-500 flex items-center justify-center text-white text-xs font-bold">C</div>
                  <div className="flex-1">
                    <p className="text-xs font-semibold text-slate-700">
                      Freelancer C <span className="ml-1 text-[9px] font-bold text-white bg-amber-500 px-1.5 py-0.5 rounded">NEW</span>
                    </p>
                    <p className="text-[10px] text-slate-400">Delivery in 11 days</p>
                  </div>
                  <span className="text-sm font-bold text-slate-800">৳20,000</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </motion.div>

      {/* Match score chip */}
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.9, duration: 0.6 }}
        className="absolute -right-2 top-0"
        style={{ z: 110 }}
      >
        <motion.div {...floatAnim(1, 12)} className="flex items-center gap-2 bg-gradient-to-r from-emerald-400 to-teal-500 text-white rounded-xl px-4 py-2.5 shadow-xl shadow-emerald-900/30">
          <FaBolt size={12} />
          <span className="text-sm font-bold">92% Match</span>
        </motion.div>
      </motion.div>

      {/* Verified skill chip */}
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 1.1, duration: 0.6 }}
        className="absolute -left-4 bottom-16"
        style={{ z: 80 }}
      >
        <motion.div {...floatAnim(2, 10)}>
          <AnimatePresence mode="wait">
            <motion.div
              key={event.title}
              initial={{ opacity: 0, y: 14, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -14, scale: 0.95 }}
              transition={{ duration: 0.35 }}
              className="flex items-center gap-2.5 bg-white rounded-xl px-4 py-3 shadow-xl shadow-indigo-950/40 min-w-[200px]"
            >
              <span className="relative flex">
                {event.icon}
                <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-amber-500 animate-ping" />
              </span>
              <div className="text-left">
                <p className="text-xs font-bold text-slate-800">{event.title}</p>
                <p className="text-[10px] text-slate-400">{event.sub}</p>
              </div>
            </motion.div>
          </AnimatePresence>
        </motion.div>
      </motion.div>

      {/* Rating chip */}
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 1.3, duration: 0.6 }}
        className="absolute right-0 bottom-4"
        style={{ z: 60 }}
      >
        <motion.div {...floatAnim(3, 8)} className="flex items-center gap-1.5 bg-slate-900/80 backdrop-blur border border-white/10 rounded-xl px-4 py-2.5 shadow-xl">
          {[0, 1, 2, 3, 4].map((i) => (
            <FaStar key={i} className="text-amber-400" size={11} />
          ))}
          <span className="text-xs font-semibold text-white ml-1">5.0 review</span>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}

export default function Banner() {
  const { user } = useAuth();
  const { role } = useRole();

  // Mouse position drives the spotlight and the 3D tilt of the preview cards
  const mouseX = useMotionValue(50);
  const mouseY = useMotionValue(40);
  const tiltX = useSpring(0, { stiffness: 120, damping: 18 });
  const tiltY = useSpring(0, { stiffness: 120, damping: 18 });
  const spotlight = useMotionTemplate`radial-gradient(600px circle at ${mouseX}% ${mouseY}%, rgba(43,210,185,0.14), transparent 60%)`;
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    mouseX.set(px * 100);
    mouseY.set(py * 100);
    tiltY.set((px - 0.5) * 16);
    tiltX.set(-(py - 0.5) * 12);
  };

  return (
    <div
      onPointerMove={onPointerMove}
      className="relative bg-gradient-to-br from-slate-950 via-indigo-950 to-indigo-900 min-h-screen flex items-center px-4 md:px-10 pt-24 pb-20 overflow-hidden"
    >
      {/* Spotlight that follows the mouse */}
      <motion.div className="absolute inset-0 pointer-events-none" style={{ background: spotlight }} />
      {/* 3D globe: full background on small screens, right half on large screens */}
      <Suspense fallback={null}>
        <HeroGlobe className="hero-globe absolute pointer-events-none inset-0 opacity-30 lg:opacity-100 lg:left-auto lg:w-[60%] lg:right-[-4%]" />
      </Suspense>
      {/* Slowly drifting colour blobs */}
      <motion.div
        className="absolute -top-32 -left-32 w-[480px] h-[480px] rounded-full bg-indigo-600/30 blur-3xl pointer-events-none"
        animate={{ x: [0, 60, 0], y: [0, 40, 0] }}
        transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute -bottom-40 right-0 w-[520px] h-[520px] rounded-full bg-violet-600/25 blur-3xl pointer-events-none"
        animate={{ x: [0, -50, 0], y: [0, -30, 0] }}
        transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute top-1/3 right-1/3 w-72 h-72 rounded-full bg-amber-400/10 blur-3xl pointer-events-none"
        animate={{ scale: [1, 1.2, 1] }}
        transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
      />
      {/* Decorative radial glow */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(19,181,161,0.22)_0%,_transparent_65%)] pointer-events-none" />
      {/* Subtle dot-grid pattern */}
      <div
        className="absolute inset-0 opacity-[0.06] pointer-events-none"
        style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg width='30' height='30' viewBox='0 0 30 30' xmlns='http://www.w3.org/2000/svg'%3E%3Ccircle cx='2' cy='2' r='1.5' fill='%23ffffff'/%3E%3C/svg%3E\")" }}
      />

      {/* Orchestrated entrance — one parent drives all children */}
      <div className="relative w-full max-w-7xl mx-auto grid lg:grid-cols-2 gap-12 items-center">
      <motion.div
        className="relative flex flex-col items-center lg:items-start text-center lg:text-left"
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
          className="text-5xl md:text-6xl xl:text-7xl font-extrabold leading-[1.05] tracking-tight text-white mb-6 max-w-4xl"
        >
          Find the Right{" "}
          <RotatingWord /><span className="-ml-[0.12em]">,</span>
          <br /> Right Now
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
                  <button className="btn-shine bg-amber-400 hover:bg-amber-500 text-slate-900 font-bold py-4 px-8 rounded-xl shadow-lg shadow-amber-400/30 transition-all duration-300 hover:scale-105 cursor-pointer">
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
                  <button className="btn-shine bg-amber-400 hover:bg-amber-500 text-slate-900 font-bold py-4 px-8 rounded-xl shadow-lg shadow-amber-400/30 transition-all duration-300 hover:scale-105 cursor-pointer">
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
              <button className="btn-shine bg-amber-400 hover:bg-amber-500 text-slate-900 font-bold py-4 px-8 rounded-xl shadow-lg shadow-amber-400/30 transition-all duration-300 hover:scale-105 cursor-pointer">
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
          className="mt-14 flex flex-col sm:flex-row gap-8 text-center lg:text-left text-slate-400 text-sm"
        >
          <div><span className="text-white font-bold text-lg">1,200+</span><br />Freelancers</div>
          <div className="hidden sm:block w-px bg-slate-700" />
          <div><span className="text-white font-bold text-lg">320+</span><br />Projects Done</div>
          <div className="hidden sm:block w-px bg-slate-700" />
          <div><span className="text-white font-bold text-lg">99%</span><br />Satisfaction Rate</div>
        </motion.div>
      </motion.div>

      {/* Feature preview in front of the globe, desktop only */}
      <div className="hidden lg:block">
        <div className="scale-[0.86] translate-y-24 -translate-x-10">
          <HeroPreview rotateX={tiltX} rotateY={tiltY} />
        </div>
      </div>
      </div>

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
