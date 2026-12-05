import { FaBriefcase, FaCommentSlash, FaEllipsisH, FaMoneyBillWave, FaUserSecret } from "react-icons/fa";

/** Report reasons a user can choose (must match REPORT_CATEGORIES in the backend). */
export const REPORT_CATEGORIES = [
  { value: "payment_scam", label: "Payment Scam", hint: "Took money, asked to pay outside, didn't pay", icon: <FaMoneyBillWave /> },
  { value: "fake_account", label: "Fake Account", hint: "Stolen photos, fake reviews, multiple accounts", icon: <FaUserSecret /> },
  { value: "fake_job", label: "Fake Job", hint: "Registration fee, unpaid test work, MLM", icon: <FaBriefcase /> },
  { value: "harassment", label: "Harassment", hint: "Abuse, threats, unwanted messages", icon: <FaCommentSlash /> },
  { value: "other", label: "Other", hint: "Something else", icon: <FaEllipsisH /> },
] as const;

export const categoryLabel = (value: string | null | undefined) =>
  REPORT_CATEGORIES.find((c) => c.value === value)?.label ?? (value ? value.replace("_", " ") : "Other");
