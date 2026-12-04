import { useForm } from "react-hook-form";
import { motion } from "framer-motion";
import apiClient, { isAxiosError } from "../lib/apiClient";
import Swal from "sweetalert2";

interface ContactFormValues {
  name: string;
  email: string;
  message: string;
}

export default function ContactUs() {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitSuccessful },
    reset,
  } = useForm<ContactFormValues>();

  const onSubmit = async (data: ContactFormValues) => {
    try {
      const res = await apiClient.post("/contact", data);
      console.log("Server response:", res.data);
      reset();
    } catch (error) {
      const message =
        isAxiosError(error) && error.response?.data?.detail
          ? error.response.data.detail
          : "Please try again later.";
      Swal.fire({ icon: "error", title: "Submission Failed", text: message });
    }
  };

  return (
    <section className="min-h-screen flex">
      {/* Left info panel */}
      <div className="hidden md:flex w-5/12 bg-gradient-to-br from-indigo-600 to-indigo-900 flex-col justify-center px-12 text-white relative overflow-hidden">
        <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '28px 28px' }} />
        <div className="relative z-10">
          <h2 className="text-3xl font-extrabold mb-6">Get in Touch</h2>
          <p className="text-indigo-200 mb-10 text-sm leading-relaxed">Have questions or feedback? We’d love to hear from you. Fill out the form and our team will get back to you shortly.</p>
          <div className="space-y-4 text-sm">
            <div><span className="text-indigo-300 font-semibold">Email</span><p className="text-white">support@creativehut.com</p></div>
            <div><span className="text-indigo-300 font-semibold">Phone</span><p className="text-white">+880 1398 745 632</p></div>
            <div><span className="text-indigo-300 font-semibold">Address</span><p className="text-white">Mirpur, Dhaka, Bangladesh</p></div>
          </div>
        </div>
      </div>

      {/* Right form */}
      <div className="flex-1 flex items-center justify-center px-6 py-24 bg-slate-50">
        <div className="w-full max-w-lg">
          <motion.h2
            className="text-3xl font-extrabold text-slate-800 mb-2"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            Contact Us
          </motion.h2>
          <p className="text-slate-500 text-sm mb-8">We’ll respond within 24 hours.</p>

          {isSubmitSuccessful && (
            <p className="text-green-600 bg-green-50 border border-green-200 rounded-xl px-4 py-3 mb-4 font-medium text-sm">
              Message sent successfully!
            </p>
          )}

          <motion.form
            onSubmit={handleSubmit(onSubmit)}
            className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 space-y-5"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            viewport={{ once: true }}
          >
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Name</label>
              <input
                type="text"
                {...register("name", { required: "Name is required" })}
                className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50 text-slate-800 placeholder:text-slate-400"
                placeholder="Your name"
              />
              {errors.name && <p className="text-red-500 text-sm mt-1">{errors.name.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Email</label>
              <input
                type="email"
                {...register("email", {
                  required: "Email is required",
                  pattern: { value: /^\S+@\S+$/i, message: "Invalid email format" },
                })}
                className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50 text-slate-800 placeholder:text-slate-400"
                placeholder="you@example.com"
              />
              {errors.email && <p className="text-red-500 text-sm mt-1">{errors.email.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Message</label>
              <textarea
                {...register("message", { required: "Message is required" })}
                rows={5}
                className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50 text-slate-800 placeholder:text-slate-400"
                placeholder="Your message..."
              />
              {errors.message && <p className="text-red-500 text-sm mt-1">{errors.message.message}</p>}
            </div>

            <motion.button
              type="submit"
              className="w-full bg-indigo-600 text-white py-3 rounded-xl font-semibold hover:bg-indigo-700 transition-all cursor-pointer"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              Send Message
            </motion.button>
          </motion.form>
        </div>
      </div>
    </section>
  );
}
