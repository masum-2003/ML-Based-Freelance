import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { isAxiosError } from "axios";
import {
  FaEnvelope,
  FaEdit,
  FaBriefcase,
  FaWallet,
  FaCalendarAlt,
  FaPhone,
  FaCamera,
} from "react-icons/fa";
import Swal from "sweetalert2";
import apiClient, { getImageUrl } from "../../lib/apiClient";
import type { PgUser, WalletData } from "../../types";

interface BuyerJob {
  id: number;
  title: string;
  category?: string;
  deadline?: string;
}

const BuyerProfile = () => {
  const [profile, setProfile] = useState<PgUser | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [walletBalance, setWalletBalance] = useState(0);
  const [projects, setProjects] = useState<BuyerJob[]>([]);
  const modalRef = useRef<HTMLDivElement>(null);

  const buyerId = localStorage.getItem("pg_user_id");
  const token = localStorage.getItem("access_token");
  const authHeaders = { headers: { Authorization: `Bearer ${token}` } };

  useEffect(() => {
    if (!buyerId) {
      setIsLoading(false);
      return;
    }
    const fetchData = async () => {
      try {
        const [profileRes, walletRes, jobsRes] = await Promise.all([
          apiClient.get<PgUser>(`/users/${buyerId}`),
          apiClient.get<WalletData>("/wallet/", authHeaders),
          apiClient.get<BuyerJob[]>(`/jobs/buyer/${buyerId}`),
        ]);
        setProfile(profileRes.data);
        setWalletBalance(walletRes.data.balance);
        setProjects(jobsRes.data);
      } catch (error) {
        console.error("Error fetching profile data:", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, [buyerId]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (editModalOpen && modalRef.current && !modalRef.current.contains(e.target as Node)) {
        setEditModalOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [editModalOpen]);

  const handleEdit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!buyerId) return;
    const form = e.currentTarget;
    try {
      const updatedData = {
        name: (form.elements.namedItem("name") as HTMLInputElement).value,
        bio: (form.elements.namedItem("bio") as HTMLTextAreaElement).value,
        skills: (form.elements.namedItem("skills") as HTMLInputElement).value,
        tagline: (form.elements.namedItem("tagline") as HTMLInputElement).value,
      };
      await apiClient.put(`/users/${buyerId}`, updatedData);
      setProfile((prev) => (prev ? { ...prev, ...updatedData } : prev));
      setEditModalOpen(false);
      Swal.fire({ icon: "success", title: "Profile Updated", timer: 1500, showConfirmButton: false });
    } catch (error) {
      const message =
        isAxiosError(error) && error.response?.data?.detail
          ? error.response.data.detail
          : "Failed to update profile. Please try again.";
      Swal.fire({ icon: "error", title: "Update Failed", text: message });
    }
  };

  const handleUpload = async (file: File) => {
    if (!buyerId) return;
    const formData = new FormData();
    formData.append("image", file);
    try {
      const res = await apiClient.post<{ profile_pic: string }>(
        `/users/${buyerId}/upload-pic`,
        formData,
        { headers: { "Content-Type": "multipart/form-data" } }
      );
      setProfile((prev) => (prev ? { ...prev, profile_pic: res.data.profile_pic } : prev));
    } catch (err) {
      console.error("Failed to upload profile pic", err);
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto bg-white shadow p-8 rounded-xl mt-10 text-center text-gray-500">
        Loading profile...
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="max-w-4xl mx-auto bg-white shadow p-8 rounded-xl mt-10 text-center text-gray-500">
        Error loading profile
      </div>
    );
  }

  const memberSince = profile.created_at
    ? new Date(profile.created_at).toLocaleDateString("en-US", { year: "numeric", month: "long" })
    : null;

  const skillList = profile.skills?.split(",").map((s) => s.trim()).filter(Boolean) ?? [];

  return (
    <motion.div
      className="max-w-4xl mx-auto mt-6 space-y-6"
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      {/* Profile Header */}
      <div className="bg-gradient-to-r from-indigo-600 to-indigo-800 rounded-2xl overflow-hidden shadow-lg">
        <div className="h-32 bg-gradient-to-r from-indigo-500/20 to-purple-500/20" />
        <div className="px-8 pb-8 -mt-16">
          <div className="flex flex-col sm:flex-row items-start sm:items-end gap-5">
            <div className="relative group">
              <img
                src={profile.profile_pic ? getImageUrl(profile.profile_pic) : "/pro-pic.webp"}
                alt={profile.name}
                className="w-28 h-28 rounded-2xl object-cover border-4 border-white shadow-md"
              />
              <label className="absolute inset-0 bg-black/40 rounded-2xl flex items-center justify-center opacity-0 group-hover:opacity-100 transition cursor-pointer">
                <FaCamera className="text-white text-xl" />
                <input
                  type="file"
                  className="hidden"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleUpload(file);
                  }}
                />
              </label>
            </div>
            <div className="flex-1 text-white pb-1">
              <h2 className="text-2xl font-bold">{profile.name}</h2>
              <p className="text-indigo-200 text-sm">{profile.tagline ?? "Buyer"}</p>
              <div className="flex flex-wrap gap-4 mt-2 text-xs text-indigo-200">
                <span className="flex items-center gap-1">
                  <FaEnvelope /> {profile.email}
                </span>
                {profile.phone_number && (
                  <span className="flex items-center gap-1">
                    <FaPhone /> {profile.phone_number}
                  </span>
                )}
                {memberSince && (
                  <span className="flex items-center gap-1">
                    <FaCalendarAlt /> Member since {memberSince}
                  </span>
                )}
              </div>
            </div>
            <button
              onClick={() => setEditModalOpen(true)}
              className="bg-white/20 hover:bg-white/30 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition cursor-pointer backdrop-blur-sm"
            >
              <FaEdit /> Edit Profile
            </button>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl shadow p-5 text-center">
          <FaBriefcase className="text-xl text-indigo-600 mx-auto mb-2" />
          <p className="text-2xl font-bold text-gray-800">{projects.length}</p>
          <p className="text-sm text-gray-500">Projects Posted</p>
        </div>
        <div className="bg-white rounded-xl shadow p-5 text-center">
          <FaWallet className="text-xl text-green-600 mx-auto mb-2" />
          <p className="text-2xl font-bold text-gray-800">৳{walletBalance.toFixed(2)}</p>
          <p className="text-sm text-gray-500">Wallet Balance</p>
        </div>
        <div className="bg-white rounded-xl shadow p-5 text-center">
          <FaCalendarAlt className="text-xl text-purple-600 mx-auto mb-2" />
          <p className="text-2xl font-bold text-gray-800">{memberSince ?? "—"}</p>
          <p className="text-sm text-gray-500">Member Since</p>
        </div>
      </div>

      {/* About */}
      <div className="bg-white rounded-xl shadow p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-3">About</h3>
        <p className="text-sm text-gray-600 leading-relaxed">
          {profile.bio || "No bio provided yet. Click Edit Profile to add one."}
        </p>
      </div>

      {/* Skills / Interests */}
      {skillList.length > 0 && (
        <div className="bg-white rounded-xl shadow p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-3">Skills & Interests</h3>
          <div className="flex flex-wrap gap-2">
            {skillList.map((skill, i) => (
              <span
                key={i}
                className="bg-indigo-50 text-indigo-700 px-3 py-1.5 rounded-full text-sm font-medium"
              >
                {skill}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Recent Projects */}
      <div className="bg-white rounded-xl shadow p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-3">Recent Projects</h3>
        {projects.length === 0 ? (
          <p className="text-sm text-gray-500">No projects posted yet.</p>
        ) : (
          <div className="divide-y">
            {projects.slice(0, 5).map((job) => (
              <div key={job.id} className="py-3 flex justify-between items-center">
                <div>
                  <p className="font-medium text-gray-800">{job.title}</p>
                  <p className="text-xs text-gray-500">{job.category ?? "General"}</p>
                </div>
                <span className="text-xs text-gray-400">{job.deadline ?? "No deadline"}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Edit Modal */}
      <AnimatePresence>
        {editModalOpen && (
          <motion.div
            className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center px-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              ref={modalRef}
              className="bg-white w-full max-w-md p-6 rounded-xl shadow-lg relative"
              initial={{ y: 100 }}
              animate={{ y: 0 }}
              exit={{ y: 100 }}
            >
              <h3 className="text-lg font-bold text-indigo-600 mb-4">Edit Profile</h3>
              <form onSubmit={handleEdit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">Name</label>
                  <input
                    name="name"
                    defaultValue={profile.name}
                    className="w-full p-2 border rounded focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">Tagline</label>
                  <input
                    name="tagline"
                    defaultValue={profile.tagline ?? ""}
                    placeholder="e.g., Entrepreneur & Tech Enthusiast"
                    className="w-full p-2 border rounded focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">Bio</label>
                  <textarea
                    name="bio"
                    defaultValue={profile.bio ?? ""}
                    rows={4}
                    className="w-full p-2 border rounded focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  ></textarea>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">
                    Skills / Interests (comma separated)
                  </label>
                  <input
                    name="skills"
                    defaultValue={profile.skills ?? ""}
                    placeholder="e.g., Design, Marketing, Web Development"
                    className="w-full p-2 border rounded focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div className="flex justify-end gap-3 pt-4">
                  <button
                    type="button"
                    className="px-4 py-2 text-sm bg-gray-200 hover:bg-gray-300 rounded cursor-pointer"
                    onClick={() => setEditModalOpen(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-sm bg-indigo-600 hover:bg-indigo-700 text-white rounded cursor-pointer"
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default BuyerProfile;
