import { useState, useEffect, useRef } from "react";
import ReportUserButton from "../../components/ReportUserButton";
import { motion, AnimatePresence } from "framer-motion";
import { FaClock, FaMoneyBillWave, FaTimes, FaSearch, FaBriefcase, FaBolt, FaCheck } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import apiClient from "../../lib/apiClient";
import MatchBadge from "../../components/MatchBadge";
import type { RecommendedJob, RecommendedJobsResponse } from "../../types";

interface JobItem {
  id: number;
  title: string;
  description: string | null;
  category: string | null;
  budget_type: string | null;
  budget_min?: number | null;
  budget_max?: number | null;
  deadline: string | null;
  skills: string | null;
  buyer_id: number;
}

const categoryStyles: Record<string, { bg: string; text: string; border: string; dot: string }> = {
  "web development": { bg: "bg-blue-50", text: "text-blue-700", border: "border-blue-100", dot: "bg-blue-500" },
  "graphic design": { bg: "bg-pink-50", text: "text-pink-700", border: "border-pink-100", dot: "bg-pink-500" },
  marketing: { bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-100", dot: "bg-emerald-500" },
  "content writing": { bg: "bg-amber-50", text: "text-amber-700", border: "border-amber-100", dot: "bg-amber-500" },
  design: { bg: "bg-purple-50", text: "text-purple-700", border: "border-purple-100", dot: "bg-purple-500" },
};

const getCatStyle = (cat?: string | null) =>
  categoryStyles[(cat ?? "").toLowerCase()] ?? { bg: "bg-slate-50", text: "text-slate-600", border: "border-slate-100", dot: "bg-slate-400" };

const formatBudget = (job: JobItem) => {
  const fmt = (n: number) => `৳${n.toLocaleString()}`;
  const range =
    job.budget_min && job.budget_max
      ? `${fmt(job.budget_min)}–${fmt(job.budget_max)}`
      : job.budget_max
      ? `Up to ${fmt(job.budget_max)}`
      : job.budget_min
      ? `From ${fmt(job.budget_min)}`
      : null;
  return [range, job.budget_type].filter(Boolean).join(" · ") || "—";
};

const BrowseJobs = () => {
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [selectedJob, setSelectedJob] = useState<JobItem | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [matches, setMatches] = useState<Record<number, RecommendedJob>>({});
  const [suggestedSearches, setSuggestedSearches] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<"match" | "newest">("match");
  const jobsPerPage = 6;
  const modalRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchJobs = async () => {
      try {
        const res = await apiClient.get<JobItem[]>("/jobs/");
        setJobs(res.data);
      } catch (err) {
        console.error("Failed to load jobs:", err);
      }
    };
    const fetchRecommendations = async () => {
      const token = localStorage.getItem("access_token");
      try {
        const res = await apiClient.get<RecommendedJobsResponse>("/recommendations/jobs?limit=50", {
          headers: { Authorization: `Bearer ${token}` },
        });
        setMatches(Object.fromEntries(res.data.recommendations.map((r) => [r.job.id, r])));
        setSuggestedSearches(res.data.suggested_searches);
      } catch (err) {
        console.error("Failed to load recommendations:", err);
      }
    };
    fetchJobs();
    fetchRecommendations();
  }, []);

  const filteredJobs = jobs
    .filter(
      (j) =>
        j.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (j.category ?? "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        (j.skills ?? "").toLowerCase().includes(searchQuery.toLowerCase())
    )
    .sort((a, b) =>
      sortBy === "match" ? (matches[b.id]?.score ?? -1) - (matches[a.id]?.score ?? -1) : b.id - a.id
    );

  const topMatches = Object.values(matches)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
  const selectedMatch = selectedJob ? matches[selectedJob.id] : undefined;

  const indexOfLast = currentPage * jobsPerPage;
  const indexOfFirst = indexOfLast - jobsPerPage;
  const currentJobs = filteredJobs.slice(indexOfFirst, indexOfLast);
  const totalPages = Math.ceil(filteredJobs.length / jobsPerPage);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      // Clicks inside the report form (rendered in a portal) must not close the job modal
      const insideReportForm = (e.target as Element | null)?.closest?.("[data-report-modal]");
      if (selectedJob && modalRef.current && !modalRef.current.contains(e.target as Node) && !insideReportForm) {
        setSelectedJob(null);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [selectedJob]);

  return (
    <section className="max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Browse Jobs</h1>
          <p className="text-sm text-slate-400 mt-0.5">{filteredJobs.length} opportunities available</p>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select
            value={sortBy}
            onChange={(e) => { setSortBy(e.target.value as "match" | "newest"); setCurrentPage(1); }}
            className="py-2.5 px-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 cursor-pointer"
          >
            <option value="match">Best match</option>
            <option value="newest">Newest</option>
          </select>
          <div className="relative w-full sm:w-72">
            <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-300" size={14} />
            <input
              type="text"
              placeholder="Search jobs, skills, categories..."
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
              className="w-full pl-9 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-300 transition"
            />
          </div>
        </div>
      </div>

      {/* Suggested searches */}
      {suggestedSearches.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 -mt-4">
          <span className="text-xs text-slate-400">Suggested for you:</span>
          {suggestedSearches.map((term) => (
            <button
              key={term}
              onClick={() => { setSearchQuery(searchQuery === term ? "" : term); setCurrentPage(1); }}
              className={`text-xs font-medium px-3 py-1 rounded-full border transition cursor-pointer ${
                searchQuery === term
                  ? "bg-indigo-600 text-white border-indigo-600"
                  : "bg-white text-slate-600 border-slate-200 hover:border-indigo-300 hover:text-indigo-600"
              }`}
            >
              {term}
            </button>
          ))}
        </div>
      )}

      {/* Recommended for you */}
      {!searchQuery && topMatches.length > 0 && (
        <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-5">
          <div className="flex items-center gap-2 mb-4">
            <FaBolt className="text-indigo-500" size={13} />
            <h2 className="text-sm font-semibold text-slate-800">Recommended for you</h2>
            <span className="text-xs text-slate-400">Based on your skills, profile and past wins</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {topMatches.map((m) => (
              <button
                key={m.job.id}
                onClick={() => setSelectedJob(m.job as JobItem)}
                className="text-left bg-white rounded-lg border border-slate-200 p-4 hover:border-indigo-300 hover:shadow-sm transition cursor-pointer"
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <span className="font-medium text-sm text-slate-800 leading-snug line-clamp-2">{m.job.title}</span>
                  <MatchBadge percent={m.score} />
                </div>
                <p className="text-xs text-slate-500 line-clamp-2">{m.reasons[0] ?? m.job.category ?? "Relevant to your profile"}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      {filteredJobs.length === 0 ? (
        <div className="text-center py-20">
          <FaBriefcase className="mx-auto text-slate-200 mb-4" size={40} />
          <p className="text-slate-400 font-medium">No jobs found.</p>
          <p className="text-xs text-slate-300 mt-1">Try adjusting your search or check back later.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {currentJobs.map((job, i) => {
            const style = getCatStyle(job.category);
            return (
              <motion.div
                key={job.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                onClick={() => setSelectedJob(job)}
                className="bg-white rounded-xl border border-slate-200 p-5 cursor-pointer hover:border-slate-300 hover:shadow-md transition-all group"
              >
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-start gap-2 min-w-0">
                    <h2 className="font-semibold text-slate-800 group-hover:text-indigo-600 transition-colors leading-snug">{job.title}</h2>
                    {matches[job.id] && <MatchBadge percent={matches[job.id].score} />}
                  </div>
                  <span className={`shrink-0 inline-flex items-center gap-1.5 text-[10px] font-semibold px-2.5 py-1 rounded-full border ${style.bg} ${style.text} ${style.border}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
                    {job.category ?? "General"}
                  </span>
                </div>

                <p className="text-sm text-slate-500 line-clamp-2 mb-3 leading-relaxed">
                  {job.description ?? "No description provided."}
                </p>

                {job.skills && (
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {job.skills.split(",").slice(0, 4).map((skill, idx) => (
                      <span key={idx} className="text-[10px] font-medium bg-slate-50 text-slate-500 px-2 py-0.5 rounded-md border border-slate-100">
                        {skill.trim()}
                      </span>
                    ))}
                    {job.skills.split(",").length > 4 && (
                      <span className="text-[10px] text-slate-400">+{job.skills.split(",").length - 4} more</span>
                    )}
                  </div>
                )}

                <div className="flex items-center gap-4 text-xs text-slate-400 pt-3 border-t border-slate-50">
                  <span className="flex items-center gap-1.5">
                    <FaMoneyBillWave size={11} className="text-emerald-400" /> {formatBudget(job)}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <FaClock size={11} className="text-amber-400" /> {job.deadline ?? "No deadline"}
                  </span>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center gap-1.5 pt-4">
          {Array.from({ length: totalPages }, (_, i) => (
            <button
              key={i + 1}
              onClick={() => setCurrentPage(i + 1)}
              className={`w-9 h-9 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                currentPage === i + 1
                  ? "bg-indigo-600 text-white shadow-lg shadow-indigo-500/20"
                  : "bg-white text-slate-500 border border-slate-200 hover:bg-slate-50"
              }`}
            >
              {i + 1}
            </button>
          ))}
        </div>
      )}

      {/* Modal */}
      <AnimatePresence>
        {selectedJob && (
          <motion.div
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex justify-center items-center px-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              ref={modalRef}
              className="bg-white w-full max-w-2xl rounded-xl overflow-hidden shadow-2xl"
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              transition={{ duration: 0.25 }}
            >
              {/* Modal Header */}
              <div className="bg-slate-900 px-6 py-5 relative">
                <button
                  className="absolute top-4 right-4 text-slate-400 hover:text-white cursor-pointer transition p-1"
                  onClick={() => setSelectedJob(null)}
                >
                  <FaTimes size={16} />
                </button>
                <span className="inline-block text-[10px] font-medium px-2 py-0.5 rounded bg-white/10 text-slate-300 mb-2">
                  {selectedJob.category ?? "General"}
                </span>
                <h2 className="text-lg font-semibold text-white">{selectedJob.title}</h2>
                <div className="flex items-center gap-4 mt-2 text-xs text-slate-400">
                  <span className="flex items-center gap-1.5">
                    <FaMoneyBillWave size={11} /> {formatBudget(selectedJob)}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <FaClock size={11} /> Deadline: {selectedJob.deadline ?? "None"}
                  </span>
                </div>
              </div>

              {/* Modal Body */}
              <div className="p-6 space-y-4">
                {selectedMatch && (
                  <div className="rounded-lg border border-indigo-100 bg-indigo-50/50 p-4">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-sm font-semibold text-slate-700">Why this matches you</h3>
                      <MatchBadge percent={selectedMatch.score} size="md" />
                    </div>
                    {selectedMatch.reasons.length > 0 && (
                      <ul className="space-y-1 mb-2">
                        {selectedMatch.reasons.map((r) => (
                          <li key={r} className="flex items-center gap-2 text-xs text-slate-600">
                            <FaCheck size={9} className="text-emerald-500 shrink-0" /> {r}
                          </li>
                        ))}
                      </ul>
                    )}
                    {selectedMatch.missing_skills.length > 0 && (
                      <p className="text-xs text-slate-500">
                        Skills to highlight or learn: <span className="font-medium">{selectedMatch.missing_skills.join(", ")}</span>
                      </p>
                    )}
                  </div>
                )}

                <div>
                  <h3 className="text-sm font-semibold text-slate-700 mb-1.5">Description</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{selectedJob.description ?? "No description."}</p>
                </div>

                {selectedJob.skills && (
                  <div>
                    <h3 className="text-sm font-semibold text-slate-700 mb-2">Required Skills</h3>
                    <div className="flex flex-wrap gap-2">
                      {selectedJob.skills.split(",").map((s, i) => {
                        const isMissing = selectedMatch?.missing_skills.some((m) => m.toLowerCase() === s.trim().toLowerCase());
                        return (
                          <span
                            key={i}
                            className={`text-xs px-3 py-1.5 rounded-lg font-medium border ${
                              selectedMatch && !isMissing
                                ? "bg-emerald-50 text-emerald-700 border-emerald-100"
                                : "bg-indigo-50 text-indigo-700 border-indigo-100"
                            }`}
                          >
                            {s.trim()}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}

                <button
                  onClick={() => {
                    setSelectedJob(null);
                    navigate("/freelancer/proposal-submission", { state: { jobId: selectedJob.id, jobTitle: selectedJob.title } });
                  }}
                  className="w-full bg-slate-900 hover:bg-slate-800 text-white py-3 rounded-lg text-sm font-medium cursor-pointer transition"
                >
                  Apply to this Job
                </button>
                <div className="flex items-center justify-center gap-2 text-[11px] text-slate-400">
                  Something wrong with this job?
                  <ReportUserButton reportedUserId={selectedJob.buyer_id} reportedUserName="this buyer" jobId={selectedJob.id} />
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};

export default BrowseJobs;
