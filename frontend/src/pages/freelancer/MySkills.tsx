import { useCallback, useEffect, useState } from "react";
import { celebrate } from "../../lib/confetti";
import { motion, AnimatePresence } from "framer-motion";
import { FaCheckCircle, FaClipboardCheck, FaEdit, FaTrash } from "react-icons/fa";
import Swal from "sweetalert2";
import apiClient, { isAxiosError } from "../../lib/apiClient";

interface SkillItem {
  id: number;
  name: string;
  level: string;
}

interface QuizInfo {
  skill: string;
  questions: number;
}

interface QuizQuestion {
  id: number;
  question: string;
  options: string[];
}

interface ActiveQuiz {
  skill: string;
  level: string;
  passMark: number;
  questions: QuizQuestion[];
}

interface QuizResult {
  skill: string;
  passed: boolean;
  score: number;
  total: number;
  pass_mark: number;
  retry_after_minutes: number;
  skills: string;
}

const LEVELS = ["Beginner", "Intermediate", "Advanced"];

const parseSkills = (raw: string | null | undefined): SkillItem[] =>
  (raw ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s, i) => {
      const [name, level] = s.split(":");
      return { id: i + 1, name: name.trim(), level: level?.trim() || "Beginner" };
    });

const errorMessage = (err: unknown, fallback: string) =>
  isAxiosError(err) && err.response?.data?.detail ? String(err.response.data.detail) : fallback;

