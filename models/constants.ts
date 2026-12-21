export const TARGET_ROLES = [
  "SDE",
  "Frontend",
  "Backend",
  "FullStack",
  "DataAnalyst",
  "DataScience",
  "ML",
  "DevOps",
] as const;
export type TargetRole = (typeof TARGET_ROLES)[number];

export const ROLE_LABELS: Record<TargetRole, string> = {
  SDE: "Software Engineer (SDE)",
  Frontend: "Frontend Developer",
  Backend: "Backend Developer",
  FullStack: "Full-Stack Developer",
  DataAnalyst: "Data Analyst",
  DataScience: "Data Scientist",
  ML: "ML Engineer",
  DevOps: "DevOps / Cloud Engineer",
};

export const COMPANY_TYPES = ["service", "product", "both"] as const;
export type CompanyType = (typeof COMPANY_TYPES)[number];

export const TASK_TYPES = ["learn", "practice", "project", "quiz", "mock"] as const;
export type TaskType = (typeof TASK_TYPES)[number];

export const TASK_STATUSES = ["pending", "in_progress", "completed", "skipped"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const VERIFICATION_METHODS = ["quiz", "leetcode", "github", "manual_review", "none"] as const;
export type VerificationMethod = (typeof VERIFICATION_METHODS)[number];

export const APPLICATION_STAGES = ["wishlist", "applied", "oa", "interview", "offer", "rejected"] as const;
export type ApplicationStage = (typeof APPLICATION_STAGES)[number];

export const STAGE_LABELS: Record<ApplicationStage, string> = {
  wishlist: "Wishlist",
  applied: "Applied",
  oa: "Online Assessment",
  interview: "Interview",
  offer: "Offer",
  rejected: "Rejected",
};

export const INTERVIEW_TYPES = ["ai_hr", "ai_technical", "peer"] as const;
export type InterviewType = (typeof INTERVIEW_TYPES)[number];

export const SERVICE_COMPANIES = ["TCS", "Infosys", "Wipro", "Accenture", "Cognizant", "Capgemini", "HCLTech", "Tech Mahindra", "LTIMindtree", "Deloitte"];
export const PRODUCT_COMPANIES = ["Amazon", "Microsoft", "Google", "Flipkart", "Adobe", "Atlassian", "Uber", "Walmart Global Tech", "Goldman Sachs", "Zomato", "Swiggy", "PhonePe", "Razorpay", "Salesforce", "Oracle"];

export function companyKind(company: string): "service" | "product" {
  return SERVICE_COMPANIES.some((c) => c.toLowerCase() === company.toLowerCase()) ? "service" : "product";
}
