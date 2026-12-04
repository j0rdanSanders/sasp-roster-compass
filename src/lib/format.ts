import { format, formatDistanceToNowStrict, parseISO } from "date-fns";

export const NOT_ON_FILE = "Not on file";

export function fmtDate(value: string | null | undefined, fallback = NOT_ON_FILE): string {
  if (!value) return fallback;
  try {
    return format(parseISO(value), "d MMM yyyy");
  } catch {
    return value;
  }
}

export function fmtDateTime(value: string | null | undefined): string {
  if (!value) return NOT_ON_FILE;
  try {
    return format(parseISO(value), "d MMM yyyy, HH:mm");
  } catch {
    return value;
  }
}

export function fmtAgo(value: string | null | undefined): string {
  if (!value) return "";
  try {
    return `${formatDistanceToNowStrict(parseISO(value))} ago`;
  } catch {
    return "";
  }
}

export function todayISO(): string {
  return format(new Date(), "yyyy-MM-dd");
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export function titleCase(value: string): string {
  return value.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export const EMPLOYMENT_STATUS: Record<string, { label: string; tone: Tone }> = {
  active: { label: "Active", tone: "success" },
  loa: { label: "On leave", tone: "warning" },
  inactive: { label: "Inactive", tone: "neutral" },
  suspended: { label: "Suspended", tone: "danger" },
  resigned: { label: "Resigned", tone: "neutral" },
  terminated: { label: "Terminated", tone: "danger" },
};

export type Tone = "success" | "warning" | "danger" | "info" | "neutral";

export const CAREER_EVENT_LABEL: Record<string, string> = {
  appointment: "Appointment",
  promotion: "Promotion",
  demotion: "Demotion",
  transfer: "Transfer",
  subdivision_appointment: "Subdivision",
  subdivision_removal: "Subdivision",
  leadership_appointment: "Leadership",
  leadership_ended: "Leadership",
  loa: "Leave",
  return_from_loa: "Return from leave",
  resignation: "Resignation",
  termination: "Termination",
  graduation: "Graduation",
  status_change: "Status",
  other: "Personnel action",
};

export function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (error && typeof error === "object" && "message" in error) return String(error.message);
  return "Something went wrong";
}