const MySkills = () => {
  const [skills, setSkills] = useState<SkillItem[]>([]);
  const [quizzes, setQuizzes] = useState<QuizInfo[]>([]);
  const [verified, setVerified] = useState<string[]>([]);
  const [newSkill, setNewSkill] = useState("");
  const [newLevel, setNewLevel] = useState("Beginner");
  const [editId, setEditId] = useState<number | null>(null);
  const [editLevel, setEditLevel] = useState("Beginner");
  const [quiz, setQuiz] = useState<ActiveQuiz | null>(null);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [busy, setBusy] = useState(false);
  const userId = localStorage.getItem("pg_user_id");
  const authHeaders = { headers: { Authorization: `Bearer ${localStorage.getItem("access_token")}` } };

  const loadSkills = useCallback(async () => {
    if (!userId) return;
    try {
      const res = await apiClient.get<{ skills?: string }>(`/users/${userId}`);
      setSkills(parseSkills(res.data.skills));
    } catch (err) {
      console.error("Failed to load user skills", err);
    }
  }, [userId]);

  useEffect(() => {
    loadSkills();
    apiClient
      .get<QuizInfo[]>("/skills/quizzes")
      .then((res) => setQuizzes(res.data))
      .catch((err) => console.error("Failed to load skill tests", err));
    apiClient
      .get<string[]>("/skills/verified", {
        headers: { Authorization: `Bearer ${localStorage.getItem("access_token")}` },
      })
      .then((res) => setVerified(res.data))
      .catch((err) => console.error("Failed to load verified skills", err));
  }, [loadSkills]);

  const ownedNames = new Set(skills.map((s) => s.name.toLowerCase()));
  const availableQuizzes = quizzes.filter((q) => !ownedNames.has(q.skill.toLowerCase()));
  const isVerified = (name: string) => verified.some((v) => v.toLowerCase() === name.toLowerCase());

  const saveSkills = async (updated: SkillItem[]) => {
    if (!userId) return;
    const skillsString = updated.map((s) => `${s.name}:${s.level}`).join(",");
    try {
      await apiClient.put(`/users/${userId}`, { skills: skillsString });
      setSkills(updated);
    } catch (err) {
      Swal.fire({ icon: "error", title: "Update Failed", text: errorMessage(err, "Could not update your skills.") });
    }
  };

  const startQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSkill) return;
    setBusy(true);
    try {
      const res = await apiClient.get<{ skill: string; pass_mark: number; questions: QuizQuestion[] }>(
        `/skills/quizzes/${encodeURIComponent(newSkill)}`,
        authHeaders
      );
      setAnswers({});
      setQuiz({ skill: res.data.skill, level: newLevel, passMark: res.data.pass_mark, questions: res.data.questions });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      Swal.fire({ icon: "error", title: "Can't Start Test", text: errorMessage(err, "Could not load the test. Please try again.") });
    } finally {
      setBusy(false);
    }
  };

  const submitQuiz = async () => {
    if (!quiz) return;
    setBusy(true);
    try {
      const res = await apiClient.post<QuizResult>(
        `/skills/quizzes/${encodeURIComponent(quiz.skill)}/submit`,
        { answers, level: quiz.level },
        authHeaders
      );
      const r = res.data;
      setQuiz(null);
      if (r.passed) {
        setSkills(parseSkills(r.skills));
        setVerified((prev) => [...prev, r.skill]);
        setNewSkill("");
        setNewLevel("Beginner");
        celebrate();
        Swal.fire({
          icon: "success",
          title: "Test Passed!",
          text: `You scored ${r.score}/${r.total}. "${r.skill}" has been added to your skills.`,
        });
      } else {
        Swal.fire({
          icon: "error",
          title: "Test Not Passed",
          text: `You scored ${r.score}/${r.total}. You need at least ${r.pass_mark} correct answers. You can try again in ${r.retry_after_minutes} minutes.`,
        });
      }
    } catch (err) {
      Swal.fire({ icon: "error", title: "Submission Failed", text: errorMessage(err, "Could not submit the test. Please try again.") });
    } finally {
      setBusy(false);
    }
  };

  const cancelQuiz = async () => {
    const confirm = await Swal.fire({
      icon: "warning",
      title: "Leave the test?",
      text: "Your answers will be lost and the skill will not be added.",
      showCancelButton: true,
      confirmButtonText: "Leave",
    });
    if (confirm.isConfirmed) setQuiz(null);
  };

  const handleDelete = async (skill: SkillItem) => {
    const confirm = await Swal.fire({
      icon: "warning",
      title: `Remove ${skill.name}?`,
      text: "To add it back later you will need to pass its test again.",
      showCancelButton: true,
      confirmButtonText: "Remove",
    });
    if (confirm.isConfirmed) await saveSkills(skills.filter((s) => s.id !== skill.id));
  };

  const handleLevelSave = async (skill: SkillItem) => {
    await saveSkills(skills.map((s) => (s.id === skill.id ? { ...s, level: editLevel } : s)));
    setEditId(null);
  };

  // ── Test in progress ──────────────────────────────────────────────────────
  if (quiz) {
    const answered = Object.keys(answers).length;
    return (
      <motion.div
        className="max-w-3xl mx-auto mt-12 p-6 bg-white rounded-xl shadow space-y-6"
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div>
          <h2 className="text-2xl font-bold text-indigo-600">{quiz.skill} Skill Test</h2>
          <p className="text-sm text-gray-500 mt-1">
            Answer all {quiz.questions.length} questions. You need at least {quiz.passMark} correct answers to add{" "}
            <span className="font-semibold">{quiz.skill}</span> ({quiz.level}) to your skills.
          </p>
          {/* Progress */}
          <div className="mt-4 flex items-center gap-3">
            <div className="flex-1 h-2.5 rounded-full bg-slate-100 overflow-hidden">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-amber-400"
                animate={{ width: `${(Object.keys(answers).length / quiz.questions.length) * 100}%` }}
                transition={{ type: "spring", stiffness: 120, damping: 20 }}
              />
            </div>
            <span className="text-xs font-semibold text-slate-500 tabular-nums">
              {Object.keys(answers).length}/{quiz.questions.length}
            </span>
          </div>
        </div>

        <ol className="space-y-5">
          {quiz.questions.map((q, i) => (
            <li key={q.id} className="border rounded-lg p-4">
              <p className="font-medium text-gray-800 mb-3">
                {i + 1}. {q.question}
              </p>
              <div className="grid gap-2">
                {q.options.map((option) => (
                  <label
                    key={option}
                    className={`flex items-center gap-3 p-2.5 rounded border cursor-pointer transition ${
                      answers[q.id] === option ? "border-indigo-500 bg-indigo-50" : "border-gray-200 hover:bg-gray-50"
                    }`}
                  >
                    <input
                      type="radio"
                      name={`q-${q.id}`}
                      checked={answers[q.id] === option}
                      onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: option }))}
                    />
                    <span className="text-sm text-gray-700">{option}</span>
                  </label>
                ))}
              </div>
            </li>
          ))}
        </ol>

        <div className="sticky bottom-0 bg-white pt-3 pb-1 border-t flex items-center justify-between gap-3">
          <span className="text-sm text-gray-500">
            Answered {answered}/{quiz.questions.length}
          </span>
          <div className="flex gap-3">
            <button
              onClick={cancelQuiz}
              className="px-4 py-2 text-sm bg-gray-200 hover:bg-gray-300 rounded cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={submitQuiz}
              disabled={busy || answered < quiz.questions.length}
              className="px-5 py-2 text-sm bg-indigo-600 hover:bg-indigo-700 text-white rounded cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {busy ? "Submitting…" : "Submit Test"}
            </button>
          </div>
        </div>
      </motion.div>
    );
  }

  // ── Skills overview ───────────────────────────────────────────────────────
  return (
    <motion.div
      className="max-w-3xl mx-auto mt-12 p-6 bg-white rounded-xl shadow space-y-8"
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div>
        <h2 className="text-2xl font-bold text-indigo-600 flex items-center gap-2">My Skills</h2>
        <p className="text-sm text-gray-500 mt-1">
          To add a skill, pass a short multiple-choice test about it (10 basic questions).
        </p>
      </div>

      {/* Add a skill by taking its test */}
      <form onSubmit={startQuiz} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <select
          value={newSkill}
          onChange={(e) => setNewSkill(e.target.value)}
          className="p-3 border rounded focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
          required
        >
          <option value="" disabled>
            -- Select a skill --
          </option>
          {availableQuizzes.map((q) => (
            <option key={q.skill} value={q.skill}>
              {q.skill}
            </option>
          ))}
        </select>
        <select
          value={newLevel}
          onChange={(e) => setNewLevel(e.target.value)}
          className="p-3 border rounded focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
        >
          {LEVELS.map((l) => (
            <option key={l}>{l}</option>
          ))}
        </select>
        <button
          type="submit"
          disabled={busy || !newSkill}
          className="sm:col-span-2 flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <FaClipboardCheck /> {busy ? "Loading test…" : "Take Test & Add Skill"}
        </button>
      </form>

      {/* Skills List */}
      <div>
        <h3 className="text-lg font-semibold text-gray-800 mb-3">Current Skills</h3>
        {skills.length === 0 ? (
          <p className="text-gray-500 text-sm">No skills added yet.</p>
        ) : (
          <ul className="space-y-3">
            <AnimatePresence>
              {skills.map((skill) => (
                <motion.li
                  key={skill.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 20 }}
                  className="flex justify-between items-center bg-gray-50 p-4 rounded-lg border"
                >
                  <div>
                    <p className="font-semibold text-gray-800 flex items-center gap-2">
                      {skill.name}
                      {isVerified(skill.name) && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                          <FaCheckCircle size={10} /> Test passed
                        </span>
                      )}
                    </p>
                    {editId === skill.id ? (
                      <div className="flex items-center gap-2 mt-1">
                        <select
                          value={editLevel}
                          onChange={(e) => setEditLevel(e.target.value)}
                          className="p-1 text-sm border rounded cursor-pointer"
                        >
                          {LEVELS.map((l) => (
                            <option key={l}>{l}</option>
                          ))}
                        </select>
                        <button
                          onClick={() => handleLevelSave(skill)}
                          className="text-xs bg-indigo-600 text-white px-2 py-1 rounded cursor-pointer"
                        >
                          Save
                        </button>
                        <button
                          onClick={() => setEditId(null)}
                          className="text-xs bg-gray-200 px-2 py-1 rounded cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <p className="text-sm text-gray-500">{skill.level}</p>
                    )}
                  </div>
                  <div className="flex gap-3">
                    <button
                      onClick={() => {
                        setEditId(skill.id);
                        setEditLevel(skill.level);
                      }}
                      className="text-yellow-600 hover:text-yellow-800 cursor-pointer"
                      title="Change level"
                    >
                      <FaEdit />
                    </button>
                    <button
                      onClick={() => handleDelete(skill)}
                      className="text-red-600 hover:text-red-800 cursor-pointer"
                      title="Delete"
                    >
                      <FaTrash />
                    </button>
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
      </div>
    </motion.div>
  );
};

export default MySkills;
