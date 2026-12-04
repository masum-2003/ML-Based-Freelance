import { useForm } from "react-hook-form";
import { celebrate } from "../../lib/confetti";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import apiClient, { isAxiosError } from "../../lib/apiClient";
import Swal from "sweetalert2";

interface NewGigFormValues {
  title: string;
  category: string;
  description: string;
  price: number;
  revisions: number;
  delivery: number;
  thumbnail: FileList;
}

const NewGig = () => {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<NewGigFormValues>();
  const [thumbnailPreview, setThumbnailPreview] = useState<string | null>(null);
  const navigate = useNavigate();

  const onSubmit = async (data: NewGigFormValues) => {
    const pgUserId = localStorage.getItem("pg_user_id");
    if (!pgUserId) return;

    const formData = new FormData();
    formData.append("title", data.title);
    formData.append("description", data.description);
    formData.append("category", data.category);
    formData.append("price", String(data.price));
    formData.append("revisions", String(data.revisions));
    formData.append("delivery", String(data.delivery));
    formData.append("image", data.thumbnail[0]);
    formData.append("user_id", pgUserId);

    try {
      const response = await apiClient.post("/gigs/", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      console.log("Gig submitted successfully:", response.data);
      reset();
      setThumbnailPreview(null);
      celebrate();
      navigate("/freelancer/my-gigs");
    } catch (error) {
      const message =
        isAxiosError(error) && error.response?.data?.detail
          ? error.response.data.detail
          : "Please try again.";
      Swal.fire({ icon: "error", title: "Submission Failed", text: message });
    }
  };

  const handleThumbnailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setThumbnailPreview(URL.createObjectURL(file));
    }
  };

  return (
    <motion.div
      className="max-w-3xl mx-auto p-6 bg-white rounded-xl shadow mt-12"
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <h2 className="text-2xl font-bold text-indigo-600 mb-6 text-center">Create New Gig</h2>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <div>
          <input
            {...register("title", { required: "Title is required" })}
            placeholder="Gig Title"
            className="w-full p-3 border rounded focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          {errors.title && <p className="text-red-500 text-sm mt-1">{errors.title.message}</p>}
        </div>

        <div>
          <select
            {...register("category", { required: "Category is required" })}
            className="w-full p-3 border rounded focus:outline-none focus:ring-2 focus:ring-indigo-500"
            defaultValue=""
          >
            <option value="" disabled>Select Category</option>
            <option value="Web Development">Web Development</option>
            <option value="Graphic Design">Graphic Design</option>
            <option value="Marketing">Marketing</option>
            <option value="Content Writing">Content Writing</option>
          </select>
          {errors.category && <p className="text-red-500 text-sm mt-1">{errors.category.message}</p>}
        </div>

        <div>
          <textarea
            {...register("description", { required: "Description is required" })}
            placeholder="Gig Description"
            className="w-full p-3 border rounded focus:outline-none focus:ring-2 focus:ring-indigo-500"
            rows={4}
          ></textarea>
          {errors.description && (
            <p className="text-red-500 text-sm mt-1">{errors.description.message}</p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block mb-1 text-sm font-medium text-gray-700">Base Price (৳)</label>
            <input
              type="number"
              {...register("price", { required: "Price is required", min: { value: 1, message: "Must be at least ৳1" } })}
              placeholder="e.g. 50"
              className="w-full p-3 border rounded focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            {errors.price && <p className="text-red-500 text-sm mt-1">{errors.price.message}</p>}
          </div>
          <div>
            <label className="block mb-1 text-sm font-medium text-gray-700">Revisions</label>
            <input
              type="number"
              {...register("revisions", { required: "Required", min: { value: 0, message: "Min 0" } })}
              placeholder="e.g. 3"
              className="w-full p-3 border rounded focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            {errors.revisions && <p className="text-red-500 text-sm mt-1">{errors.revisions.message}</p>}
          </div>
          <div>
            <label className="block mb-1 text-sm font-medium text-gray-700">Delivery (Days)</label>
            <input
              type="number"
              {...register("delivery", { required: "Required", min: { value: 1, message: "Min 1 day" } })}
              placeholder="e.g. 5"
              className="w-full p-3 border rounded focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            {errors.delivery && <p className="text-red-500 text-sm mt-1">{errors.delivery.message}</p>}
          </div>
        </div>

        <div>
          <label className="block mb-1 font-medium text-sm text-gray-700">Upload Thumbnail</label>
          <input
            type="file"
            accept="image/*"
            {...register("thumbnail", { required: "Thumbnail image is required" })}
            onChange={handleThumbnailChange}
            className="w-full p-2 border rounded focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          {errors.thumbnail && <p className="text-red-500 text-sm mt-1">{errors.thumbnail.message}</p>}
          {thumbnailPreview && (
            <img
              src={thumbnailPreview}
              alt="Preview"
              className="mt-3 w-48 h-32 object-cover rounded border"
            />
          )}
        </div>

        <button
          type="submit"
          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 rounded transition cursor-pointer"
        >
          Submit Gig
        </button>
      </form>
    </motion.div>
  );
};

export default NewGig;
