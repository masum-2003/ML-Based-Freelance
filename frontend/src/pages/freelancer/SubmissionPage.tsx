import { useForm } from "react-hook-form";
import { motion } from "framer-motion";
import { useLocation, useNavigate } from "react-router-dom";
import apiClient, { isAxiosError } from "../../lib/apiClient";
import Swal from "sweetalert2";

interface ProposalFormValues {
  coverLetter: string;
  deliveryTime: number;
  bidAmount: number;
  remarks?: string;
}

const SubmissionPage = () => {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ProposalFormValues>();
  const location = useLocation();
  const navigate = useNavigate();
  const { jobId, jobTitle } = (location.state as { jobId?: number; jobTitle?: string }) || {};

  if (!jobId) {
    return (
      <div className="max-w-3xl mx-auto mt-12 text-center">
        <p className="text-gray-500">No job selected. Please browse jobs first.</p>
        <button
          onClick={() => navigate("/freelancer/browse-jobs")}
          className="mt-4 bg-indigo-600 text-white px-6 py-2 rounded-lg hover:bg-indigo-700 cursor-pointer"
        >
          Browse Jobs
        </button>
      </div>
    );
  }

  const onSubmit = async (data: ProposalFormValues) => {
    const token = localStorage.getItem("access_token");
    try {
      await apiClient.post(
        "/proposals/",
        {
          job_id: jobId,
          cover_letter: data.coverLetter + (data.remarks ? `\n\nRemarks: ${data.remarks}` : ""),
          delivery_days: data.deliveryTime,
          bid_amount: data.bidAmount,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      Swal.fire({
        icon: "success",
        title: "Proposal Submitted!",
        text: "Your proposal has been sent to the buyer.",
        timer: 2000,
        showConfirmButton: false,
      });
      navigate("/freelancer/browse-jobs");
    } catch (err) {
      const message =
        isAxiosError(err) && err.response?.data?.detail
          ? err.response.data.detail
          : "Failed to submit proposal. Please try again.";
      Swal.fire({ icon: "error", title: "Submission Failed", text: message });
    }
  };

  return (
    <motion.div
      className="max-w-3xl mx-auto bg-white shadow-lg rounded-xl p-8 mt-12 space-y-6"
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
    >
      <h1 className="text-2xl font-bold text-indigo-600 text-center mb-2">
        Submit Your Proposal
      </h1>
      {jobTitle && (
        <p className="text-center text-sm text-gray-500 -mt-2">
          Applying for: <span className="font-semibold text-gray-700">{jobTitle}</span>
        </p>
      )}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Cover Letter */}
        <div>
          <label className="block font-medium text-gray-700 mb-1">
            Cover Letter <span className="text-red-500">*</span>
          </label>
          <textarea
            {...register("coverLetter", {
              required: "Cover letter is required",
              minLength: { value: 20, message: "Must be at least 20 characters" },
            })}
            rows={5}
            placeholder="Why are you the best fit for this job?"
            className="w-full p-3 border rounded focus:outline-none focus:ring-2 focus:ring-indigo-500"
          ></textarea>
          {errors.coverLetter && (
            <p className="text-red-500 text-sm mt-1">{errors.coverLetter.message}</p>
          )}
        </div>

        {/* Delivery Time */}
        <div>
          <label className="block font-medium text-gray-700 mb-1">
            Estimated Delivery Time (in days) <span className="text-red-500">*</span>
          </label>
          <input
            type="number"
            {...register("deliveryTime", {
              required: "Delivery time is required",
              min: { value: 1, message: "Minimum 1 day" },
              valueAsNumber: true,
            })}
            className="w-full p-3 border rounded focus:outline-none focus:ring-2 focus:ring-indigo-500"
            placeholder="e.g., 7"
          />
          {errors.deliveryTime && (
            <p className="text-red-500 text-sm mt-1">{errors.deliveryTime.message}</p>
          )}
        </div>

        {/* Bid Amount */}
        <div>
          <label className="block font-medium text-gray-700 mb-1">
            Bid Amount (৳) <span className="text-red-500">*</span>
          </label>
          <input
            type="number"
            {...register("bidAmount", {
              required: "Bid amount is required",
              min: { value: 1, message: "Minimum bid is ৳1" },
              valueAsNumber: true,
            })}
            className="w-full p-3 border rounded focus:outline-none focus:ring-2 focus:ring-indigo-500"
            placeholder="e.g., 150"
          />
          {errors.bidAmount && (
            <p className="text-red-500 text-sm mt-1">{errors.bidAmount.message}</p>
          )}
        </div>

        {/* Remarks */}
        <div>
          <label className="block font-medium text-gray-700 mb-1">Remarks (Optional)</label>
          <textarea
            {...register("remarks")}
            rows={3}
            placeholder="Any final notes for the client..."
            className="w-full p-3 border rounded focus:outline-none focus:ring-2 focus:ring-indigo-500"
          ></textarea>
        </div>

        <motion.button
          type="submit"
          disabled={isSubmitting}
          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 rounded-lg transition-all cursor-pointer disabled:opacity-60"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          {isSubmitting ? "Submitting…" : "Submit Proposal"}
        </motion.button>
      </form>
    </motion.div>
  );
};

export default SubmissionPage;
