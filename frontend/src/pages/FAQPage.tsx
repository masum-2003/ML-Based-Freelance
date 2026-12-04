import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown } from "lucide-react";
import type { FaqSection } from "../types";

const faqData: FaqSection[] = [
  {
    title: "For Clients & Buyers",
    faqs: [
      { question: "What makes Creative Hut different from other freelancing platforms?", answer: "Creative Hut is focused exclusively on showcasing skilled freelancers from Bangladesh. We offer competitive pricing, high-quality work, and a deep talent pool—all while supporting local economic growth." },
      { question: "Can I hire freelancers even if I'm located outside of Bangladesh?", answer: "Absolutely! Creative Hut connects global clients with Bangladeshi freelancers. Whether you're in the USA, UK, or elsewhere, you can easily post jobs and hire." },
      { question: "Is my payment secure?", answer: "Yes. We use an escrow-based system. Payments are only released to freelancers once you're satisfied with the delivery." },
      { question: "How do I communicate with freelancers?", answer: "You can chat directly through our built-in messaging system. Share files, feedback, and even schedule meetings easily." },
      { question: "What if I'm not happy with the work delivered?", answer: "You can request revisions or file a dispute. Our support team will step in to ensure a fair resolution." },
    ],
  },
  {
    title: "For Freelancers",
    faqs: [
      { question: "Who can join as a freelancer on Creative Hut?", answer: "Any Bangladeshi freelancer skilled in development, design, writing, marketing, etc. can join our platform." },
      { question: "How much commission does Creative Hut take?", answer: "We charge a lower commission compared to platforms like Fiverr or Upwork—so you earn more!" },
      { question: "Can I work with clients from other countries?", answer: "Yes! That's what we're built for—connecting local talent to international opportunities." },
      { question: "How do I get paid?", answer: "You can withdraw earnings via bKash, Nagad, Rocket, or direct bank transfer." },
      { question: "Is there a verification process?", answer: "Yes, we verify freelancer profiles to ensure quality and build trust with clients." },
    ],
  },
];

export default function FAQPage() {
  const [openIndex, setOpenIndex] = useState<string | null>(null);

  const toggle = (key: string) => {
    setOpenIndex((prev) => (prev === key ? null : key));
  };

  return (
    <section className="min-h-screen bg-slate-50 py-24 px-4">
      <div className="max-w-3xl mx-auto">
        <motion.h1
          className="text-4xl font-bold text-center text-slate-800 mb-4"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          Frequently Asked Questions
        </motion.h1>
        <p className="text-center text-slate-500 mb-12">Everything you need to know about CreativeHut.</p>

        {faqData.map((section, si) => (
          <div key={si} className="mb-10">
            <h2 className="text-lg font-semibold text-indigo-600 mb-4 uppercase tracking-wider">{section.title}</h2>
            <div className="space-y-3">
              {section.faqs.map((faq, fi) => {
                const key = `${si}-${fi}`;
                const isOpen = openIndex === key;
                return (
                  <div
                    key={fi}
                    className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden"
                  >
                    <button
                      onClick={() => toggle(key)}
                      className="w-full flex items-center justify-between px-5 py-4 text-left font-medium text-slate-700 hover:bg-indigo-50 transition cursor-pointer"
                    >
                      <span>{faq.question}</span>
                      <motion.span
                        animate={{ rotate: isOpen ? 180 : 0 }}
                        transition={{ duration: 0.2 }}
                      >
                        <ChevronDown size={18} className="text-indigo-600" />
                      </motion.span>
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          key="content"
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.25 }}
                        >
                          <p className="px-5 pb-4 text-slate-500 text-sm">{faq.answer}</p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
