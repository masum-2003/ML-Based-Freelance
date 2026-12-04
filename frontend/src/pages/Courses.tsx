import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import apiClient from "../lib/apiClient";
import { type AxiosError } from "axios";
import Swal from "sweetalert2";
import type { Course } from "../types";

const Courses = () => {
  const navigate = useNavigate();
  const userId = localStorage.getItem("pg_user_id");
  const [allCourses, setAllCourses] = useState<Course[]>([]);
  const [filteredCourses, setFilteredCourses] = useState<Course[]>([]);
  const [filterType, setFilterType] = useState("All");
  const [category, setCategory] = useState("All");
  const [currentPage, setCurrentPage] = useState(1);
  const [enrolledCourses, setEnrolledCourses] = useState<number[]>([]);
  const coursesPerPage = 6;

  const categories = ["All", "Development", "Design", "Marketing"];
  const filterOptions = ["All", "Free", "Paid"];

  useEffect(() => {
    const fetchCourses = async () => {
      try {
        const res = await apiClient.get<Course[]>("/courses");
        setAllCourses(res.data);
      } catch (err) {
        console.error("Error fetching courses", err);
      }
    };
    fetchCourses();
  }, []);

  useEffect(() => {
    const filtered = allCourses.filter((course) => {
      const matchType =
        filterType === "All" ? true : filterType === "Free" ? course.price === 0 : course.price > 0;
      const matchCategory = category === "All" ? true : course.category === category;
      return matchType && matchCategory;
    });
    setFilteredCourses(filtered);
    setCurrentPage(1);
  }, [allCourses, filterType, category]);

  useEffect(() => {
    const fetchEnrollments = async () => {
      if (!userId) return;
      try {
        const res = await apiClient.get<Array<{ course_id: number }>>(
          `/enrollments/${userId}`
        );
        setEnrolledCourses(res.data.map((e) => e.course_id));
      } catch (err) {
        console.error("Failed to fetch enrollments:", err);
      }
    };
    fetchEnrollments();
  }, [userId]);

  const totalPages = Math.ceil(filteredCourses.length / coursesPerPage);
  const paginatedCourses = filteredCourses.slice(
    (currentPage - 1) * coursesPerPage,
    currentPage * coursesPerPage
  );

  const handleEnroll = async (courseId: number) => {
    if (!userId) {
      navigate("/login");
      return;
    }
    try {
      const formData = new URLSearchParams();
      formData.append("user_id", userId);
      formData.append("course_id", String(courseId));

      const result = await Swal.fire({
        title: "Are you sure?",
        text: "You will be enrolled in this course!",
        icon: "warning",
        showCancelButton: true,
        confirmButtonColor: "#4F46E5",
        cancelButtonColor: "#d33",
        confirmButtonText: "Yes, confirm!",
      });

      if (result.isConfirmed) {
        await apiClient.post("/enrollments/", formData, {
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
        });
        setEnrolledCourses((prev) => [...prev, courseId]);
        await Swal.fire({ title: "Enrolled!", text: "You have been successfully enrolled!", icon: "success" });
      }
    } catch (err) {
      const axiosErr = err as AxiosError<{ detail: string }>;
      const detail = axiosErr.response?.data?.detail;
      if (detail) {
        Swal.fire({ icon: "info", title: "Enrollment", text: detail });
      } else {
        Swal.fire({ icon: "error", title: "Enrollment Failed", text: "Something went wrong while enrolling. Please try again." });
      }
    }
  };

  return (
    <section className="py-24 px-4 max-w-7xl mx-auto">
      {/* Header */}
      <motion.div
        className="text-center mb-12"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-3xl font-bold text-slate-800 mb-2">
          Explore Courses
        </h1>
        <p className="text-slate-400 text-sm max-w-md mx-auto">
          Expert-led courses tailored for the Bangladeshi market
        </p>
      </motion.div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-10">
        <div className="flex gap-2">
          {filterOptions.map((type) => (
            <button
              key={type}
              onClick={() => { setFilterType(type); setCurrentPage(1); }}
              className={`px-4 py-2 text-xs font-semibold rounded-xl border transition cursor-pointer ${
                filterType === type
                  ? "bg-indigo-600 text-white border-indigo-600"
                  : "bg-white text-slate-500 border-slate-200 hover:bg-slate-50"
              }`}
            >
              {type}
            </button>
          ))}
        </div>
        <div className="w-px h-6 bg-slate-200 hidden sm:block" />
        <div className="flex gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => { setCategory(cat); setCurrentPage(1); }}
              className={`px-4 py-2 text-xs font-semibold rounded-xl border transition cursor-pointer ${
                category === cat
                  ? "bg-indigo-50 text-indigo-600 border-indigo-200"
                  : "bg-white text-slate-500 border-slate-200 hover:bg-slate-50"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Course Cards */}
      <div className="min-h-[200px]">
        {paginatedCourses.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {paginatedCourses.map((course, i) => (
              <motion.div
                key={course.id}
                className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col hover:shadow-md hover:border-slate-300 transition-all group"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08, duration: 0.4 }}
              >
                {course.thumbnail && (
                  <div className="relative overflow-hidden">
                    <img
                      src={course.thumbnail}
                      alt={course.title}
                      className="w-full h-44 object-cover"
                    />
                    <div className="absolute top-3 right-3">
                      <span className={`text-xs font-bold px-3 py-1 rounded-lg backdrop-blur-sm ${
                        course.price === 0
                          ? "bg-emerald-500/90 text-white"
                          : "bg-white/90 text-indigo-600"
                      }`}>
                        {course.price === 0 ? "Free" : `৳${course.price}`}
                      </span>
                    </div>
                  </div>
                )}
                <div className="p-5 flex flex-col justify-between flex-1">
                  <div>
                    <h3 className="font-bold text-slate-800 mb-1 group-hover:text-indigo-600 transition-colors">{course.title}</h3>
                    {course.instructor && (
                      <p className="text-xs text-slate-400 mb-2">By {course.instructor}</p>
                    )}
                    <p className="text-sm text-slate-500 line-clamp-2 leading-relaxed">{course.description}</p>
                  </div>
                  <div className="flex items-center justify-between mt-4 pt-4 border-t border-slate-50">
                    {!course.thumbnail && (
                      <span className="font-bold text-indigo-600 text-sm">
                        {course.price === 0 ? "Free" : `৳${course.price}`}
                      </span>
                    )}
                    {course.thumbnail && <span />}
                    {enrolledCourses.includes(course.id) ? (
                      <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-100">
                        Enrolled ✓
                      </span>
                    ) : (
                      <button
                        onClick={() => handleEnroll(course.id)}
                        className="text-xs font-semibold bg-indigo-600 text-white px-4 py-2 rounded-xl hover:bg-indigo-700 cursor-pointer transition"
                      >
                        Enroll Now
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="text-center py-20">
            <p className="text-slate-400 font-medium">No courses found.</p>
            <p className="text-xs text-slate-300 mt-1">Try adjusting your filters.</p>
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center gap-1.5 mt-10">
          {Array.from({ length: totalPages }, (_, i) => (
            <button
              key={i + 1}
              onClick={() => setCurrentPage(i + 1)}
              className={`w-9 h-9 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                currentPage === i + 1
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "bg-white text-slate-500 border border-slate-200 hover:bg-slate-50"
              }`}
            >
              {i + 1}
            </button>
          ))}
        </div>
      )}

      <div className="mt-8 text-center">
        <Link to="/" className="text-indigo-600 hover:text-indigo-700 text-sm font-medium">
          ← Back to Home
        </Link>
      </div>
    </section>
  );
};

export default Courses;
