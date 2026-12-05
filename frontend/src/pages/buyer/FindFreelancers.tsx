import { useEffect, useState } from "react";
import ReportUserButton from "../../components/ReportUserButton";
import { motion, AnimatePresence } from "framer-motion";
import { FaSearch, FaTimes } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import apiClient, { getImageUrl } from "../../lib/apiClient";

interface EnrichedGig {
  id: number;
  userId: number;
  freelancer: string;
  gigImage: string;
  role: string;
  skills: string[];
  price: number;
  description: string;
}

interface RawGig {
  id: number;
  user_id: number;
  title: string;
  category: string;
  price?: number;
  description: string;
  image_path: string;
}

interface RawUser {
  id: number;
  name: string;
}

const FindFreelancer = () => {
  const [gigs, setGigs] = useState<EnrichedGig[]>([]);
  const [query, setQuery] = useState("");
  const [selectedGig, setSelectedGig] = useState<EnrichedGig | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const gigsPerPage = 6;
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [gigsRes, usersRes] = await Promise.all([
          apiClient.get<RawGig[]>("/gigs/"),
          apiClient.get<RawUser[]>("/users/"),
        ]);

        const enriched: EnrichedGig[] = gigsRes.data.map((gig) => {
          const user = usersRes.data.find((u) => u.id === gig.user_id);
          return {
            id: gig.id,
            userId: gig.user_id,
            freelancer: user ? user.name : `Freelancer #${gig.user_id}`,
            gigImage: getImageUrl(gig.image_path),
            role: gig.title,
            skills: gig.category.split(","),
            price: gig.price ?? 99,
            description: gig.description,
          };
        });

        setGigs(enriched);
      } catch (error) {
        console.error("Error fetching data:", error);
      }
    };
    fetchData();
  }, []);

  const filteredGigs = gigs.filter(
    (gig) =>
      gig.skills.join(" ").toLowerCase().includes(query.toLowerCase()) ||
      gig.role.toLowerCase().includes(query.toLowerCase())
  );

  const indexOfLast = currentPage * gigsPerPage;
  const indexOfFirst = indexOfLast - gigsPerPage;
  const currentGigs = filteredGigs.slice(indexOfFirst, indexOfLast);
  const totalPages = Math.ceil(filteredGigs.length / gigsPerPage);

  const cardVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: (i: number) => ({
      opacity: 1,
      y: 0,
      transition: { delay: i * 0.08, duration: 0.4 },
    }),
  };

  return (
    <section className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Find Freelancers</h1>
          <p className="text-sm text-slate-400 mt-0.5">{filteredGigs.length} gigs available</p>
        </div>
        <div className="relative w-full sm:w-72">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <FaSearch className="text-slate-300" size={14} />
          </div>
          <input
            type="text"
            placeholder="Search gigs or skills..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full pl-9 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-300 transition"
          />
        </div>
      </div>

      {/* Gig Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {gigs.length === 0 && (
          <div className="lg:col-span-3 sm:col-span-2 text-center py-16">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <FaSearch className="text-slate-400 text-xl" />
            </div>
            <h3 className="text-lg font-semibold text-slate-700 mb-1">No Freelancers Available</h3>
            <p className="text-sm text-slate-500">Check back later for new gigs</p>
          </div>
        )}
        {currentGigs.map((gig, i) => (
          <motion.div
            key={gig.id}
            custom={i}
            variants={cardVariants}
            initial="hidden"
            animate="visible"
            className="group bg-white rounded-xl border border-slate-200 hover:border-slate-300 hover:shadow-md transition-all overflow-hidden flex flex-col cursor-pointer"
            onClick={() => setSelectedGig(gig)}
          >
            <div className="relative overflow-hidden">
              <img
                src={gig.gigImage}
                alt={gig.role}
                className="w-full h-44 object-cover"
              />
              <div className="absolute top-3 right-3 bg-white text-slate-800 font-semibold text-xs px-2.5 py-1 rounded-md shadow-sm">
                ৳{gig.price}
              </div>
            </div>
            <div className="p-5 flex-1 flex flex-col">
              <h3 className="text-base font-semibold text-slate-900 mb-1 group-hover:text-indigo-600 transition-colors">
                {gig.role}
              </h3>
              <p className="text-sm text-slate-500 mb-3">By {gig.freelancer}</p>
              <div className="flex flex-wrap gap-1.5 mb-4 text-xs">
                {gig.skills.slice(0, 3).map((skill, idx) => (
                  <span
                    key={idx}
                    className="bg-slate-100 text-slate-600 px-2.5 py-1 rounded-md font-medium"
                  >
                    {skill.trim()}
                  </span>
                ))}
                {gig.skills.length > 3 && (
                  <span className="bg-indigo-50 text-indigo-500 px-2.5 py-1 rounded-md font-medium">
                    +{gig.skills.length - 3}
                  </span>
                )}
              </div>
              <div className="mt-auto pt-3 border-t border-slate-100">
                <span className="text-xs text-indigo-600 font-medium">View details →</span>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center gap-1.5 pt-4">
          {Array.from({ length: totalPages }, (_, i) => (
            <button
              key={i + 1}
              onClick={() => setCurrentPage(i + 1)}
              className={`w-10 h-10 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                currentPage === i + 1
                  ? "bg-indigo-600 text-white shadow-md shadow-indigo-200"
                  : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
              }`}
            >
              {i + 1}
            </button>
          ))}
        </div>
      )}

      {/* Modal */}
      <AnimatePresence>
        {selectedGig && (
          <motion.div
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedGig(null)}
          >
            <motion.div
              className="bg-white w-full max-w-lg rounded-xl overflow-hidden relative shadow-2xl"
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              transition={{ duration: 0.25 }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Image */}
              <div className="relative">
                <img
                  src={selectedGig.gigImage}
                  className="w-full h-48 object-cover"
                  alt={selectedGig.role}
                />
                <button
                  onClick={() => setSelectedGig(null)}
                  className="absolute top-3 right-3 w-8 h-8 bg-white rounded-full flex items-center justify-center text-slate-500 hover:text-red-500 transition cursor-pointer shadow-sm"
                >
                  <FaTimes size={14} />
                </button>
              </div>

              <div className="p-5 space-y-4">
                <div>
                  <h2 className="text-lg font-semibold text-slate-800">{selectedGig.role}</h2>
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm text-slate-400">By {selectedGig.freelancer}</p>
                    <ReportUserButton reportedUserId={selectedGig.userId} reportedUserName={selectedGig.freelancer} />
                  </div>
                </div>

                <p className="text-sm text-slate-600 leading-relaxed">{selectedGig.description}</p>

                <div>
                  <h4 className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-2">Skills</h4>
                  <div className="flex flex-wrap gap-2">
                    {selectedGig.skills.map((skill, idx) => (
                      <span
                        key={idx}
                        className="bg-indigo-50 text-indigo-600 px-3 py-1 rounded-lg text-sm font-medium"
                      >
                        {skill.trim()}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                  <div>
                    <span className="text-xs text-slate-400">Starting at</span>
                    <span className="text-xl font-semibold text-slate-800 block">৳{selectedGig.price}</span>
                  </div>
                  <button
                    onClick={() => {
                      setSelectedGig(null);
                      navigate(`/buyer/messages?to=${selectedGig.userId}&name=${encodeURIComponent(selectedGig.freelancer)}`);
                    }}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-lg text-sm font-medium cursor-pointer transition"
                  >
                    Contact Freelancer
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};

export default FindFreelancer;
