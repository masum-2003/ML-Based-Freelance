import { createBrowserRouter } from "react-router-dom";
import Root from "../layout/Root";
import SignUp from "../pages/SignUp";
import Home from "../pages/Home";
import SignIn from "../pages/SignIn";
import FAQPage from "../pages/FAQPage";
import AboutUs from "../pages/AboutUs";
import ContactUs from "../pages/ContactUs";
import PrivacyPolicy from "../pages/PrivacyPolicy";
import ErrorPage from "../pages/ErrorPage";
import VerifyEmail from "../pages/VerifyEmail";
import ForgotPassword from "../pages/ForgotPassword";
import ResetPassword from "../pages/ResetPassword";
import Dashboard from "../layout/Dashboard";
import BuyerDashboard from "../pages/buyer/BuyerDashboard";
import PostJob from "../pages/buyer/PostJob";
import MyProjects from "../pages/buyer/MyProjects";
import FindFreelancer from "../pages/buyer/FindFreelancers";
import BuyerProfile from "../pages/buyer/BuyerProfile";
import FreelancerProfile from "../pages/freelancer/FreelancerProfile";
import FreelancerDashboard from "../pages/freelancer/FreelancerDashboard";
import MyGigs from "../pages/freelancer/MyGigs";
import BrowseJobs from "../pages/freelancer/BrowseJobs";
import SubmissionPage from "../pages/freelancer/SubmissionPage";
import MySkills from "../pages/freelancer/MySkills";
import AdminDashboard from "../pages/admin/AdminDashboard";
import Users from "../pages/admin/Users";
import AllProjects from "../pages/admin/AllProjects";
import PayoutRequests from "../pages/admin/PayoutRequests";
import FraudDetection from "../pages/admin/FraudDetection";
import NewGig from "../pages/freelancer/NewGig";
import Courses from "../pages/Courses";
import Wallet from "../pages/shared/Wallet";
import Messages from "../pages/shared/Messages";
import MyReports from "../pages/shared/MyReports";
import AdminReports from "../pages/admin/AdminReports";

const router = createBrowserRouter([
  {
    path: "/",
    element: <Root />,
    errorElement: <ErrorPage />,
    children: [
      { path: "", element: <Home /> },
      { path: "sign-up", element: <SignUp /> },
      { path: "login", element: <SignIn /> },
      { path: "verify-email", element: <VerifyEmail /> },
      { path: "forgot-password", element: <ForgotPassword /> },
      { path: "reset-password", element: <ResetPassword /> },
      { path: "courses", element: <Courses /> },
      { path: "faq", element: <FAQPage /> },
      { path: "about-us", element: <AboutUs /> },
      { path: "contact-us", element: <ContactUs /> },
      { path: "privacy-policy", element: <PrivacyPolicy /> },
    ],
  },
  {
    path: "buyer",
    element: <Dashboard />,
    children: [
      { path: "dashboard", element: <BuyerDashboard /> },
      { path: "post-job", element: <PostJob /> },
      { path: "my-projects", element: <MyProjects /> },
      { path: "find-freelancer", element: <FindFreelancer /> },
      { path: "profile", element: <BuyerProfile /> },
      { path: "messages", element: <Messages /> },
      { path: "wallet", element: <Wallet /> },
      { path: "reports", element: <MyReports /> },
    ],
  },
  {
    path: "freelancer",
    element: <Dashboard />,
    children: [
      { path: "dashboard", element: <FreelancerDashboard /> },
      { path: "my-gigs", element: <MyGigs /> },
      { path: "new-gig", element: <NewGig /> },
      { path: "my-skills", element: <MySkills /> },
      { path: "browse-jobs", element: <BrowseJobs /> },
      { path: "profile", element: <FreelancerProfile /> },
      { path: "messages", element: <Messages /> },
      { path: "proposal-submission", element: <SubmissionPage /> },
      { path: "wallet", element: <Wallet /> },
      { path: "reports", element: <MyReports /> },
    ],
  },
  {
    path: "admin",
    element: <Dashboard />,
    children: [
      { path: "dashboard", element: <AdminDashboard /> },
      { path: "users", element: <Users /> },
      { path: "fraud-detection", element: <FraudDetection /> },
      { path: "reports", element: <AdminReports /> },
      { path: "all-projects", element: <AllProjects /> },
      { path: "payout-requests", element: <PayoutRequests /> },
      { path: "wallet", element: <Wallet /> },
    ],
  },
]);

export default router;
