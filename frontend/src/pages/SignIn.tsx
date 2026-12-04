import { useForm } from "react-hook-form";
import AuthHighlights from "../components/AuthHighlights";
import { motion } from "framer-motion";
import useAuth from "../hooks/useAuth";
import { Link, useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import { useState } from "react";
import axios from "axios";
import apiClient from "../lib/apiClient";

interface SignInFormValues {
  email: string;
  password: string;
}

export default function SignIn() {
  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<SignInFormValues>();
  const { login } = useAuth();
  const navigate = useNavigate();
  const [unverified, setUnverified] = useState(false);
  const [resending, setResending] = useState(false);

  const onSubmit = async (data: SignInFormValues) => {
    setUnverified(false);
    try {
      await login(data.email, data.password);
      navigate("/");
    } catch (err: unknown) {
      if (axios.isAxiosError(err) && err.response?.status === 403) {
        setUnverified(true);
        return;
      }
      const message =
        axios.isAxiosError(err) && err.response?.data?.detail
          ? err.response.data.detail
          : "Invalid email or password.";
      Swal.fire({ icon: "error", title: "Sign In Failed", text: message });
    }
  };

  const handleResend = async () => {
    setResending(true);
    try {
      await apiClient.post("/auth/resend-verification", { email: getValues("email") });
      Swal.fire({ icon: "success", title: "Email Sent", text: "A new verification link has been sent to your email.", timer: 3000, showConfirmButton: false });
    } catch (err: unknown) {
      const message =
        axios.isAxiosError(err) && err.response?.data?.detail
          ? err.response.data.detail
          : "Failed to resend. Please try again.";
      Swal.fire({ icon: "error", title: "Resend Failed", text: message });
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left decorative panel */}
      <div className="hidden md:flex w-1/2 bg-gradient-to-br from-indigo-600 via-violet-700 to-indigo-950 flex-col items-center justify-center p-12 text-white relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-80 h-80 rounded-full bg-amber-400/20 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-32 -left-20 w-96 h-96 rounded-full bg-indigo-400/20 blur-3xl pointer-events-none" />
        {/* Dot grid overlay */}
        <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '28px 28px' }} />
        <div className="relative z-10 text-center">
          <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center mx-auto mb-6">
            <span className="text-4xl font-black text-white">C</span>
          </div>
          <h2 className="text-3xl font-extrabold mb-4">Welcome back to<br />CreativeHut</h2>
          <p className="text-indigo-200 text-sm max-w-xs mx-auto">Bangladesh's #1 freelancing platform, connecting talent with opportunity.</p>
          <AuthHighlights />
        </div>
      </div>

      {/* Right form panel */}
      <div className="w-full md:w-1/2 flex items-center justify-center p-8 bg-white">
        <motion.div
          className="w-full max-w-md"
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
        >
          <h2 className="text-3xl font-extrabold text-slate-800 mb-2">Sign In</h2>
          <p className="text-slate-500 text-sm mb-8">Enter your credentials to access your account.</p>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Email</label>
              <input
                type="email"
                {...register("email", { required: "Email is required" })}
                placeholder="you@example.com"
                className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800 placeholder:text-slate-400 bg-slate-50"
              />
              {errors.email && <p className="text-red-500 text-sm mt-1">{errors.email.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Password</label>
              <input
                type="password"
                {...register("password", { required: "Password is required" })}
                placeholder="••••••••"
                className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800 placeholder:text-slate-400 bg-slate-50"
              />
              {errors.password && <p className="text-red-500 text-sm mt-1">{errors.password.message}</p>}
            </div>

            <div className="flex justify-end">
              <Link to="/forgot-password" className="text-sm text-indigo-600 hover:underline">
                Forgot password?
              </Link>
            </div>

            <motion.button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-indigo-600 text-white py-3 rounded-xl font-semibold hover:bg-indigo-700 transition-all cursor-pointer disabled:opacity-60 mt-2"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              {isSubmitting ? "Signing In…" : "Sign In"}
            </motion.button>
          </form>

          {unverified && (
            <div className="mt-5 bg-amber-50 border border-amber-200 rounded-xl p-4 text-center">
              <p className="text-sm text-amber-800 mb-2">
                Your email is not verified yet. Please check your inbox for the verification link.
              </p>
              <button
                onClick={handleResend}
                disabled={resending}
                className="text-sm font-semibold text-indigo-600 hover:underline cursor-pointer disabled:opacity-50"
              >
                {resending ? "Sending…" : "Resend Verification Email"}
              </button>
            </div>
          )}

          <p className="text-center text-sm text-slate-500 mt-6">
            Don't have an account?{" "}
            <Link to="/sign-up" className="text-indigo-600 font-semibold hover:underline">
              Sign Up
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}

