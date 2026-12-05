import { useEffect, useState } from "react";
import ReportUserButton from "../../components/ReportUserButton";
import { celebrate } from "../../lib/confetti";
import { motion, AnimatePresence } from "framer-motion";
import { isAxiosError } from "axios";
import { useNavigate } from "react-router-dom";
import ProjectDetailsModal from "./ProjectDetailsModal";
import apiClient from "../../lib/apiClient";
import { FaTimes, FaCheck, FaStar, FaTrophy, FaExclamationTriangle, FaUserFriends } from "react-icons/fa";
import Swal from "sweetalert2";
import MatchBadge from "../../components/MatchBadge";
import { matchTone } from "../../lib/matchTone";
import type { Proposal, RankedProposal, RankedProposalsResponse, RecommendedFreelancer } from "../../types";

interface ProjectItem {
  id: number;
  title: string;
  category: string;
  status: string;
  deadline: string;
  freelancer: string | null;
  proposalCount?: number;
}

const statuses = ["All", "In Progress", "Completed", "Pending"];

const MyProjects = () => {
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [selectedStatus, setSelectedStatus] = useState("All");
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [isModalOpen, setModalOpen] = useState(false);
  const [proposals, setProposals] = useState<RankedProposal[]>([]);
  const [modelInfo, setModelInfo] = useState<RankedProposalsResponse["model_info"] | null>(null);
  const [proposalJobId, setProposalJobId] = useState<number | null>(null);
  const [expandedProposal, setExpandedProposal] = useState<number | null>(null);
  const [talentJob, setTalentJob] = useState<ProjectItem | null>(null);
  const [talent, setTalent] = useState<RecommendedFreelancer[]>([]);
  const [talentLoading, setTalentLoading] = useState(false);
  const navigate = useNavigate();
  const authHeaders = { headers: { Authorization: `Bearer ${localStorage.getItem("access_token")}` } };

  useEffect(() => {
    const fetchProjects = async () => {
      const buyerId = localStorage.getItem("pg_user_id");
      if (!buyerId) return;
      try {
        const res = await apiClient.get<Array<{ id: number; title: string; category?: string; deadline?: string }>>(
          `/jobs/buyer/${buyerId}`
        );

        // Fetch proposal counts for all jobs
        const mapped: ProjectItem[] = await Promise.all(
          res.data.map(async (job) => {
            let proposalCount = 0;
            try {
              const pRes = await apiClient.get<Proposal[]>(`/proposals/job/${job.id}`);
              proposalCount = pRes.data.length;
            } catch {
              // ignore
            }
            return {
              id: job.id,
              title: job.title,
              category: job.category ?? "General",
              status: "Pending",
              deadline: job.deadline ?? "—",
              freelancer: null,
              proposalCount,
            };
          })
        );
        setProjects(mapped);
      } catch (err) {
        console.error("Failed to load projects:", err);
      }
    };
    fetchProjects();
  }, []);

  const filteredProjects =
    selectedStatus === "All" ? projects : projects.filter((p) => p.status === selectedStatus);

  const handleProjectUpdate = async (updatedProject: { id?: number; title: string; category: string; deadline: string; status: string; freelancer: string | null }) => {
    if (updatedProject.id === undefined) return;
    try {
      await apiClient.put(`/jobs/${updatedProject.id}`, {
        title: updatedProject.title,
        category: updatedProject.category,
        deadline: updatedProject.deadline,
      });

      setProjects((prev) =>
        prev.map((proj) => (proj.id === updatedProject.id ? { ...proj, ...updatedProject, id: proj.id } : proj))
      );
    } catch (err) {
      const message =
        isAxiosError(err) && err.response?.data?.detail
          ? err.response.data.detail
          : "Failed to update project. Please try again.";
      Swal.fire({ icon: "error", title: "Update Failed", text: message });
    }
  };

  const viewProposals = async (jobId: number) => {
    try {
      const res = await apiClient.get<RankedProposalsResponse>(`/proposals/job/${jobId}/ranked`, authHeaders);
      setProposals(res.data.proposals);
      setModelInfo(res.data.model_info);
      setProposalJobId(jobId);
    } catch (err) {
      console.error("Failed to load proposals:", err);
      const message =
        isAxiosError(err) && err.response?.data?.detail ? err.response.data.detail : "Could not load proposals. Please try again.";
      Swal.fire({ icon: "error", title: "Proposals Unavailable", text: message });
    }
  };

  const findTalent = async (project: ProjectItem) => {
    setTalentJob(project);
    setTalent([]);
    setTalentLoading(true);
    try {
      const res = await apiClient.get<RecommendedFreelancer[]>(`/recommendations/freelancers/job/${project.id}`, authHeaders);
      setTalent(res.data);
    } catch (err) {
      console.error("Failed to load freelancer recommendations:", err);
    } finally {
      setTalentLoading(false);
    }
  };

  const rateFreelancer = async (proposal: RankedProposal, rating: number) => {
    const { isConfirmed, value: comment } = await Swal.fire({
      title: `Rate ${proposal.freelancer_name ?? "this freelancer"} ${"★".repeat(rating)}`,
      input: "textarea",
      inputPlaceholder: "Share a few words about working together (optional)",
      showCancelButton: true,
      confirmButtonText: "Submit Review",
      confirmButtonColor: "#0c9284",
    });
    if (!isConfirmed) return;
    try {
      await apiClient.post("/reviews/", { proposal_id: proposal.id, rating, comment: comment || null }, authHeaders);
      setProposals((prev) => prev.map((p) => (p.id === proposal.id ? { ...p, review_rating: rating } : p)));
      Swal.fire({ icon: "success", title: "Thanks for your review!", timer: 1500, showConfirmButton: false });
    } catch (err) {
      const message =
        isAxiosError(err) && err.response?.data?.detail ? err.response.data.detail : "Could not submit your review. Please try again.";
      Swal.fire({ icon: "error", title: "Review Failed", text: message });
    }
  };

  const handleProposalAction = async (proposalId: number, action: "accepted" | "rejected") => {
    try {
      await apiClient.put(`/proposals/${proposalId}/status?status_value=${action}`, {}, authHeaders);
      setProposals((prev) => prev.map((p) => (p.id === proposalId ? { ...p, status: action } : p)));
      if (action === "accepted") celebrate();
      Swal.fire({ icon: "success", title: action === "accepted" ? "Proposal Accepted" : "Proposal Rejected", timer: 1500, showConfirmButton: false });
    } catch (err) {
      const message =
        isAxiosError(err) && err.response?.data?.detail
          ? err.response.data.detail
          : "Could not update proposal status. Please try again.";
      Swal.fire({ icon: "error", title: "Action Failed", text: message });
    }
  };

  return (
    <motion.div
      className="p-6 bg-white rounded-xl shadow-md"
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
    >
      <h2 className="text-2xl font-bold text-indigo-600 mb-6">My Projects</h2>

      {/* Status Filter */}
      <div className="mb-6 flex flex-wrap gap-3">
        {statuses.map((status) => (
          <button
            key={status}
            onClick={() => setSelectedStatus(status)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition cursor-pointer ${
              selectedStatus === status
                ? "bg-indigo-600 text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            {status}
          </button>
        ))}
      </div>

      {/* Projects Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left border rounded-lg overflow-hidden">
          <thead className="bg-gray-100 text-gray-600 uppercase">
            <tr>
              <th className="px-4 py-3">Title</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Deadline</th>
              <th className="px-4 py-3">Proposals</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {filteredProjects.length ? (
              filteredProjects.map((proj) => (
                <tr
                  key={proj.id}
                  className="hover:bg-blue-50 transition"
                >
                  <td className="px-4 py-3 font-medium">{proj.title}</td>
                  <td className="px-4 py-3">{proj.category}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        proj.status === "Completed"
                          ? "bg-green-100 text-green-700"
                          : proj.status === "In Progress"
                          ? "bg-yellow-100 text-yellow-700"
                          : "bg-gray-200 text-gray-600"
                      }`}
                    >
                      {proj.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">{proj.deadline}</td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => viewProposals(proj.id)}
                      className="text-indigo-600 hover:underline cursor-pointer font-medium"
                    >
                      {proj.proposalCount ?? 0} proposals
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => { setSelectedProject(proj); setModalOpen(true); }}
                        className="text-sm text-indigo-600 hover:underline cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => findTalent(proj)}
                        className="text-sm text-emerald-600 hover:underline cursor-pointer flex items-center gap-1"
                      >
                        <FaUserFriends size={12} /> Find talent
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} className="text-center text-gray-500 py-6">
                  No projects found for this status.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Proposals Drawer — ranked by predicted success probability */}
      <AnimatePresence>
        {proposalJobId !== null && (
          <motion.div
            className="fixed inset-0 bg-black/40 z-50 flex justify-center items-center px-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="bg-white w-full max-w-3xl rounded-xl p-6 relative shadow-lg max-h-[85vh] overflow-y-auto"
              initial={{ y: 100 }}
              animate={{ y: 0 }}
              exit={{ y: 100 }}
            >
              <button
                className="absolute top-4 right-4 text-gray-500 hover:text-red-500 cursor-pointer"
                onClick={() => { setProposalJobId(null); setExpandedProposal(null); }}
              >
                <FaTimes />
              </button>
              <h3 className="text-xl font-bold text-indigo-600">Proposals</h3>
              <p className="text-xs text-slate-400 mb-4">
                Ranked by predicted success: skills, past ratings, budget fit, delivery time and more.
              </p>
              {proposals.length === 0 ? (
                <p className="text-gray-500 text-center py-4">No proposals received yet.</p>
              ) : (
                <div className="space-y-4">
                  {proposals.map((p) => (
                    <ProposalCard
                      key={p.id}
                      proposal={p}
                      expanded={expandedProposal === p.id}
                      onToggle={() => setExpandedProposal(expandedProposal === p.id ? null : p.id)}
                      onAction={handleProposalAction}
                      onRate={rateFreelancer}
                    />
                  ))}
                </div>
              )}
              {modelInfo && proposals.length > 0 && (
                <p className="text-[11px] text-slate-400 mt-5 text-center">
                  Match % = predicted probability of a successful hire ({modelInfo.model}, trained on{" "}
                  {modelInfo.real_outcomes} past hiring decision{modelInfo.real_outcomes === 1 ? "" : "s"} plus a cold-start prior).
                </p>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Recommended freelancers for a project */}
      <AnimatePresence>
        {talentJob !== null && (
          <motion.div
            className="fixed inset-0 bg-black/40 z-50 flex justify-center items-center px-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="bg-white w-full max-w-2xl rounded-xl p-6 relative shadow-lg max-h-[85vh] overflow-y-auto"
              initial={{ y: 100 }}
              animate={{ y: 0 }}
              exit={{ y: 100 }}
            >
              <button
                className="absolute top-4 right-4 text-gray-500 hover:text-red-500 cursor-pointer"
                onClick={() => setTalentJob(null)}
              >
                <FaTimes />
              </button>
              <h3 className="text-xl font-bold text-indigo-600">Recommended Freelancers</h3>
              <p className="text-xs text-slate-400 mb-4">Best matches for &ldquo;{talentJob.title}&rdquo;</p>
              {talentLoading ? (
                <p className="text-sm text-slate-400 text-center py-6">Finding the best matches…</p>
              ) : talent.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-6">No strong matches yet. Try adding more required skills to the job.</p>
              ) : (
                <div className="space-y-3">
                  {talent.map((t) => (
                    <div key={t.freelancer.id} className="border border-slate-200 rounded-lg p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-semibold text-slate-800">{t.freelancer.name}</p>
                            {t.has_applied && (
                              <span className="text-[10px] font-semibold bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded-full">Applied</span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500">
                            {t.freelancer.tagline ?? "Freelancer"}
                            {t.freelancer.average_rating !== null && (
                              <> · <FaStar className="inline text-amber-400 -mt-0.5" size={10} /> {t.freelancer.average_rating.toFixed(1)} ({t.freelancer.review_count})</>
                            )}
                            {" · "}{t.freelancer.jobs_completed} job{t.freelancer.jobs_completed === 1 ? "" : "s"} completed
                          </p>
                        </div>
                        <MatchBadge percent={t.score} size="md" />
                      </div>
                      {t.matched_skills.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {t.matched_skills.map((sk) => (
                            <span key={sk} className="text-[10px] font-medium bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-md border border-emerald-100">{sk}</span>
                          ))}
                        </div>
                      )}
                      {t.reasons.length > 0 && <p className="text-xs text-slate-500 mt-2">{t.reasons.join(" · ")}</p>}
                      <button
                        onClick={() => navigate(`/buyer/messages?to=${t.freelancer.id}&name=${encodeURIComponent(t.freelancer.name)}`)}
                        className="mt-3 text-xs font-medium bg-indigo-600 text-white px-3 py-1.5 rounded hover:bg-indigo-700 cursor-pointer"
                      >
                        {t.has_applied ? "Message" : "Invite to apply"}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ProjectDetailsModal
        isOpen={isModalOpen}
        onClose={() => setModalOpen(false)}
        project={selectedProject}
        onSave={handleProjectUpdate}
      />
    </motion.div>
  );
};

interface ProposalCardProps {
  proposal: RankedProposal;
  expanded: boolean;
  onToggle: () => void;
  onAction: (proposalId: number, action: "accepted" | "rejected") => void;
  onRate: (proposal: RankedProposal, rating: number) => void;
}

const ProposalCard = ({ proposal: p, expanded, onToggle, onAction, onRate }: ProposalCardProps) => {
  const tone = matchTone(p.match_percent);
  return (
    <div className={`border rounded-lg p-4 space-y-3 ${p.is_top_pick ? "border-emerald-300 bg-emerald-50/30" : "border-slate-200"}`}>
      <div className="flex justify-between items-start gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <span className="text-xs font-bold text-slate-400 mt-0.5">#{p.rank}</span>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="font-semibold text-gray-800">{p.freelancer_name ?? `Freelancer #${p.freelancer_id}`}</p>
              {p.is_top_pick && (
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold bg-emerald-600 text-white px-2 py-0.5 rounded-full">
                  <FaTrophy size={9} /> Top pick
                </span>
              )}
            </div>
            <p className="text-sm text-gray-500">Bid: ৳{p.bid_amount.toLocaleString()} · {p.delivery_days} days</p>
            <div className="mt-1">
              <ReportUserButton reportedUserId={p.freelancer_id} reportedUserName={p.freelancer_name ?? "this freelancer"} jobId={p.job_id} />
            </div>
          </div>
        </div>
        <div className="flex flex-col items-end gap-1.5 shrink-0">
          <MatchBadge percent={p.match_percent} size="md" />
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold capitalize ${
            p.status === "accepted" ? "bg-green-100 text-green-700"
              : p.status === "rejected" ? "bg-red-100 text-red-700"
              : "bg-yellow-100 text-yellow-700"
          }`}>
            {p.status}
          </span>
        </div>
      </div>

      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
        <div className={`h-full ${tone.bar}`} style={{ width: `${p.match_percent}%` }} />
      </div>

      {(p.highlights.length > 0 || p.concerns.length > 0) && (
        <div className="grid sm:grid-cols-2 gap-x-4 gap-y-1">
          {p.highlights.map((h) => (
            <p key={h} className="flex items-start gap-1.5 text-xs text-slate-600">
              <FaCheck size={9} className="text-emerald-500 mt-1 shrink-0" /> {h}
            </p>
          ))}
          {p.concerns.map((c) => (
            <p key={c} className="flex items-start gap-1.5 text-xs text-slate-600">
              <FaExclamationTriangle size={9} className="text-amber-500 mt-1 shrink-0" /> {c}
            </p>
          ))}
        </div>
      )}

      <p className={`text-sm text-gray-700 ${expanded ? "" : "line-clamp-2"}`}>{p.cover_letter}</p>

      {expanded && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-1">
          {p.factors.map((f) => (
            <div key={f.key}>
              <div className="flex justify-between text-[10px] text-slate-500 mb-0.5">
                <span>{f.label}</span>
                <span>{f.value}</span>
              </div>
              <div className="h-1 bg-slate-100 rounded-full overflow-hidden">
                <div className={`h-full ${matchTone(f.value).bar}`} style={{ width: `${f.value}%` }} />
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between gap-2 pt-1">
        <button onClick={onToggle} className="text-xs text-indigo-600 hover:underline cursor-pointer">
          {expanded ? "Hide details" : "Show score breakdown"}
        </button>

        {p.status === "pending" && (
          <div className="flex gap-2">
            <button
              onClick={() => onAction(p.id, "accepted")}
              className="flex items-center gap-1 text-sm bg-green-600 text-white px-3 py-1.5 rounded hover:bg-green-700 cursor-pointer"
            >
              <FaCheck /> Accept
            </button>
            <button
              onClick={() => onAction(p.id, "rejected")}
              className="flex items-center gap-1 text-sm bg-red-500 text-white px-3 py-1.5 rounded hover:bg-red-600 cursor-pointer"
            >
              <FaTimes /> Reject
            </button>
          </div>
        )}

        {p.status === "accepted" && (
          p.review_rating ? (
            <span className="flex items-center gap-0.5 text-amber-400" title="Your rating">
              {Array.from({ length: 5 }, (_, i) => (
                <FaStar key={i} size={13} className={i < p.review_rating! ? "" : "text-slate-200"} />
              ))}
            </span>
          ) : (
            <span className="flex items-center gap-1 text-xs text-slate-500">
              Rate:
              {Array.from({ length: 5 }, (_, i) => (
                <button
                  key={i}
                  onClick={() => onRate(p, i + 1)}
                  className="text-slate-300 hover:text-amber-400 cursor-pointer"
                  title={`${i + 1} star${i ? "s" : ""}`}
                >
                  <FaStar size={14} />
                </button>
              ))}
            </span>
          )
        )}
      </div>
    </div>
  );
};

export default MyProjects;
