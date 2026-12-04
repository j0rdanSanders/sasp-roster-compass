import type { Tone } from "./format";

export type ParStatus =
  | "draft"
  | "submitted"
  | "under_review"
  | "awaiting_info"
  | "approved"
  | "rejected"
  | "withdrawn"
  | "completed";

export const PAR_STATUS: Record<ParStatus, { label: string; tone: Tone }> = {
  draft: { label: "Draft", tone: "neutral" },
  submitted: { label: "Submitted", tone: "info" },
  under_review: { label: "Under review", tone: "info" },
  awaiting_info: { label: "Awaiting information", tone: "warning" },
  approved: { label: "Approved", tone: "success" },
  rejected: { label: "Rejected", tone: "danger" },
  withdrawn: { label: "Withdrawn", tone: "neutral" },
  completed: { label: "Completed", tone: "success" },
};

export const PAR_LIFECYCLE: ParStatus[] = ["draft", "submitted", "under_review", "approved", "completed"];
export const PAR_PENDING: ParStatus[] = ["submitted", "under_review", "awaiting_info"];

export type FieldDef = {
  key: string;
  label: string;
  type: "text" | "textarea" | "date" | "rank" | "subdivision" | "destination";
  required?: boolean;
  hint?: string;
};

/** Form fields per system request type. Custom types define their own list. */
export const PAR_FIELDS: Record<string, FieldDef[]> = {
  loa: [
    { key: "start_date", label: "Requested start date", type: "date", required: true },
    { key: "end_date", label: "Expected return date", type: "date", required: true },
    { key: "reason", label: "Reason", type: "textarea", required: true },
    { key: "notes", label: "Additional notes", type: "textarea" },
  ],
  transfer: [
    { key: "current", label: "Current subdivision or assignment", type: "text" },
    { key: "destination", label: "Requested destination", type: "destination", required: true },
    { key: "leave_subdivision_id", label: "Leaving subdivision (optional)", type: "subdivision" },
    { key: "reason", label: "Reason for transfer", type: "textarea", required: true },
    { key: "notes", label: "Additional information", type: "textarea" },
  ],
  resignation: [
    { key: "effective_date", label: "Effective date", type: "date", required: true },
    { key: "reason", label: "Reason for resignation", type: "textarea", required: true },
    { key: "comments", label: "Additional comments", type: "textarea" },
  ],
  promotion: [
    { key: "to_rank_id", label: "Recommended rank", type: "rank", required: true },
    { key: "reason", label: "Reason for recommendation", type: "textarea", required: true },
    { key: "performance_notes", label: "Performance notes", type: "textarea" },
    { key: "recommending_supervisor", label: "Recommending supervisor", type: "text", required: true },
  ],
  demotion: [
    { key: "to_rank_id", label: "Proposed rank", type: "rank", required: true },
    { key: "reason", label: "Reason", type: "textarea", required: true },
    { key: "related_records", label: "Relevant disciplinary or performance records", type: "textarea" },
  ],
  termination: [
    { key: "effective_date", label: "Proposed effective date", type: "date" },
    { key: "reason", label: "Reason for proposed termination", type: "textarea", required: true },
    { key: "related_records", label: "Relevant disciplinary records", type: "textarea" },
    { key: "submitting_authority", label: "Submitting authority", type: "text", required: true },
  ],
};

export type ParAction = "withdraw" | "start_review" | "request_info" | "approve" | "reject" | "complete" | "edit";

type ParLike = { status: string; submitted_by: string; subject_personnel_id: string };
type TypeLike = { min_approval_level: number; independent_review: boolean };
type Actor = {
  userId: string;
  personnelId: string | null;
  level: number;
  can: (permission: "par.review" | "par.approve") => boolean;
};

/**
 * Which workflow steps the signed-in person may take on a request.
 * Mirrors the rules the database enforces, so the screen never offers a step that would be refused.
 */
export function availableParActions(par: ParLike, type: TypeLike, actor: Actor): ParAction[] {
  const actions: ParAction[] = [];
  const isSubmitter = par.submitted_by === actor.userId;
  const isSubject = actor.personnelId !== null && par.subject_personnel_id === actor.personnelId;
  const blockedByIndependence = type.independent_review && (isSubmitter || isSubject);
  const hasLevel = actor.level >= type.min_approval_level;
  const open = par.status === "submitted" || par.status === "under_review";

  if (isSubmitter && (par.status === "draft" || par.status === "awaiting_info")) actions.push("edit");
  if (actor.can("par.review") && !blockedByIndependence) {
    if (par.status === "submitted") actions.push("start_review");
    if (open) actions.push("request_info");
  }
  if (actor.can("par.approve") && hasLevel) {
    if (open && !blockedByIndependence) actions.push("approve", "reject");
    if (par.status === "approved") actions.push("complete");
  }
  if (isSubmitter && ["draft", "submitted", "under_review", "awaiting_info"].includes(par.status)) {
    actions.push("withdraw");
  }
  return actions;
}
