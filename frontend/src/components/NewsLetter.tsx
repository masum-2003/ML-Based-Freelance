import { useForm } from "react-hook-form";
import { motion } from "framer-motion";
import { useState } from "react";

interface NewsletterForm {
  email: string;
}

const NewsLetter = () => {
  const [subscribed, setSubscribed] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<NewsletterForm>();

  const onSubmit = (data: NewsletterForm) => {
    console.log("Newsletter signup:", data);
    reset();
    setSubscribed(true);
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      viewport={{ once: true, amount: 0.2 }}
      className="bg-indigo-600 py-20 px-6 md:px-20 text-center relative overflow-hidden"
    >
      <div className="max-w-2xl mx-auto relative">
        <h2 className="text-2xl md:text-3xl font-bold mb-3 text-white">
          Stay in the Loop
        </h2>
        <p className="text-indigo-200 mb-8">
          Get freelancing tips, platform updates, and exclusive offers straight to your inbox.
        </p>

        {subscribed ? (
          <motion.p
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-amber-300 font-semibold text-lg"
          >
            🎉 Thanks for subscribing! You'll hear from us soon.
          </motion.p>
        ) : (
          <form
            onSubmit={handleSubmit(onSubmit)}
            className="flex flex-col md:flex-row items-center gap-3 justify-center"
          >
            <input
              {...register("email", { required: true, pattern: /^\S+@\S+$/i })}
              type="email"
              placeholder="Enter your email address"
              className="px-5 py-3 w-full md:w-2/3 rounded-xl bg-white/10 border border-white/20 text-white placeholder:text-indigo-300 focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
            <button
              type="submit"
              className="bg-white text-indigo-600 font-semibold px-8 py-3 rounded-xl hover:bg-indigo-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              Subscribe
            </button>
          </form>
        )}
        {errors.email && (
          <p className="text-red-300 mt-2 text-sm">Please enter a valid email address.</p>
        )}
      </div>
    </motion.section>
  );
};

export default NewsLetter;
