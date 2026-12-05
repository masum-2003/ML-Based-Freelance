import { motion } from "framer-motion";
import { FaBullhorn, FaCode, FaFilm, FaMobileAlt, FaPalette, FaPenNib, FaSearch, FaWordpress } from "react-icons/fa";

const CATEGORIES = [
  { icon: <FaCode />, title: "Web Development", text: "React, Node.js, full-stack apps", tone: "from-indigo-500 to-violet-600" },
  { icon: <FaPalette />, title: "Graphic Design", text: "Logos, branding, social posts", tone: "from-amber-400 to-rose-500" },
  { icon: <FaPenNib />, title: "Content Writing", text: "Blogs, copy, product text", tone: "from-emerald-400 to-indigo-500" },
  { icon: <FaBullhorn />, title: "Digital Marketing", text: "Facebook ads, campaigns", tone: "from-violet-500 to-indigo-600" },
  { icon: <FaSearch />, title: "SEO", text: "Rank higher on Google", tone: "from-sky-400 to-indigo-500" },
  { icon: <FaFilm />, title: "Video Editing", text: "Reels, YouTube, ads", tone: "from-rose-500 to-amber-400" },
  { icon: <FaWordpress />, title: "WordPress", text: "Themes, WooCommerce", tone: "from-indigo-600 to-sky-500" },
  { icon: <FaMobileAlt />, title: "Mobile Apps", text: "React Native, Flutter", tone: "from-amber-500 to-violet-600" },
];

/** A ring of category cards spinning in 3D (decorative). Hover pauses it. */
export default function CategoryCarousel3D() {
  const step = 360 / CATEGORIES.length;
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-slate-950 via-indigo-950 to-slate-950 py-24 px-4">
      <div className="absolute inset-0 opacity-[0.06] pointer-events-none" style={{ backgroundImage: "radial-gradient(circle, white 1px, transparent 1px)", backgroundSize: "26px 26px" }} />
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[640px] h-[640px] rounded-full bg-indigo-500/15 blur-3xl pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: 0.6 }}
        className="relative text-center mb-14"
      >
        <span className="section-eyebrow !bg-white/10 !text-indigo-200 !border-white/10">Explore</span>
        <h2 className="text-3xl md:text-4xl font-bold text-white mb-3">Every Skill You Need, In One Place</h2>
        <p className="text-slate-400 max-w-xl mx-auto">Hover the ring to pause it.</p>
      </motion.div>

      <div className="carousel-stage relative mx-auto">
        <div className="carousel-ring">
          {CATEGORIES.map((c, i) => (
            <div key={c.title} className="carousel-card" style={{ ["--angle" as string]: `${i * step}deg` }}>
              <div className="h-full rounded-2xl bg-white/[0.07] backdrop-blur-md border border-white/15 p-5 flex flex-col justify-between shadow-2xl shadow-black/40">
                <span className={`w-12 h-12 rounded-xl bg-gradient-to-br ${c.tone} text-white text-xl flex items-center justify-center shadow-lg`}>
                  {c.icon}
                </span>
                <div>
                  <p className="text-white font-semibold">{c.title}</p>
                  <p className="text-xs text-slate-400 mt-1">{c.text}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
        {/* Reflection on the floor */}
        <div className="absolute left-1/2 -translate-x-1/2 bottom-[-40px] w-[70%] h-16 rounded-[50%] bg-indigo-400/20 blur-2xl" />
      </div>
    </section>
  );
}
