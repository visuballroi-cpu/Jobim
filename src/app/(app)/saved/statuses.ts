/** Application pipeline, in order. Ids match the `app_status` enum in the database. */
export const STATUSES = [
  { id: "saved", label: "Saved", stage: "active" },
  { id: "resume_ready", label: "Resume ready", stage: "active" },
  { id: "applied", label: "Applied", stage: "active" },
  { id: "screening", label: "Screening call", stage: "active" },
  { id: "technical_interview", label: "Technical interview", stage: "active" },
  { id: "home_assignment", label: "Home assignment", stage: "active" },
  { id: "final_interview", label: "Final interview", stage: "active" },
  { id: "offer", label: "Offer", stage: "active" },
  { id: "hired", label: "Hired", stage: "closed" },
  { id: "rejected", label: "Rejected", stage: "closed" },
  { id: "ghosted", label: "No reply", stage: "closed" },
  { id: "withdrew", label: "Withdrew", stage: "closed" },
] as const;

export const statusLabel = (id: string) => STATUSES.find((s) => s.id === id)?.label ?? id;
