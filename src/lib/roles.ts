import { useQuery } from "@tanstack/react-query";
import { getMyRolesFn } from "./server-functions/auth-info";
import { ROLE_PERMISSIONS, type AppRole, type Resource } from "../core/permissions/definitions";

export type { AppRole };

// Re-export labels for UI dropdowns
export { ROLE_LABELS, ALL_ROLES } from "../core/permissions/definitions";

export async function fetchMyRoles(): Promise<AppRole[]> {
  const roles = await getMyRolesFn();
  return roles as AppRole[];
}

export function useMyRoles() {
  return useQuery({ queryKey: ["my-roles"], queryFn: fetchMyRoles, staleTime: 60_000 });
}

/**
 * Basic UI-level check for module visibility.
 * Backend enforces actual permissions.
 */
export function canAccessModule(roles: AppRole[] | undefined, module: Resource): boolean {
  if (!roles || roles.length === 0) return false;

  return roles.some((role) => {
    if (role === "owner" || role === "super_admin") return true;
    const perms = ROLE_PERMISSIONS[role];
    if (perms === "ALL") return true;

    // If the role has ANY permission on this resource, show the module link
    return perms && module in perms && (perms[module]?.length ?? 0) > 0;
  });
}

export function useCanAccess(module: Resource) {
  const { data: roles, isLoading } = useMyRoles();
  return { allowed: canAccessModule(roles, module), isLoading, roles: roles ?? [] };
}

export function highestRole(roles: AppRole[]): AppRole | null {
  const priority: AppRole[] = [
    "owner",
    "super_admin",
    "admin",
    "hr",
    "accountant",
    "manager",
    "sales",
    "inventory",
    "employee",
  ];
  for (const r of priority) {
    if (roles.includes(r)) return r;
  }
  return null;
}

export const canAccess = canAccessModule;
export type ModuleKey = Resource;
