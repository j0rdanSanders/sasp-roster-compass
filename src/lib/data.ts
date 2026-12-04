import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type Tables = Database["public"]["Tables"];
export type Personnel = Tables["personnel"]["Row"];
export type Rank = Tables["ranks"]["Row"];
export type Position = Tables["roster_positions"]["Row"];
export type Subdivision = Tables["subdivisions"]["Row"];
export type Membership = Tables["subdivision_memberships"]["Row"];
export type Leadership = Tables["subdivision_leadership"]["Row"];
export type CadetRecord = Tables["cadet_records"]["Row"];
export type TrainingRecord = Tables["training_records"]["Row"];
export type CareerEvent = Tables["career_events"]["Row"];
export type Par = Tables["personnel_action_requests"]["Row"];
export type ParType = Tables["par_types"]["Row"];
export type ParApproval = Tables["par_approvals"]["Row"];
export type ParAttachment = Tables["par_attachments"]["Row"];
export type DisciplinaryRecord = Tables["disciplinary_records"]["Row"];
export type Appeal = Tables["disciplinary_appeals"]["Row"];
export type PersonnelDocument = Tables["personnel_documents"]["Row"];
export type Profile = Tables["profiles"]["Row"];
export type AuditLog = Tables["audit_logs"]["Row"];
export type ImportBatch = Tables["import_batches"]["Row"];
export type ImportRow = Tables["import_rows"]["Row"];
export type UserRole = Tables["user_roles"]["Row"];
export type RolePermission = Tables["role_permissions"]["Row"];
export type Setting = Tables["system_settings"]["Row"];

type Result<T> = { data: T | null; error: { message: string } | null };

/** Unwraps a database call: throws a readable error, returns rows (or []). */
export async function rows<T>(query: PromiseLike<Result<T[]>>): Promise<T[]> {
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function run<T>(query: PromiseLike<Result<T>>): Promise<T | null> {
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data;
}

export const BUCKET = "personnel-files";

export const ranksQuery = queryOptions({
  queryKey: ["ranks"],
  queryFn: () => rows(supabase.from("ranks").select("*").order("sort_order")),
});
export const personnelQuery = queryOptions({
  queryKey: ["personnel"],
  queryFn: () => rows(supabase.from("personnel").select("*").order("callsign", { nullsFirst: false }).order("full_name")),
});
export const positionsQuery = queryOptions({
  queryKey: ["positions"],
  queryFn: () => rows(supabase.from("roster_positions").select("*").order("callsign")),
});
export const subdivisionsQuery = queryOptions({
  queryKey: ["subdivisions"],
  queryFn: async () => {
    const [subdivisions, memberships, leadership] = await Promise.all([
      rows(supabase.from("subdivisions").select("*").order("name")),
      rows(supabase.from("subdivision_memberships").select("*").order("created_at")),
      rows(supabase.from("subdivision_leadership").select("*").order("created_at")),
    ]);
    return { subdivisions, memberships, leadership };
  },
});
export const cadetRecordsQuery = queryOptions({
  queryKey: ["cadet_records"],
  queryFn: () => rows(supabase.from("cadet_records").select("*")),
});
export const profilesQuery = queryOptions({
  queryKey: ["profiles"],
  queryFn: () => rows(supabase.from("profiles").select("*").order("created_at")),
});
export const parTypesQuery = queryOptions({
  queryKey: ["par_types"],
  queryFn: () => rows(supabase.from("par_types").select("*").order("sort_order")),
});
export const settingsQuery = queryOptions({
  queryKey: ["settings"],
  queryFn: () => rows(supabase.from("system_settings").select("*")),
});
export const importQuery = queryOptions({
  queryKey: ["import"],
  queryFn: async () => {
    const [batches, importRows] = await Promise.all([
      rows(supabase.from("import_batches").select("*").order("imported_at")),
      rows(supabase.from("import_rows").select("*").order("row_number")),
    ]);
    return { batches, rows: importRows };
  },
});
export const parsQuery = queryOptions({
  queryKey: ["pars"],
  refetchInterval: 30_000,
  queryFn: () => rows(supabase.from("personnel_action_requests").select("*").order("created_at", { ascending: false })),
});
export const parDetailQuery = (id: string) =>
  queryOptions({
    queryKey: ["pars", id],
    queryFn: async () => {
      const [par, approvals, attachments] = await Promise.all([
        run(supabase.from("personnel_action_requests").select("*").eq("id", id).maybeSingle()),
        rows(supabase.from("par_approvals").select("*").eq("par_id", id).order("created_at")),
        rows(supabase.from("par_attachments").select("*").eq("par_id", id).order("created_at")),
      ]);
      return { par, approvals, attachments };
    },
  });
export const recentCareerQuery = queryOptions({
  queryKey: ["career", "recent"],
  queryFn: () =>
    rows(supabase.from("career_events").select("*").order("created_at", { ascending: false }).limit(40)),
});
export const disciplineQuery = queryOptions({
  queryKey: ["discipline"],
  queryFn: async () => {
    const [records, appeals, documents] = await Promise.all([
      rows(supabase.from("disciplinary_records").select("*").order("action_date", { ascending: false })),
      rows(supabase.from("disciplinary_appeals").select("*").order("filed_on")),
      rows(supabase.from("personnel_documents").select("*").not("disciplinary_record_id", "is", null)),
    ]);
    return { records, appeals, documents };
  },
});
export const dossierQuery = (id: string) =>
  queryOptions({
    queryKey: ["dossier", id],
    queryFn: async () => {
      const [career, documents, training, pars] = await Promise.all([
        rows(supabase.from("career_events").select("*").eq("personnel_id", id).order("event_date", { ascending: false })),
        rows(supabase.from("personnel_documents").select("*").eq("personnel_id", id).order("created_at", { ascending: false })),
        rows(supabase.from("training_records").select("*").eq("personnel_id", id).order("record_date", { ascending: false })),
        rows(
          supabase
            .from("personnel_action_requests")
            .select("*")
            .eq("subject_personnel_id", id)
            .order("created_at", { ascending: false }),
        ),
      ]);
      return { career, documents, training, pars };
    },
  });

export const AUDIT_PAGE = 25;
export const auditQuery = (page: number, table: string, personnelId: string | null) =>
  queryOptions({
    queryKey: ["audit", page, table, personnelId],
    queryFn: async () => {
      let query = supabase.from("audit_logs").select("*", { count: "exact" }).order("id", { ascending: false });
      if (table !== "all") query = query.eq("table_name", table);
      if (personnelId) query = query.eq("personnel_id", personnelId);
      const { data, error, count } = await query.range(page * AUDIT_PAGE, page * AUDIT_PAGE + AUDIT_PAGE - 1);
      if (error) throw new Error(error.message);
      return { rows: data ?? [], count: count ?? 0 };
    },
  });
export const userRolesQuery = queryOptions({
  queryKey: ["user_roles"],
  queryFn: () => rows(supabase.from("user_roles").select("*")),
});
export const rolePermissionsQuery = queryOptions({
  queryKey: ["role_permissions"],
  queryFn: () => rows(supabase.from("role_permissions").select("*")),
});

/** Uploads a file to private storage and returns its stored path. */
export async function uploadFile(folder: string, file: File): Promise<string> {
  const safe = file.name.replace(/[^\w.\-]+/g, "_").slice(-80);
  const path = `${folder}/${crypto.randomUUID()}-${safe}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, { upsert: false });
  if (error) throw new Error(error.message);
  return path;
}

export async function openFile(path: string): Promise<void> {
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 120);
  if (error) throw new Error(error.message);
  window.open(data.signedUrl, "_blank", "noopener");
}
