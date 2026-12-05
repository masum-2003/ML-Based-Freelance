import { useEffect, useState } from "react";
import Tilt from "./Tilt";
import { motion } from "framer-motion";
import apiClient, { getImageUrl } from "../lib/apiClient";

interface EnrichedFreelancer {
  id: number;
  name: string;
  role: string;
  gigImage: string;
}

interface RawGig {
  id: number;
  user_id: number;
  title: string;
  category: string;
  image_path: string;
}

interface RawUser {
  id: number;
  name: string;
}

const cardVariants = {
  hidden: { opacity: 0, y: 40, scale: 0.9, rotateX: 25 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    scale: 1,
    rotateX: 0,
    transition: { delay: i * 0.1, duration: 0.5, ease: [0.22, 1, 0.36, 1] },
  }),
};

const FeaturedFreelancers = () => {
  const [freelancers, setFreelancers] = useState<EnrichedFreelancer[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [gigsRes, usersRes] = await Promise.all([
          apiClient.get<RawGig[]>("/gigs/"),
          apiClient.get<RawUser[]>("/users/"),
        ]);

        const enriched: EnrichedFreelancer[] = gigsRes.data.slice(0, 6).map((gig) => {
          const user = usersRes.data.find((u) => u.id === gig.user_id);
          return {
            id: gig.id,
            name: user ? user.name : `Freelancer #${gig.user_id}`,
            role: gig.title,
            gigImage: getImageUrl(gig.image_path),
          };
        });

        setFreelancers(enriched);
      } catch (err) {
        console.error("Error fetching featured freelancers:", err);
      }
    };
    fetchData();
  }, []);

  return (
    <section className="bg-slate-50">
      <div className="max-w-7xl mx-auto py-24 px-4 md:px-12">
        <div className="max-w-7xl mx-auto mb-10">
          <span className="section-eyebrow">Top talent</span>
          <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-2">Featured Freelancers</h2>
          <p className="text-slate-500 max-w-lg">
            Handpicked professionals with top-tier gigs to supercharge your project.
          </p>
        </div>

        {freelancers.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-2xl">👥</span>
            </div>
            <p className="text-slate-500">No freelancers available yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {freelancers.map((freelancer, i) => (
              <motion.div
                key={freelancer.id}
                custom={i}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.1 }}
                variants={cardVariants}
                style={{ transformPerspective: 1000 }}
              >
              <Tilt max={7} className="group bg-white rounded-2xl border border-slate-200 overflow-hidden">
                <div className="relative overflow-hidden">
                  <img
                    src={freelancer.gigImage}
                    alt={freelancer.name}
                    className="w-full h-48 object-cover transition-transform duration-500 group-hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-900/50 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                </div>
                <div className="p-5">
                  <h3 className="text-sm font-semibold text-slate-900">{freelancer.name}</h3>
                  <p className="text-sm text-indigo-500 font-medium mt-0.5">{freelancer.role}</p>
                  <div className="mt-4 pt-3 border-t border-slate-100">
                    <span className="text-xs font-medium text-slate-400 group-hover:text-indigo-500 transition-colors">View profile <span className="inline-block transition-transform group-hover:translate-x-1">→</span></span>
                  </div>
                </div>
              </Tilt>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default FeaturedFreelancers;
