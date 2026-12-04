import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type Role = Database["public"]["Enums"]["app_role"];

export const ROLE_LABEL: Record<Role, string> = {
  admin: "Administrator",
  high_command: "High Command",
  supervisor: "Supervisor",
  viewer: "Viewer",
};
export const ROLE_ORDER: Role[] = ["admin", "high_command", "supervisor", "viewer"];
export const LEVEL_LABEL: Record<number, string> = {
  1: "Supervisor",
  2: "High Command",
  3: "Administrator",
};

export const PERMISSIONS = [
  { key: "personnel.view", label: "View personnel records" },
  { key: "personnel.edit", label: "Edit personnel records" },
  { key: "discipline.view", label: "View disciplinary records" },
  { key: "discipline.create", label: "Create disciplinary records" },
  { key: "par.submit", label: "Submit PARs" },
  { key: "par.review", label: "Review PARs" },
  { key: "par.approve", label: "Approve PARs" },
  { key: "ranks.manage", label: "Manage ranks and roster slots" },
  { key: "subdivisions.manage", label: "Manage subdivisions" },
  { key: "audit.view", label: "View the audit log" },
  { key: "users.manage", label: "Manage user accounts" },
  { key: "settings.manage", label: "Manage system settings" },
] as const;
export type Permission = (typeof PERMISSIONS)[number]["key"];

export type Access = {
  userId: string;
  email: string | null;
  displayName: string | null;
  personnelId: string | null;
  roles: Role[];
  level: number;
  permissions: string[];
};

export function can(access: Pick<Access, "roles" | "permissions">, permission: Permission): boolean {
  return access.roles.includes("admin") || access.permissions.includes(permission);
}

export const accessQuery = queryOptions({
  queryKey: ["access"],
  staleTime: 60_000,
  queryFn: async (): Promise<Access> => {
    const { data, error } = await supabase.rpc("my_access");
    if (error) throw new Error(error.message);
    const raw = (data ?? {}) as Record<string, unknown>;
    const str = (v: unknown) => (typeof v === "string" ? v : null);
    return {
      userId: str(raw["user_id"]) ?? "",
      email: str(raw["email"]),
      displayName: str(raw["display_name"]),
      personnelId: str(raw["personnel_id"]),
      roles: Array.isArray(raw["roles"]) ? (raw["roles"] as Role[]) : [],
      level: typeof raw["level"] === "number" ? raw["level"] : -1,
      permissions: Array.isArray(raw["permissions"]) ? (raw["permissions"] as string[]) : [],
    };
  },
});

export function useAccess() {
  const { data } = useSuspenseQuery(accessQuery);
  return { ...data, can: (permission: Permission) => can(data, permission) };
}
