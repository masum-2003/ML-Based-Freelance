import { motion } from "framer-motion";
import Tilt from "./Tilt";
import { FaLock, FaUsers, FaStar, FaBolt } from "react-icons/fa";
import type { ReactNode } from "react";

interface Benefit {
  id: number;
  icon: ReactNode;
  title: string;
  description: string;
  iconBg: string;
}

const benefits: Benefit[] = [
  {
    id: 1,
    icon: <FaLock className="text-xl" />,
    title: "Secure & Transparent",
    description: "End-to-end encryption, safe transactions, and clear terms for both parties.",
    iconBg: "bg-indigo-50 text-indigo-600",
  },
  {
    id: 2,
    icon: <FaUsers className="text-xl" />,
    title: "Trusted Community",
    description: "Verified users, authentic reviews, and supportive interactions at every step.",
    iconBg: "bg-blue-50 text-blue-600",
  },
  {
    id: 3,
    icon: <FaStar className="text-xl" />,
    title: "Top-Tier Talents",
    description: "We showcase only quality-driven freelancers with real skills and experience.",
    iconBg: "bg-amber-50 text-amber-600",
  },
  {
    id: 4,
    icon: <FaBolt className="text-xl" />,
    title: "Fast & Efficient",
    description: "Quick hiring, faster delivery, and smooth collaboration from day one.",
    iconBg: "bg-emerald-50 text-emerald-600",
  },
];

const fadeIn = {
  hidden: { opacity: 0, y: 30, rotateY: 70 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    rotateY: 0,
    transition: { delay: i * 0.12, duration: 0.5, ease: [0.22, 1, 0.36, 1] },
  }),
};

const WhyChooseUs = () => {
  return (
    <section className="py-20 px-4 md:px-10 bg-slate-50">
      <div className="max-w-6xl mx-auto mb-12">
        <div className="text-center"><span className="section-eyebrow">Why us</span></div>
        <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-3 text-center">Why Choose CreativeHut?</h2>
        <p className="text-slate-500 max-w-xl mx-auto text-center">
          More than a freelancing platform — your partner in progress.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 max-w-6xl mx-auto">
        {benefits.map((item, i) => (
          <motion.div
            key={item.id}
            custom={i}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.15 }}
            variants={fadeIn}
            style={{ transformPerspective: 900 }}
          >
          <Tilt className="group bg-white rounded-2xl border border-slate-200 p-6 text-left overflow-hidden">
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-indigo-500 via-violet-500 to-amber-400 opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className={`w-12 h-12 mb-4 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110 group-hover:-rotate-6 ${item.iconBg}`}>
              {item.icon}
            </div>
            <h3 className="text-sm font-semibold text-slate-800 mb-1.5">{item.title}</h3>
            <p className="text-sm text-slate-500 leading-relaxed">{item.description}</p>
          </Tilt>
          </motion.div>
        ))}
      </div>
    </section>
  );
};

export default WhyChooseUs;
