import { motion } from "framer-motion";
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
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.12, duration: 0.5, ease: [0.22, 1, 0.36, 1] },
  }),
};

const HowItWorks = () => {
  return (
    <section className="bg-white py-20 px-4 md:px-10">
      <div className="max-w-6xl mx-auto text-center mb-12">
        <h2 className="text-3xl font-bold text-slate-900 mb-3">How It Works</h2>
        <p className="text-slate-500 max-w-xl mx-auto">
          Whether you're a freelancer or a client — CreativeHut makes it simple.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 max-w-6xl mx-auto">
        {steps.map((step, i) => (
          <motion.div
            key={step.id}
            custom={i}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.15 }}
            variants={itemVariants}
            className="relative bg-white rounded-xl border border-slate-200 hover:border-slate-300 hover:shadow-md p-6 text-center transition-all"
          >
            <span className="text-[11px] font-semibold text-slate-300 absolute top-4 right-4">{String(step.id).padStart(2, '0')}</span>
            <div className={`w-12 h-12 mx-auto mb-4 rounded-xl flex items-center justify-center ${step.lightBg}`}>
              {step.icon}
            </div>
            <h3 className="text-sm font-semibold text-slate-800 mb-1.5">{step.title}</h3>
            <p className="text-sm text-slate-500 leading-relaxed">{step.description}</p>
          </motion.div>
        ))}
      </div>
    </section>
  );
};

export default HowItWorks;
