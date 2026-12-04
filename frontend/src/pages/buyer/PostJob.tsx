import { useForm } from "react-hook-form";
import { motion } from "framer-motion";
import apiClient, { isAxiosError } from "../../lib/apiClient";
import Swal from "sweetalert2";

interface PostJobFormValues {
  title: string;
  category: string;
  budgetType: "fixed" | "hourly";
  budgetMin: string;
  budgetMax: string;
  deadline: string;
  skills: string;
  description: string;
}

const PostJob = () => {
  const {
    register,
    handleSubmit,
    reset,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<PostJobFormValues>();

  const onSubmit = async (data: PostJobFormValues) => {
    const buyerId = localStorage.getItem("pg_user_id");
    if (!buyerId) {
      console.error("No buyer ID found in localStorage");
      return;
    }

    const formData = new URLSearchParams();
    formData.append("title", data.title);
    formData.append("description", data.description);
    formData.append("category", data.category);
    formData.append("budget_type", data.budgetType);
    if (data.budgetMin) formData.append("budget_min", data.budgetMin);
    if (data.budgetMax) formData.append("budget_max", data.budgetMax);
    formData.append("deadline", data.deadline);
    formData.append("skills", data.skills);
    formData.append("buyer_id", buyerId);

    try {
      await apiClient.post("/jobs/", formData, {
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
      });
      reset();
      Swal.fire({
        icon: "success",
        title: "Job Posted!",
        text: "Your job has been posted successfully.",
        timer: 2000,
        showConfirmButton: false,
      });
    } catch (error) {
      const message =
        isAxiosError(error) && error.response?.data?.detail
          ? error.response.data.detail
          : "Failed to post job. Please try again.";
      Swal.fire({ icon: "error", title: "Post Failed", text: message });
    }
  };

  return (
    <motion.div
      className="bg-white p-8 rounded-xl shadow-lg max-w-3xl mx-auto mt-10"
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
    >
      <h2 className="text-3xl font-bold text-center text-indigo-600 mb-8">Post a New Job</h2>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        {/* Job Title */}
        <div>
          <label className="font-medium text-gray-700">Job Title</label>
          <input
            type="text"
            {...register("title", { required: "Job title is required" })}
            className="w-full p-3 mt-1 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            placeholder="e.g., Build a React Dashboard"
          />
          {errors.title && <p className="text-red-500 text-sm">{errors.title.message}</p>}
        </div>

        {/* Category */}
        <div>
          <label className="font-medium text-gray-700">Category</label>
          <select
            {...register("category", { required: "Please select a category" })}
            defaultValue=""
            className="w-full p-3 mt-1 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="" disabled>-- Select Category --</option>
            <option value="web">Web Development</option>
            <option value="design">Graphic Design</option>
            <option value="marketing">Digital Marketing</option>
            <option value="writing">Content Writing</option>
            <option value="video">Video Editing</option>
          </select>
          {errors.category && <p className="text-red-500 text-sm">{errors.category.message}</p>}
        </div>

        {/* Budget Type */}
        <div>
          <label className="font-medium text-gray-700">Budget Type</label>
          <div className="flex gap-4 mt-2">
            <label className="flex items-center gap-2">
              <input type="radio" value="fixed" {...register("budgetType", { required: true })} />
              <span>Fixed</span>
            </label>
            <label className="flex items-center gap-2">
              <input type="radio" value="hourly" {...register("budgetType", { required: true })} />
              <span>Hourly</span>
            </label>
          </div>
          {errors.budgetType && <p className="text-red-500 text-sm">Please select a budget type</p>}
        </div>

        {/* Budget Range — used to rank proposals by budget fit */}
        <div>
          <label className="font-medium text-gray-700">Budget Range (৳)</label>
          <div className="grid grid-cols-2 gap-4 mt-1">
            <input
              type="number"
              min={0}
              step="any"
              {...register("budgetMin", {
                min: { value: 0, message: "Budget cannot be negative" },
              })}
              placeholder="Min, e.g. 10000"
              className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <input
              type="number"
              min={0}
              step="any"
              {...register("budgetMax", {
                validate: (value) =>
                  !value || !getValues("budgetMin") || Number(value) >= Number(getValues("budgetMin")) ||
                  "Maximum must be at least the minimum",
              })}
              placeholder="Max, e.g. 20000"
              className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <p className="text-xs text-gray-400 mt-1">Optional. Helps us show you which proposals fit your budget.</p>
          {errors.budgetMin && <p className="text-red-500 text-sm">{errors.budgetMin.message}</p>}
          {errors.budgetMax && <p className="text-red-500 text-sm">{errors.budgetMax.message}</p>}
        </div>

        {/* Deadline */}
        <div>
          <label className="font-medium text-gray-700">Deadline</label>
          <input
            type="date"
            {...register("deadline", { required: "Please select a deadline" })}
            className="w-full p-3 mt-1 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          {errors.deadline && <p className="text-red-500 text-sm">{errors.deadline.message}</p>}
        </div>

        {/* Required Skills */}
        <div>
          <label className="font-medium text-gray-700">Required Skills</label>
          <input
            type="text"
            {...register("skills", { required: "Please enter skills" })}
            placeholder="e.g., React, Tailwind, Firebase"
            className="w-full p-3 mt-1 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          {errors.skills && <p className="text-red-500 text-sm">{errors.skills.message}</p>}
        </div>

        {/* Description */}
        <div>
          <label className="font-medium text-gray-700">Project Description</label>
          <textarea
            {...register("description", { required: "Description is required" })}
            rows={5}
            placeholder="Describe the job in detail..."
            className="w-full p-3 mt-1 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
          ></textarea>
          {errors.description && <p className="text-red-500 text-sm">{errors.description.message}</p>}
        </div>

        {/* Submit */}
        <motion.button
          type="submit"
          disabled={isSubmitting}
          className="w-full bg-indigo-600 text-white py-3 rounded-lg font-semibold hover:bg-indigo-700 transition-all cursor-pointer disabled:opacity-60"
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
        >
          {isSubmitting ? "Posting…" : "Post Job"}
        </motion.button>
      </form>
    </motion.div>
  );
};

export default PostJob;
