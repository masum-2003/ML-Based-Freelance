import { motion } from "framer-motion";
import { FaCheckCircle } from "react-icons/fa";
import type { ReactNode } from "react";

interface SectionBoxProps {
  icon: ReactNode;
  title: string;
  children: ReactNode;
}

const SectionBox = ({ icon, title, children }: SectionBoxProps) => (
  <motion.div
    initial={{ opacity: 0, y: 30 }}
    whileInView={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.4 }}
    viewport={{ once: true }}
    className="bg-white rounded-2xl shadow-sm p-6 border border-slate-100"
  >
    <h3 className="text-xl font-semibold text-indigo-600 mb-3 flex items-center gap-2">
      {icon} {title}
    </h3>
    <div className="text-slate-600 leading-relaxed">{children}</div>
  </motion.div>
);

export default function AboutUs() {
  return (
    <div>
      {/* Dark hero section */}
      <section className="bg-gradient-to-br from-slate-900 via-indigo-950 to-indigo-900 py-24 px-4 text-center">
        <motion.h1
          className="text-4xl md:text-5xl font-extrabold text-white mb-4"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
        >
          About <span className="text-amber-400">CreativeHut</span>
        </motion.h1>
        <motion.p
          className="text-indigo-200 text-lg max-w-2xl mx-auto"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          Empowering Bangladesh, Connecting the World. We’re not just another
          freelancing platform—we’re a movement to uplift local talent globally.
        </motion.p>
      </section>

      {/* Cards section */}
      <section className="bg-slate-50 py-16 px-4">
        <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8">
          <SectionBox icon={<FaCheckCircle />} title="Our Vision">
            To create the most trusted freelancing platform where Bangladeshi
            freelancers thrive and international clients find reliable talent
            with ease.
          </SectionBox>

          <SectionBox icon={<FaCheckCircle />} title="Our Mission">
            <ul className="space-y-1">
              <li className="flex items-start gap-2"><FaCheckCircle className="text-indigo-400 mt-0.5 shrink-0" /><span>Platform for Bangladeshi freelancers</span></li>
              <li className="flex items-start gap-2"><FaCheckCircle className="text-indigo-400 mt-0.5 shrink-0" /><span>Connect with clients globally</span></li>
              <li className="flex items-start gap-2"><FaCheckCircle className="text-indigo-400 mt-0.5 shrink-0" /><span>Fair commission &amp; transparent policies</span></li>
              <li className="flex items-start gap-2"><FaCheckCircle className="text-indigo-400 mt-0.5 shrink-0" /><span>Support local payment methods</span></li>
              <li className="flex items-start gap-2"><FaCheckCircle className="text-indigo-400 mt-0.5 shrink-0" /><span>Offer training and community support</span></li>
            </ul>
          </SectionBox>

          <SectionBox icon={<FaCheckCircle />} title="What Makes Us Unique">
            <ul className="space-y-1">
              <li className="flex items-start gap-2"><FaCheckCircle className="text-indigo-400 mt-0.5 shrink-0" /><span>100% Bangladeshi workforce</span></li>
              <li className="flex items-start gap-2"><FaCheckCircle className="text-indigo-400 mt-0.5 shrink-0" /><span>Global client base</span></li>
              <li className="flex items-start gap-2"><FaCheckCircle className="text-indigo-400 mt-0.5 shrink-0" /><span>Low commissions</span></li>
              <li className="flex items-start gap-2"><FaCheckCircle className="text-indigo-400 mt-0.5 shrink-0" /><span>Easy withdrawals via bKash, Nagad, Bank</span></li>
              <li className="flex items-start gap-2"><FaCheckCircle className="text-indigo-400 mt-0.5 shrink-0" /><span>Escrow security &amp; transparency</span></li>
              <li className="flex items-start gap-2"><FaCheckCircle className="text-indigo-400 mt-0.5 shrink-0" /><span>Community &amp; mentorship support</span></li>
            </ul>
          </SectionBox>

          <SectionBox icon={<FaCheckCircle />} title="Our Services">
            <ul className="space-y-1">
              <li className="flex items-start gap-2"><FaCheckCircle className="text-indigo-400 mt-0.5 shrink-0" /><span>Web Development &amp; Software Engineering</span></li>
              <li className="flex items-start gap-2"><FaCheckCircle className="text-indigo-400 mt-0.5 shrink-0" /><span>Graphic Design &amp; Branding</span></li>
              <li className="flex items-start gap-2"><FaCheckCircle className="text-indigo-400 mt-0.5 shrink-0" /><span>Digital Marketing &amp; SEO</span></li>
              <li className="flex items-start gap-2"><FaCheckCircle className="text-indigo-400 mt-0.5 shrink-0" /><span>Content Writing &amp; Copywriting</span></li>
              <li className="flex items-start gap-2"><FaCheckCircle className="text-indigo-400 mt-0.5 shrink-0" /><span>Video &amp; Animation</span></li>
              <li className="flex items-start gap-2"><FaCheckCircle className="text-indigo-400 mt-0.5 shrink-0" /><span>Mobile App Development</span></li>
            </ul>
          </SectionBox>
        </div>
      </section>
    </div>
  );
}
