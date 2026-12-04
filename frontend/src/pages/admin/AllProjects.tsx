import { useEffect, useState } from "react";
import { FaTrashAlt } from "react-icons/fa";
import apiClient from "../../lib/apiClient";
import Swal from "sweetalert2";

interface AdminProject {
  id: number;
  title: string;
  category?: string;
  budget_type?: string;
  deadline?: string;
  skills?: string;
  buyer_id: number;
}

const AllProjects = () => {
  const [projects, setProjects] = useState<AdminProject[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const res = await apiClient.get<AdminProject[]>("/jobs/");
        setProjects(res.data);
      } catch (err) {
        console.error("Failed to load projects:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchProjects();
  }, []);

  const handleDelete = async (id: number) => {
    const result = await Swal.fire({
      title: "Delete this project?",
      text: "This action cannot be undone.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#4F46E5",
      confirmButtonText: "Yes, delete it",
    });
    if (!result.isConfirmed) return;
    try {
      await apiClient.delete(`/jobs/${id}`);
      setProjects((prev) => prev.filter((p) => p.id !== id));
      Swal.fire({ icon: "success", title: "Deleted", timer: 1500, showConfirmButton: false });
    } catch {
      Swal.fire({ icon: "error", title: "Failed", text: "Could not delete the project." });
    }
  };

  if (loading) return <p className="text-center mt-10 text-gray-500">Loading projects...</p>;

  return (
    <div className="max-w-7xl mx-auto px-4 py-10">
      <h2 className="text-2xl font-bold text-indigo-600 mb-6">All Projects</h2>

      {projects.length === 0 ? (
        <div className="bg-white rounded-xl shadow p-10 text-center text-gray-500">
          No projects found.
        </div>
      ) : (
        <div className="overflow-x-auto bg-white rounded-xl shadow">
          <table className="min-w-full text-sm text-left">
            <thead className="bg-gray-100 text-gray-600 uppercase text-xs">
              <tr>
                <th className="px-4 py-3">Title</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Budget Type</th>
                <th className="px-4 py-3">Deadline</th>
                <th className="px-4 py-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y text-gray-700">
              {projects.map((project) => (
                <tr key={project.id} className="hover:bg-blue-50 transition">
                  <td className="px-4 py-3 font-medium">{project.title}</td>
                  <td className="px-4 py-3">{project.category ?? "General"}</td>
                  <td className="px-4 py-3 capitalize">{project.budget_type ?? "—"}</td>
                  <td className="px-4 py-3">{project.deadline ?? "—"}</td>
                  <td className="px-4 py-3 text-center">
                    <button
                      onClick={() => handleDelete(project.id)}
                      className="text-red-600 hover:text-red-800 text-sm cursor-pointer p-2 rounded-full bg-gray-200 hover:bg-gray-400 transition-colors"
                    >
                      <FaTrashAlt />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default AllProjects;
