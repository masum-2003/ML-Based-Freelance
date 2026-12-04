import { motion } from "framer-motion";
import { FaBolt, FaCheckCircle, FaGavel, FaWallet } from "react-icons/fa";

const highlights = [
  { icon: <FaGavel size={13} />, text: "Post a project and receive bids from freelancers" },
  { icon: <FaBolt size={13} />, text: "Smart \"% Match\" ranking finds the best proposal" },
  { icon: <FaCheckCircle size={13} />, text: "Skills verified through short tests" },
  { icon: <FaWallet size={13} />, text: "Secure wallet payments" },
];

/** Decorative feature list for the left panel of the sign-in / sign-up pages. */
export default function AuthHighlights() {
  return (
    <ul className="mt-10 space-y-3 text-left max-w-xs mx-auto">
      {highlights.map((h, i) => (
        <motion.li
          key={h.text}
          initial={{ opacity: 0, x: -16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3 + i * 0.12, duration: 0.5 }}
          className="flex items-center gap-3 bg-white/10 backdrop-blur-sm border border-white/10 rounded-xl px-4 py-3"
        >
          <span className="w-7 h-7 shrink-0 rounded-lg bg-white/15 flex items-center justify-center text-amber-300">{h.icon}</span>
          <span className="text-sm text-indigo-50">{h.text}</span>
        </motion.li>
      ))}
    </ul>
  );
}
