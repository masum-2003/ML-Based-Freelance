import { motion } from "framer-motion";
import type { ReactNode } from "react";

interface SectionProps {
  title: string;
  children: ReactNode;
}

const Section = ({ title, children }: SectionProps) => (
  <motion.div
    initial={{ opacity: 0, y: 30 }}
    whileInView={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.4 }}
    viewport={{ once: true }}
    className="mb-8"
  >
    <h3 className="text-xl font-semibold text-indigo-600 mb-2">{title}</h3>
    <div className="text-gray-700 space-y-2">{children}</div>
  </motion.div>
);

export default function PrivacyPolicy() {
  return (
    <section className="bg-slate-50 min-h-screen py-24 px-4">
      <div className="max-w-4xl mx-auto">
        <motion.h1
          className="text-4xl font-bold text-center text-indigo-600 mb-10"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
        >
          Privacy Policy
        </motion.h1>

        <Section title="1. Information We Collect">
          <div>
            <strong className="text-indigo-600">a. Personal Information</strong>
            <ul className="list-disc pl-5">
              <li>Name, email address, phone number</li>
              <li>Address, country, and national ID (for verification)</li>
              <li>Payment details (e.g., bank account, mobile wallet)</li>
              <li>Profile information (bio, skills, portfolio)</li>
            </ul>
          </div>
          <div>
            <strong className="text-indigo-600">b. Usage Information</strong>
            <ul className="list-disc pl-5">
              <li>IP address, device info, browser type</li>
              <li>Pages visited, time spent, and user interactions</li>
            </ul>
          </div>
          <div>
            <strong className="text-indigo-600">c. Communication Data</strong>
            <ul className="list-disc pl-5">
              <li>Messages between users</li>
              <li>Support requests and emails</li>
            </ul>
          </div>
        </Section>

        <Section title="2. How We Use Your Information">
          <ul className="list-disc pl-5">
            <li>Create and manage user accounts</li>
            <li>Match freelancers with relevant jobs</li>
            <li>Process payments securely</li>
            <li>Improve our services and user experience</li>
            <li>Send updates, notifications, and service-related information</li>
          </ul>
        </Section>

        <Section title="3. Data Sharing">
          <p>
            We do not sell your personal data. We may share your data with trusted
            third-party service providers necessary to operate the platform (e.g.,
            payment processors, hosting services). All third parties are contractually
            obligated to keep your information secure.
          </p>
        </Section>

        <Section title="4. Data Security">
          <p>
            We implement industry-standard security measures including encryption,
            secure servers, and regular audits to protect your personal information.
            However, no system is 100% secure, and we encourage users to use strong
            passwords.
          </p>
        </Section>

        <Section title="5. Your Rights">
          <ul className="list-disc pl-5">
            <li>Access, update, or delete your personal data</li>
            <li>Opt out of marketing communications</li>
            <li>Request data portability</li>
            <li>File a complaint with relevant data protection authorities</li>
          </ul>
        </Section>

        <Section title="6. Contact">
          <p>
            For privacy-related inquiries, contact us at{" "}
            <a href="mailto:privacy@creativehut.com" className="text-indigo-600 underline">
              privacy@creativehut.com
            </a>
            .
          </p>
        </Section>
      </div>
    </section>
  );
}
