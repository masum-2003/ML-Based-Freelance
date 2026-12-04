import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import CountUp from "react-countup";
import { useInView } from "react-intersection-observer";
import apiClient from "../lib/apiClient";

interface Stat {
  id: number;
  value: number;
  label: string;
  suffix?: string;
}

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.12, duration: 0.5, ease: [0.22, 1, 0.36, 1] },
  }),
};

const StatsCounter = () => {
  const { ref, inView } = useInView({ triggerOnce: true });
  const [stats, setStats] = useState<Stat[]>([
    { id: 1, value: 0, label: "Freelancers Registered" },
    { id: 2, value: 0, label: "Projects Posted" },
    { id: 3, value: 0, label: "Active Employers" },
    { id: 4, value: 0, label: "Gigs Published" },
  ]);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [usersRes, jobsRes, gigsRes] = await Promise.all([
          apiClient.get<Array<{ role: string }>>("/users/"),
          apiClient.get<Array<{ id: number }>>("/jobs/"),
          apiClient.get<Array<{ id: number }>>("/gigs/"),
        ]);

        const freelancerCount = usersRes.data.filter((u) => u.role === "freelancer").length;
        const buyerCount = usersRes.data.filter((u) => u.role === "buyer").length;

        setStats([
          { id: 1, value: freelancerCount, label: "Freelancers Registered" },
          { id: 2, value: jobsRes.data.length, label: "Projects Posted" },
          { id: 3, value: buyerCount, label: "Active Employers" },
          { id: 4, value: gigsRes.data.length, label: "Gigs Published" },
        ]);
      } catch (err) {
        console.error("Failed to load stats:", err);
      }
    };
    fetchStats();
  }, []);

  return (
    <section
      className="bg-gradient-to-br from-slate-900 via-indigo-950 to-indigo-900 py-24 px-4 md:px-10 relative overflow-hidden"
      ref={ref}
    >
      {/* Decorative glow */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_right,_rgba(99,102,241,0.15)_0%,_transparent_60%)] pointer-events-none" />

      <div className="max-w-6xl mx-auto text-center relative">
        <span className="section-eyebrow !bg-white/10 !text-indigo-200 !border-white/10">Live numbers</span>
        <h2 className="text-3xl md:text-4xl font-bold text-white mb-3">Our Growing Impact</h2>
        <p className="text-slate-400 mb-14 max-w-xl mx-auto">
          A growing community of professionals, clients, and dreamers.
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
          {stats.map((stat, i) => (
            <motion.div
              key={stat.id}
              custom={i}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.15 }}
              variants={fadeUp}
              className="bg-white/[0.06] border border-white/[0.08] rounded-2xl p-6 text-center backdrop-blur-sm transition-all duration-300 hover:bg-white/[0.1] hover:-translate-y-1 hover:border-amber-400/30"
            >
              <div className="text-4xl md:text-5xl font-extrabold bg-gradient-to-b from-amber-300 to-orange-400 bg-clip-text text-transparent mb-2">
                {inView && (
                  <CountUp
                    start={0}
                    end={stat.value}
                    duration={2.5}
                    suffix={stat.suffix ?? ""}
                  />
                )}
              </div>
              <p className="text-slate-300 text-sm font-medium">{stat.label}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default StatsCounter;
