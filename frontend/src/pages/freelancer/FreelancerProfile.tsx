import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { isAxiosError } from "axios";
import {
  FaStar,
  FaEnvelope,
  FaEdit,
  FaWallet,
  FaBriefcase,
  FaCalendarAlt,
  FaPhone,
  FaCamera,
} from "react-icons/fa";
import Swal from "sweetalert2";
import apiClient, { getImageUrl } from "../../lib/apiClient";
import Loading from "../../components/Loading";
import type { PgUser, WalletData } from "../../types";

interface GigCard {
  id: number;
  title: string;
  category: string;
  price: number;
  image_path?: string;
}

const FreelancerProfile = () => {
  const userId = localStorage.getItem("pg_user_id");
  const token = localStorage.getItem("access_token");
  const authHeaders = { headers: { Authorization: `Bearer ${token}` } };

  const [profile, setProfile] = useState<PgUser | null>(null);
  const [gigs, setGigs] = useState<GigCard[]>([]);
  const [walletBalance, setWalletBalance] = useState(0);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!userId) {
      setLoading(false);
      return;
    }
    const fetchData = async () => {
      try {
        const [profileRes, walletRes, gigsRes] = await Promise.all([
          apiClient.get<PgUser>(`/users/${userId}`),
          apiClient.get<WalletData>("/wallet/", authHeaders),
          apiClient.get<GigCard[]>(`/gigs/freelancer/${userId}`),
        ]);
        setProfile(profileRes.data);
        setWalletBalance(walletRes.data.balance);
        setGigs(gigsRes.data);
      } catch (error) {
        console.error("Error loading profile", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [userId]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (editModalOpen && modalRef.current && !modalRef.current.contains(e.target as Node)) {
        setEditModalOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [editModalOpen]);

  const handleEditSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!userId || !profile) return;
    const form = e.currentTarget;
    try {
      const updated = {
        name: (form.elements.namedItem("name") as HTMLInputElement).value,
        tagline: (form.elements.namedItem("tagline") as HTMLInputElement).value,
        bio: (form.elements.namedItem("bio") as HTMLTextAreaElement).value,
        skills: (form.elements.namedItem("skills") as HTMLInputElement).value,
      };
      await apiClient.put(`/users/${userId}`, updated);
      setProfile({ ...profile, ...updated });
      setEditModalOpen(false);
      Swal.fire({ icon: "success", title: "Profile Updated", timer: 1500, showConfirmButton: false });
    } catch (err) {
      const message =
        isAxiosError(err) && err.response?.data?.detail
          ? err.response.data.detail
          : "Failed to update profile. Please try again.";
      Swal.fire({ icon: "error", title: "Update Failed", text: message });
    }
  };

  const handleUpload = async (file: File) => {
    if (!userId) return;
    const formData = new FormData();
    formData.append("image", file);
    try {
      const res = await apiClient.post<{ profile_pic: string }>(
        `/users/${userId}/upload-pic`,
        formData,
        { headers: { "Content-Type": "multipart/form-data" } }
      );
      setProfile((prev) => (prev ? { ...prev, profile_pic: res.data.profile_pic } : prev));
    } catch (err) {
      console.error("Failed to upload profile pic", err);
    }
  };

  if (loading) {
    return (
      <div className="text-center mt-10">
        <Loading />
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
      <div className="bg-gradient-to-r from-indigo-600 to-purple-700 rounded-2xl overflow-hidden shadow-lg">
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
              <p className="text-indigo-200 text-sm font-medium">{profile.tagline ?? "Freelancer"}</p>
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
          <FaWallet className="text-xl text-green-600 mx-auto mb-2" />
          <p className="text-2xl font-bold text-gray-800">৳{walletBalance.toFixed(2)}</p>
          <p className="text-sm text-gray-500">Wallet Balance</p>
        </div>
        <div className="bg-white rounded-xl shadow p-5 text-center">
          <FaBriefcase className="text-xl text-indigo-600 mx-auto mb-2" />
          <p className="text-2xl font-bold text-gray-800">{gigs.length}</p>
          <p className="text-sm text-gray-500">Published Gigs</p>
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

      {/* Skills */}
      {skillList.length > 0 && (
        <div className="bg-white rounded-xl shadow p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-3">Skills</h3>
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

      {/* Published Gigs */}
      <div className="bg-white rounded-xl shadow p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Published Gigs</h3>
        {gigs.length === 0 ? (
          <p className="text-sm text-gray-500">No gigs published yet.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {gigs.map((gig) => (
              <div
                key={gig.id}
                className="border border-gray-100 rounded-xl overflow-hidden hover:shadow-md transition"
              >
                {gig.image_path && (
                  <img
                    src={getImageUrl(gig.image_path)}
                    alt={gig.title}
                    className="w-full h-32 object-cover"
                  />
                )}
                <div className="p-3">
                  <h4 className="font-medium text-gray-800 text-sm">{gig.title}</h4>
                  <p className="text-xs text-gray-500 mt-1">{gig.category}</p>
                  <p className="text-sm font-bold text-indigo-600 mt-2">৳{gig.price}</p>
                </div>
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
              className="bg-white w-full max-w-md p-6 rounded-xl shadow-lg relative max-h-[90vh] overflow-y-auto"
              initial={{ y: 100 }}
              animate={{ y: 0 }}
              exit={{ y: 100 }}
            >
              <h3 className="text-lg font-bold text-indigo-600 mb-4">Edit Profile</h3>
              <form onSubmit={handleEditSave} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">Name</label>
                  <input
                    name="name"
                    defaultValue={profile.name}
                    required
                    className="w-full p-2 border rounded focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">Tagline</label>
                  <input
                    name="tagline"
                    defaultValue={profile.tagline ?? ""}
                    placeholder="e.g., Full-Stack Developer & UI Designer"
                    className="w-full p-2 border rounded focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">Bio</label>
                  <textarea
                    name="bio"
                    rows={4}
                    defaultValue={profile.bio ?? ""}
                    className="w-full p-2 border rounded focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  ></textarea>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">Skills</label>
                  <input
                    name="skills"
                    defaultValue={profile.skills ?? ""}
                    readOnly
                    className="w-full p-2 border rounded bg-gray-100 text-gray-500 cursor-not-allowed"
                  />
                  <p className="text-xs text-gray-400 mt-1">
                    Skills are added from the My Skills page after passing a short test.
                  </p>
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

export default FreelancerProfile;
