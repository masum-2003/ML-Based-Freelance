import { motion } from "framer-motion";
import Tilt from "./Tilt";
import { FaUserPlus, FaSearch, FaHandshake, FaRocket } from "react-icons/fa";
import type { ReactNode } from "react";

interface Step {
  id: number;
  title: string;
  icon: ReactNode;
  description: string;
  lightBg: string;
}

const steps: Step[] = [
  {
    id: 1,
    title: "Create Your Account",
    icon: <FaUserPlus className="text-xl" />,
    description: "Sign up in minutes and set up your profile with your skills or hiring needs.",
    lightBg: "bg-indigo-50 text-indigo-600",
  },
  {
    id: 2,
    title: "Explore Talent & Projects",
    icon: <FaSearch className="text-xl" />,
    description: "Browse through top talents or exciting tasks based on your goal.",
    lightBg: "bg-blue-50 text-blue-600",
  },
  {
    id: 3,
    title: "Connect & Collaborate",
    icon: <FaHandshake className="text-xl" />,
    description: "Communicate easily, set terms, and begin working together with confidence.",
    lightBg: "bg-amber-50 text-amber-600",
  },
  {
    id: 4,
    title: "Get Paid or Receive Results",
    icon: <FaRocket className="text-xl" />,
    description: "Secure payment and verified results ensure satisfaction for both sides.",
    lightBg: "bg-emerald-50 text-emerald-600",
  },
];

const itemVariants = {
  hidden: { opacity: 0, y: 40, rotateX: -65 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    rotateX: 0,
    transition: { delay: i * 0.12, duration: 0.5, ease: [0.22, 1, 0.36, 1] },
  }),
};

const HowItWorks = () => {
  return (
    <section className="bg-white py-20 px-4 md:px-10">
      <div className="max-w-6xl mx-auto text-center mb-12">
        <span className="section-eyebrow">Simple process</span>
        <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-3">How It Works</h2>
        <p className="text-slate-500 max-w-xl mx-auto">
          Whether you're a freelancer or a client — CreativeHut makes it simple.
        </p>
      </div>

      <div className="relative grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 max-w-6xl mx-auto">
        {/* Dashed line joining the steps (desktop) */}
        <div className="hidden lg:block absolute top-12 left-[12%] right-[12%] border-t-2 border-dashed border-indigo-100" />
        {steps.map((step, i) => (
          <motion.div
            key={step.id}
            custom={i}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.15 }}
            variants={itemVariants}
            style={{ transformPerspective: 900, transformOrigin: "bottom center" }}
          >
          <Tilt className="relative bg-white rounded-2xl border border-slate-200 p-6 text-center">
            <span className="absolute top-4 right-4 text-[11px] font-bold text-white bg-gradient-to-br from-indigo-500 to-violet-500 w-6 h-6 rounded-full flex items-center justify-center shadow-md shadow-indigo-500/30">{step.id}</span>
            <div className={`w-14 h-14 mx-auto mb-4 rounded-2xl flex items-center justify-center ring-8 ring-white ${step.lightBg}`}>
              {step.icon}
            </div>
            <h3 className="text-sm font-semibold text-slate-800 mb-1.5">{step.title}</h3>
            <p className="text-sm text-slate-500 leading-relaxed">{step.description}</p>
          </Tilt>
          </motion.div>
        ))}
      </div>
    </section>
  );
};

export default HowItWorks;
