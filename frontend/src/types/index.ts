// ── Auth ──────────────────────────────────────────────────────────────────────

export type UserRole = "buyer" | "freelancer" | "admin";

/** Authenticated user stored in context (decoded from JWT). */
export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
}

export interface AuthContextType {
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string, role: UserRole, phoneNumber?: string) => Promise<void>;
  logout: () => void;
}

export interface UseRoleReturn {
  role: UserRole | null;
  isLoading: boolean;
}

// ── Users ─────────────────────────────────────────────────────────────────────

/** User record stored in MongoDB (Node/Express backend) */
export interface MongoUser {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
}

/** User record stored in PostgreSQL (FastAPI backend) */
export interface PgUser {
  id: number;
  name: string;
  email: string;
  role: string;
  bio?: string;
  skills?: string;
  tagline?: string;
  profile_pic?: string;
  phone_number?: string;
  created_at?: string;
}

// ── Gigs ──────────────────────────────────────────────────────────────────────

export interface Gig {
  id: number;
  title: string;
  description: string;
  category: string;
  price: number;
  revisions?: number;
  delivery?: string | number;
  image_path: string;
  user_id: number;
  /** Resolved image URL (set client-side after enrichment) */
  thumbnail?: string;
  /** Resolved freelancer name (set client-side after enrichment) */
  freelancer?: string;
  /** Resolved skill list (split from category, set client-side) */
  skills?: string[];
  /** Alias for title used in FindFreelancers card display */
  role?: string;
  /** Full image URL for FindFreelancers card display */
  gigImage?: string;
}

// ── Jobs ──────────────────────────────────────────────────────────────────────

export interface Job {
  id: number;
  title: string;
  description?: string;
  category: string;
  budget_type?: string;
  budget_min?: number | null;
  budget_max?: number | null;
  deadline: string;
  skills?: string;
  buyer_id: number;
}

/** Client-side project view (mapped from Job) */
export interface Project {
  id: number;
  title: string;
  category: string;
  status: string;
  deadline: string;
  freelancer: string | null;
}

// ── Admin ─────────────────────────────────────────────────────────────────────

export interface AdminProject {
  _id: string;
  title: string;
  buyerName: string;
  freelancerName: string;
  budget: number;
  deadline: string;
  status: string;
}

export interface PayoutRequest {
  id: string;
  freelancer: string;
  method: string;
  amount: string;
  date: string;
  status: "Pending" | "Approved" | "Declined";
}

// ── Courses ───────────────────────────────────────────────────────────────────

export interface Course {
  id: number;
  title: string;
  description: string;
  category: string;
  price: number;
  instructor?: string;
  thumbnail?: string;
}

// ── Skills ────────────────────────────────────────────────────────────────────

export interface Skill {
  id: number;
  name: string;
  level: string;
}

// ── Dashboard ─────────────────────────────────────────────────────────────────

export interface TopFreelancer {
  name: string;
  skill: string;
  rating: number;
  reviews: number;
  gigs: Array<{ title: string; price: number; delivery: string }>;
  avatar: string;
}

// ── Browse Jobs ───────────────────────────────────────────────────────────────

export interface BrowseJob {
  id: number;
  title: string;
  category: string;
  budget: string;
  thumbnail: string;
  posted: string;
  description: string;
  buyer: {
    name: string;
    avatar: string;
    company: string;
    about: string;
  };
}

// ── FAQ ───────────────────────────────────────────────────────────────────────

export interface FaqItem {
  question: string;
  answer: string;
}

export interface FaqSection {
  title: string;
  faqs: FaqItem[];
}

// ── Wallet ────────────────────────────────────────────────────────────────────

export interface WalletData {
  id: number;
  user_id: number;
  balance: number;
}

export interface WalletTransaction {
  id: number;
  wallet_id: number;
  amount: number;
  transaction_type: string;
  description: string | null;
  reference_id: string | null;
  created_at: string | null;
}

// ── Proposals ─────────────────────────────────────────────────────────────────

export interface Proposal {
  id: number;
  job_id: number;
  freelancer_id: number;
  cover_letter: string;
  delivery_days: number;
  bid_amount: number;
  status: string;
  freelancer_name: string | null;
}

// ── Messages ──────────────────────────────────────────────────────────────────

export interface MessageItem {
  id: number;
  sender_id: number;
  receiver_id: number;
  content: string;
  is_read: boolean;
  created_at: string | null;
  sender_name: string | null;
  receiver_name: string | null;
}

export interface Conversation {
  user_id: number;
  user_name: string;
  last_message: string;
  last_message_at: string | null;
  unread_count: number;
}

// ── Reviews ───────────────────────────────────────────────────────────────────

export interface Review {
  id: number;
  proposal_id: number;
  job_id: number;
  buyer_id: number;
  freelancer_id: number;
  rating: number;
  comment: string | null;
  created_at: string | null;
  buyer_name: string | null;
  job_title: string | null;
}

// ── ML: Job & talent matching ─────────────────────────────────────────────────

export interface MatchDetails {
  /** 0–100 */
  score: number;
  /** skills / text / history / category / reputation, each 0–100 */
  components: Record<string, number>;
  matched_skills: string[];
  missing_skills: string[];
  reasons: string[];
}

export interface RecommendedJob extends MatchDetails {
  job: Job;
}

export interface RecommendedJobsResponse {
  recommendations: RecommendedJob[];
  suggested_searches: string[];
}

export interface RecommendedFreelancer extends MatchDetails {
  freelancer: {
    id: number;
    name: string;
    tagline: string | null;
    skills: string | null;
    profile_pic: string | null;
    average_rating: number | null;
    review_count: number;
    jobs_completed: number;
  };
  has_applied: boolean;
}

// ── ML: Proposal ranking ──────────────────────────────────────────────────────

export interface ProposalFactor {
  key: string;
  label: string;
  /** 0–100, higher is better */
  value: number;
  /** contribution to the prediction vs. an average proposal */
  impact: number;
}

export interface RankedProposal extends Proposal {
  rank: number;
  match_percent: number;
  success_probability: number;
  is_top_pick: boolean;
  factors: ProposalFactor[];
  highlights: string[];
  concerns: string[];
  review_rating: number | null;
}

export interface RankedProposalsResponse {
  proposals: RankedProposal[];
  model_info: { model: string; real_outcomes: number; synthetic_samples: number };
}

// ── ML: Fraud detection ───────────────────────────────────────────────────────

export type RiskLevel = "low" | "medium" | "high";

export interface FraudFlag {
  code: string;
  message: string;
  severity: number;
}

export interface FraudReport {
  user_id: number;
  name: string;
  email: string;
  role: string;
  created_at: string | null;
  risk_score: number;
  risk_level: RiskLevel;
  supervised_score: number;
  anomaly_score: number;
  rule_score: number;
  flags: FraudFlag[];
  label: "fraud" | "legit" | null;
  signals: Record<string, number | string[]>;
}

export interface FraudOverview {
  model_info: {
    supervised_model: string;
    anomaly_model: string;
    labelled_accounts: number;
    synthetic_samples: number;
  };
  summary: Record<"high" | "medium" | "low" | "confirmed_fraud" | "total", number>;
  reports: FraudReport[];
}
